"use client";

import { MessageCircle } from "lucide-react";
import { buildWhatsAppURL, buildPropertyMessage } from "@/lib/whatsapp";
import { cn } from "@/lib/utils";
import { useSiteSettings } from "@/lib/use-site-settings";
import { track } from "@/lib/track";

export function WhatsAppButton({
  phone,
  property,
  variant = "full",
  className,
}: {
  phone?: string | null;
  property: { title: string; locality: string; price: string };
  variant?: "full" | "icon";
  className?: string;
}) {
  // Business number from Admin → Settings → WhatsApp. With no number configured the
  // button is hidden instead of sending customers to a fake number.
  const settings = useSiteSettings();
  const target = phone || settings.whatsapp;
  if (!target) return null;
  const message = buildPropertyMessage(property);
  const url = buildWhatsAppURL(target, message);

  if (variant === "icon") {
    return (
      <button
        onClick={() => {
        track("whatsapp_click", { page_path: window.location.pathname, item_name: property.title });
        window.open(url, "_blank");
      }}
        className={cn(
          "flex size-10 items-center justify-center rounded-full bg-green-50 text-green-600 transition-colors hover:bg-green-100",
          className
        )}
        title="WhatsApp"
        aria-label="Chat on WhatsApp"
      >
        <MessageCircle className="size-5" />
      </button>
    );
  }

  return (
    <button
      onClick={() => {
        track("whatsapp_click", { page_path: window.location.pathname, item_name: property.title });
        window.open(url, "_blank");
      }}
      className={cn(
        "flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#25D366] text-sm font-semibold text-white transition-colors hover:bg-[#1da851]",
        className
      )}
    >
      <MessageCircle className="size-[18px]" />
      Chat on WhatsApp
    </button>
  );
}
