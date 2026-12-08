"use client";

import Link from "next/link";
import { useEffect } from "react";
import { reportError } from "@/lib/report-error";
import { useSiteSettings } from "@/lib/use-site-settings";
import { buildWhatsAppURL } from "@/lib/whatsapp";

/**
 * Branded error screen shared by app/error.tsx and app/global-error.tsx. Contact links
 * come from Admin → Settings and are hidden when not configured.
 */
export function ErrorView({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  const settings = useSiteSettings();

  useEffect(() => {
    console.error(error);
    reportError(error, { digest: error.digest });
  }, [error]);

  const phone = settings.supportPhone.trim();
  const whatsapp = settings.whatsapp.trim();

  return (
    <div className="grain relative grid min-h-dvh place-items-center overflow-hidden bg-ink px-6 py-16 text-ivory">
      <span
        aria-hidden
        className="text-outline pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 select-none font-light uppercase leading-none opacity-30"
        style={{ fontSize: "clamp(6rem, 22vw, 20rem)" }}
      >
        Pause
      </span>
      <div className="relative max-w-xl text-center">
        <p className="eyebrow text-gold">Something went wrong</p>
        <h1 className="display-headline mt-6 text-ivory" style={{ fontSize: "clamp(2.4rem, 5vw, 4.2rem)" }}>
          A brief <em className="text-gradient">interruption</em>
        </h1>
        <div className="gold-rule mx-auto mt-10 w-32" />
        <p className="mx-auto mt-8 max-w-sm text-sm leading-7 text-ivory/55">
          This page could not load just now. Please try again. If it keeps happening, our team can help you directly.
        </p>
        <div className="mt-10 flex flex-wrap justify-center gap-4">
          <button
            type="button"
            onClick={() => reset()}
            className="btn-lux border-ivory bg-ivory text-ink hover:border-gold hover:bg-gold hover:text-ink"
          >
            Try again
          </button>
          <Link href="/" className="btn-lux-outline text-ivory">Return home</Link>
        </div>
        {(phone || whatsapp) && (
          <div className="mt-10 flex flex-wrap items-center justify-center gap-6 text-[10.5px] font-semibold uppercase tracking-[0.26em] text-ivory/60">
            {phone && (
              <a href={`tel:${phone.replace(/\s/g, "")}`} className="transition-colors hover:text-gold">
                Call {phone}
              </a>
            )}
            {whatsapp && (
              <a
                href={buildWhatsAppURL(whatsapp, "Hi, a page on the RohanReality website is not loading for me.")}
                target="_blank"
                rel="noopener noreferrer"
                className="transition-colors hover:text-gold"
              >
                WhatsApp us
              </a>
            )}
          </div>
        )}
        {error.digest && (
          <p className="mt-8 text-[10px] uppercase tracking-[0.24em] text-ivory/30">Reference {error.digest}</p>
        )}
      </div>
    </div>
  );
}
