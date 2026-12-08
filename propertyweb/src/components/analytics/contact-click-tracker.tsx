"use client";

import { useEffect } from "react";
import { track } from "@/lib/track";

/**
 * One delegated click listener: fires `phone_click` for tel: links and `whatsapp_click`
 * for wa.me / api.whatsapp.com links anywhere on the page.
 */
export function ContactClickTracker() {
  useEffect(() => {
    function onClick(e: MouseEvent) {
      const target = e.target as Element | null;
      const a = target?.closest?.("a[href]") as HTMLAnchorElement | null;
      if (!a) return;
      const href = a.getAttribute("href") ?? "";
      const page = window.location.pathname;
      if (href.startsWith("tel:")) {
        track("phone_click", { link_url: href, page_path: page });
      } else if (/^https?:\/\/(wa\.me|api\.whatsapp\.com|web\.whatsapp\.com)\//i.test(href)) {
        track("whatsapp_click", { page_path: page });
      }
    }
    document.addEventListener("click", onClick, { capture: true });
    return () => document.removeEventListener("click", onClick, { capture: true });
  }, []);
  return null;
}
