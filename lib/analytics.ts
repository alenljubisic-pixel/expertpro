// Only fixed event names and route templates may leave this boundary.
export type AnalyticsEvent = "sign_up" | "login" | "view_job" | "job_published" | "job_application" | "generate_lead" | "profile_completed";
const allowed = new Set<string>(["sign_up", "login", "view_job", "job_published", "job_application", "generate_lead", "profile_completed"]);
const sent = new Set<string>();
export const consentKey = "expertpro_analytics_consent_v1";
export const analyticsEnabled = process.env.NEXT_PUBLIC_ENABLE_GTM === "true";
export function hasAnalyticsConsent(): boolean {
  if (typeof window === "undefined") return false;
  try { return localStorage.getItem(consentKey) === "granted"; } catch { return false; }
}
export function pushAnalytics(payload: Record<string, string>): void {
  if (!analyticsEnabled || !hasAnalyticsConsent()) return;
  const w = window as unknown as { dataLayer?: unknown[] };
  (w.dataLayer ??= []).push(payload);
}
export function safeRoute(path: string): string | null {
  const fixed = ["/", "/oglasi", "/oglasi/novi", "/register", "/login", "/radnici", "/cenovnik", "/blog", "/faq", "/kontakt", "/o-nama", "/kratkorocni-poslovi", "/dugorocni-poslovi", "/privatnost", "/uslovi"];
  if (fixed.includes(path)) return path;
  if (/^\/oglasi\/[^/]+$/.test(path)) return "/oglasi/detail";
  if (/^\/blog\/[^/]+$/.test(path)) return "/blog/detail";
  return null; // Never track private dashboards, callbacks, messages or profile URLs.
}
export function trackPage(path: string): void {
  const route = safeRoute(path);
  if (!route) return;
  pushAnalytics({ event: "expertpro_page_view", page_location: "https://www.expertpro.app" + route, page_title: route, page_referrer: "" });
}
export function trackAnalytics(event: AnalyticsEvent, operationKey: string): void {
  if (!analyticsEnabled || !hasAnalyticsConsent() || !allowed.has(event) || !operationKey) return;
  const key = event + ":" + operationKey;
  if (sent.has(key)) return;
  // Stable business operation keys are retained only as local hashes, never transmitted.
  if (event === "login" || event === "view_job") {
    sent.add(key);
    pushAnalytics({ event: "expertpro_" + event });
    return;
  }
  sent.add(key);
  void (async () => {
    try {
      const bytes = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(key));
      const digest = Array.from(new Uint8Array(bytes), x => x.toString(16).padStart(2, "0")).join("");
      if (!hasAnalyticsConsent()) return;
      const storageKey = "expertpro_analytics_seen_" + digest;
      if (localStorage.getItem(storageKey)) return;
      localStorage.setItem(storageKey, "1");
      pushAnalytics({ event: "expertpro_" + event });
    } catch { /* fail closed */ }
  })();
}
