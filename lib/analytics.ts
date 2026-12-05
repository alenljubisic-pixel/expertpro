// Only fixed, non-identifying event names may leave this boundary.
export type AnalyticsEvent = "sign_up" | "login" | "view_job" | "job_published" | "job_application" | "generate_lead" | "profile_completed";
const allowed = new Set<string>(["sign_up", "login", "view_job", "job_published", "job_application", "generate_lead", "profile_completed"]);
const sent = new Set<string>();
export const consentKey = "expertpro_analytics_consent_v1";
export function hasAnalyticsConsent(): boolean {
  if (typeof window === "undefined") return false;
  try { return localStorage.getItem(consentKey) === "granted"; } catch { return false; }
}
export function pushAnalytics(payload: Record<string, string>): void {
  const w = window as unknown as { dataLayer?: unknown[] };
  (w.dataLayer ??= []).push(payload);
}
export function trackAnalytics(event: AnalyticsEvent, operationKey: string): void {
  if (typeof window === "undefined" || process.env.NEXT_PUBLIC_ENABLE_GTM !== "true" || !hasAnalyticsConsent() || !allowed.has(event) || !operationKey) return;
  // Operation key is local only; callers must reuse it on retries.
  const key = event + ":" + operationKey;
  if (sent.has(key)) return;
  sent.add(key);
  pushAnalytics({ event: "expertpro_" + event });
}
