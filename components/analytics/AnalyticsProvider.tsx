"use client";
import { useEffect, useState, useRef } from "react";
import { usePathname } from "next/navigation";
import Script from "next/script";
import { consentKey, hasAnalyticsConsent, trackPage, trackAnalytics, safeRoute } from "@/lib/analytics";

const enabled = process.env.NEXT_PUBLIC_ENABLE_GTM === "true";
const container = "GTM-KBWZSP6F";

export default function AnalyticsProvider() {
  const path = usePathname();
  const lastPath = useRef<string | null>(null);
  const [choice, setChoice] = useState<"granted" | "denied" | null>(null);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    try {
      const saved = localStorage.getItem(consentKey);
      if (saved === "granted" || saved === "denied") setChoice(saved);
    } catch { /* fail closed */ }
    setReady(true);
  }, []);
  useEffect(() => {
    if (!enabled || !ready || choice !== "granted" || !hasAnalyticsConsent()) return;
    if (lastPath.current === path) return;
    lastPath.current = path;
    trackPage(path);
    if (safeRoute(path) === "/oglasi/detail") trackAnalytics("view_job", crypto.randomUUID());
  }, [path, ready, choice]);
  useEffect(() => {
    function sync(e: StorageEvent) {
      if (e.key === consentKey && e.newValue !== "granted") window.location.reload();
    }
    window.addEventListener("storage", sync);
    return () => window.removeEventListener("storage", sync);
  }, []);
  function choose(value: "granted" | "denied") {
    try { localStorage.setItem(consentKey, value); } catch { return; }
    setChoice(value);
    // Unload previously installed scripts on withdrawal.
    if (value === "denied") {
      const w = window as unknown as { dataLayer?: unknown[] };
      w.dataLayer?.push(["consent", "update", { analytics_storage: "denied", ad_storage: "denied", ad_user_data: "denied", ad_personalization: "denied" }]);
      for (const cookie of document.cookie.split(";")) {
        const name = cookie.split("=")[0].trim();
        if (!/^(_ga($|_)|_gid$|_gat($|_)|_gcl_)/.test(name)) continue;
        for (const domain of ["", location.hostname, ".expertpro.app"]) {
          document.cookie = name + "=; Max-Age=0; Path=/; Secure" + (domain ? "; Domain=" + domain : "");
        }
      }
      for (const key of Object.keys(localStorage)) if (key.startsWith("expertpro_analytics_seen_")) localStorage.removeItem(key);
      window.location.reload();
    }
  }
  if (!enabled || !ready) return null;
  return <>
    {choice === "granted" && hasAnalyticsConsent() && (
      <Script id="expertpro-gtm" strategy="afterInteractive">
        {`window.dataLayer=window.dataLayer||[];
        function gtag(){window.dataLayer.push(arguments);}
        gtag('consent','default',{analytics_storage:'granted',ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied'});
        window.dataLayer.push({'gtm.start':Date.now(),event:'gtm.js'});
        var s=document.createElement('script');s.async=true;s.referrerPolicy='no-referrer';s.src='https://www.googletagmanager.com/gtm.js?id=${container}';document.head.appendChild(s);`}
      </Script>
    )}
    <aside aria-label="Podešavanja analitike" className="fixed bottom-4 left-4 z-50 max-w-sm rounded-lg border bg-white p-4 text-sm text-slate-900 shadow">
      {choice === null ? <>
        <p>Opciona Google analitika pomaže nam da unapredimo platformu. Možete je odbiti bez uticaja na korišćenje.</p>
        <div className="mt-2 flex gap-3">
          <button type="button" className="underline" onClick={() => choose("denied")}>Odbij</button>
          <button type="button" className="underline" onClick={() => choose("granted")}>Prihvati analitiku</button>
        </div>
      </> : <button type="button" className="underline" onClick={() => setChoice(null)}>Podešavanja analitike</button>}
    </aside>
  </>;
}
