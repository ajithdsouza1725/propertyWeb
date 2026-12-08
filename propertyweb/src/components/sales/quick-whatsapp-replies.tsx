"use client";

import { useRef } from "react";
import { ChevronDown, MessageCircle } from "lucide-react";
import type { Lead } from "@/components/sales/lead-types";
import { fillWhatsAppTemplate, WHATSAPP_TEMPLATES, whatsAppNumber, whatsAppReplyUrl } from "@/components/sales/whatsapp-templates";

/**
 * "Quick WhatsApp replies" menu on a lead: each saved reply opens WhatsApp (new tab) with the
 * message filled in for this buyer, and onSent logs it on the lead.
 */
export function QuickWhatsAppReplies({
  lead,
  visitLabel,
  salesName,
  onSent,
}: {
  lead: Lead;
  /** Formatted site visit date and slot; empty when no visit is booked. */
  visitLabel: string;
  salesName: string | null;
  onSent: (templateLabel: string) => void;
}) {
  const ref = useRef<HTMLDetailsElement>(null);
  if (!whatsAppNumber(lead.buyerPhone)) return null;

  return (
    <details ref={ref} className="group relative">
      <summary className="btn-lux-outline inline-flex cursor-pointer list-none items-center gap-2 [&::-webkit-details-marker]:hidden">
        <MessageCircle className="size-4" /> Quick WhatsApp replies
        <ChevronDown className="size-3.5 transition-transform group-open:rotate-180" />
      </summary>
      <div
        role="menu"
        className="absolute right-0 z-30 mt-2 w-[min(22rem,calc(100vw-2rem))] border border-border bg-background shadow-lg"
      >
        {WHATSAPP_TEMPLATES.map((t) => {
          const blocked = t.needsVisit && !visitLabel;
          const text = fillWhatsAppTemplate(t.text, {
            buyerName: lead.buyerName,
            propertyTitle: lead.propertyTitle,
            visit: visitLabel,
            salesName,
          });
          const href = blocked ? null : whatsAppReplyUrl(lead.buyerPhone, text);
          const body = (
            <>
              <span className="block text-sm font-medium text-foreground">{t.label}</span>
              <span className="mt-1 line-clamp-2 block text-xs leading-5 text-muted-foreground">
                {blocked ? "Set a site visit date in “Next step” first." : text}
              </span>
            </>
          );
          return href ? (
            <a
              key={t.key}
              role="menuitem"
              href={href}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => {
                onSent(t.label);
                ref.current?.removeAttribute("open");
              }}
              className="block border-b border-border px-4 py-3 transition-colors last:border-0 hover:bg-card focus:bg-card focus:outline-none"
            >
              {body}
            </a>
          ) : (
            <div key={t.key} role="menuitem" aria-disabled className="block border-b border-border px-4 py-3 opacity-60 last:border-0">
              {body}
            </div>
          );
        })}
      </div>
    </details>
  );
}
