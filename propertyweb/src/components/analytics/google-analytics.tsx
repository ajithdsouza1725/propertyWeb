import Script from "next/script";
import { ContactClickTracker } from "@/components/analytics/contact-click-tracker";

/**
 * Google Analytics 4 (gtag.js). Set NEXT_PUBLIC_GA_ID=G-XXXXXXXXXX in .env.local.
 * Renders nothing if the env var is not set — safe for dev.
 */
export function GoogleAnalytics() {
  const gaId = process.env.NEXT_PUBLIC_GA_ID?.trim();
  if (!gaId) return null;

  return (
    <>
      {/* Fires phone_click / whatsapp_click for every tel: and wa.me link (see lib/track.ts). */}
      <ContactClickTracker />
      <Script
        src={`https://www.googletagmanager.com/gtag/js?id=${gaId}`}
        strategy="afterInteractive"
      />
      <Script id="ga-init" strategy="afterInteractive">
        {`
          window.dataLayer = window.dataLayer || [];
          function gtag(){dataLayer.push(arguments);}
          gtag('js', new Date());
          gtag('config', '${gaId}', { page_path: window.location.pathname });
        `}
      </Script>
    </>
  );
}
