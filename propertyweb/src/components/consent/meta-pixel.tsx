"use client";

import { useEffect, useRef, useSyncExternalStore } from "react";
import Script from "next/script";
import { usePathname } from "next/navigation";
import { hasMarketingConsent, metaPixelId, subscribeConsent } from "@/lib/cookie-consent";

/**
 * Meta (Facebook) Pixel. Loads only when NEXT_PUBLIC_META_PIXEL_ID is set AND the visitor has
 * clicked "Accept" in the cookie banner (the same choice that grants Google ad_storage). Rejecting,
 * or not choosing yet, means fbevents.js is never requested. Accepting loads it immediately, without
 * a reload. Conversion events go through lib/track.ts, which also checks consent.
 */
export function MetaPixel() {
  const pixelId = metaPixelId();
  const consented = useSyncExternalStore(subscribeConsent, hasMarketingConsent, () => false);
  const pathname = usePathname();
  const firstPath = useRef<string | null>(null);

  // The base snippet sends the first PageView; later client-side navigations send their own.
  useEffect(() => {
    if (!pixelId || !consented) return;
    if (firstPath.current === null) {
      firstPath.current = pathname;
      return;
    }
    window.fbq?.("track", "PageView");
  }, [pathname, pixelId, consented]);

  if (!pixelId || !consented) return null;

  return (
    <Script id="meta-pixel" strategy="afterInteractive">
      {`
!function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?
n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;
n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;
t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,
document,'script','https://connect.facebook.net/en_US/fbevents.js');
fbq('consent','grant');
fbq('init','${pixelId}');
fbq('track','PageView');
      `}
    </Script>
  );
}
