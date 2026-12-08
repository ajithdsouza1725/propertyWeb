"use client";

import { MessageCircle, Phone, Send } from "lucide-react";
import { useSiteSettings } from "@/lib/use-site-settings";
import { buildWhatsAppURL } from "@/lib/whatsapp";
import { trackEvent } from "@/lib/track";

/**
 * Phone-only bar fixed to the bottom of a property page: WhatsApp, call and enquire are always
 * one tap away while the visitor scrolls. Hidden on large screens, where the enquiry card is sticky.
 */
export function MobileContactBar({ propertyId, title, url }: { propertyId: number; title: string; url: string }) {
  const s = useSiteSettings();
  const text = `Hi, I'm interested in "${title}". Can you share more details?\n\n${url}`;
  const item = { item_id: String(propertyId), page_path: `/property` };

  return (
    <>
      {/* Keeps the footer clear of the fixed bar. */}
      <div aria-hidden className="h-4 lg:hidden" />
      <nav
        aria-label="Contact about this property"
        className="fixed inset-x-0 bottom-0 z-40 flex gap-2 border-t border-border bg-background/95 px-3 py-3 backdrop-blur lg:hidden"
        style={{ paddingBottom: "max(0.75rem, env(safe-area-inset-bottom))" }}
      >
        {s.whatsapp && (
          <a
            href={buildWhatsAppURL(s.whatsapp, text)}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => trackEvent("whatsapp_click", item)}
            className="flex flex-1 items-center justify-center gap-2 border border-gold/50 py-3 text-[11px] font-semibold uppercase tracking-[0.16em] text-primary"
          >
            <MessageCircle className="size-4" /> WhatsApp
          </a>
        )}
        {s.supportPhone && (
          <a
            href={`tel:${s.supportPhone.replace(/\s/g, "")}`}
            onClick={() => trackEvent("phone_click", item)}
            className="flex flex-1 items-center justify-center gap-2 border border-border py-3 text-[11px] font-semibold uppercase tracking-[0.16em]"
          >
            <Phone className="size-4" /> Call
          </a>
        )}
        <a
          href="#enquire"
          className="flex flex-[1.3] items-center justify-center gap-2 bg-ink py-3 text-[11px] font-semibold uppercase tracking-[0.16em] text-ivory"
        >
          <Send className="size-4" /> Enquire
        </a>
      </nav>
    </>
  );
}
