"use client";
import { useEffect, useState } from "react";
import Script from "next/script";
import { consentKey, hasAnalyticsConsent } from "@/lib/analytics";

const enabled = process.env.NEXT_PUBLIC_ENABLE_GTM === "true";
const container = "GTM-KBWZSP6F";

export default function AnalyticsProvider() {
  const [choice, setChoice] = useState<"granted" | "denied" | null>(null);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    try {
      const saved = localStorage.getItem(consentKey);
      if (saved === "granted" || saved === "denied") setChoice(saved);
    } catch { /* fail closed */ }
    setReady(true);
  }, []);
  function choose(value: "granted" | "denied") {
    try { localStorage.setItem(consentKey, value); } catch { return; }
    setChoice(value);
    // Unload previously installed scripts on withdrawal.
    if (value === "denied") window.location.reload();
  }
  if (!enabled || !ready) return null;
  return <>
    {choice === "granted" && hasAnalyticsConsent() && (
      <Script id="expertpro-gtm" strategy="afterInteractive">
        {`window.dataLayer=window.dataLayer||[];
        function gtag(){window.dataLayer.push(arguments);}
        gtag('consent','default',{analytics_storage:'granted',ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied'});
        window.dataLayer.push({'gtm.start':Date.now(),event:'gtm.js'});
        var s=document.createElement('script');s.async=true;s.src='https://www.googletagmanager.com/gtm.js?id=${container}';document.head.appendChild(s);`}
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
