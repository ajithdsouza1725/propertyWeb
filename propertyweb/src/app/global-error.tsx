"use client";

import { useEffect } from "react";
import { reportError } from "@/lib/report-error";
import { useSiteSettings } from "@/lib/use-site-settings";
import { buildWhatsAppURL } from "@/lib/whatsapp";

/**
 * Replaces the root layout when it fails, so it renders its own <html>/<body> and uses
 * inline styles (the global stylesheet may not be available). Colours match the theme tokens.
 */
const INK = "#12110f";
const IVORY = "#f6f1e8";
const GOLD = "#b8955a";

const eyebrow: React.CSSProperties = {
  fontSize: 11,
  fontWeight: 600,
  letterSpacing: "0.32em",
  textTransform: "uppercase",
  color: GOLD,
  margin: 0,
};
const btn: React.CSSProperties = {
  display: "inline-block",
  padding: "14px 28px",
  fontSize: 11,
  fontWeight: 600,
  letterSpacing: "0.24em",
  textTransform: "uppercase",
  border: `1px solid ${IVORY}`,
  cursor: "pointer",
  textDecoration: "none",
  fontFamily: "inherit",
};

export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  const settings = useSiteSettings();
  useEffect(() => {
    console.error(error);
    reportError(error, { digest: error.digest });
  }, [error]);
  const phone = settings.supportPhone.trim();
  const whatsapp = settings.whatsapp.trim();

  return (
    <html lang="en">
      <head>
        <title>Something went wrong — RohanReality</title>
      </head>
      <body
        style={{
          margin: 0,
          minHeight: "100dvh",
          display: "grid",
          placeItems: "center",
          background: INK,
          color: IVORY,
          fontFamily: "ui-sans-serif, system-ui, -apple-system, 'Segoe UI', sans-serif",
          padding: "64px 24px",
          boxSizing: "border-box",
          textAlign: "center",
        }}
      >
        <main style={{ maxWidth: 560 }}>
          <p style={eyebrow}>Something went wrong</p>
          <h1 style={{ fontSize: "clamp(2.4rem, 5vw, 4.2rem)", fontWeight: 300, lineHeight: 1.05, margin: "24px 0 0", letterSpacing: "-0.02em" }}>
            A brief <em style={{ color: GOLD, fontWeight: 300 }}>interruption</em>
          </h1>
          <div style={{ width: 128, height: 1, background: GOLD, margin: "40px auto 0" }} />
          <p style={{ fontSize: 14, lineHeight: 1.9, color: "rgba(246,241,232,0.55)", margin: "32px auto 0", maxWidth: 380 }}>
            This page could not load just now. Please try again. If it keeps happening, our team can help you directly.
          </p>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 16, justifyContent: "center", marginTop: 40 }}>
            <button type="button" onClick={() => reset()} style={{ ...btn, background: IVORY, color: INK }}>
              Try again
            </button>
            {/* A plain <a> on purpose: the router may be unusable when the root layout has failed. */}
            {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
            <a href="/" style={{ ...btn, background: "transparent", color: IVORY }}>
              Return home
            </a>
          </div>
          {(phone || whatsapp) && (
            <div style={{ display: "flex", flexWrap: "wrap", gap: 24, justifyContent: "center", marginTop: 40, ...eyebrow, color: "rgba(246,241,232,0.6)" }}>
              {phone && (
                <a href={`tel:${phone.replace(/\s/g, "")}`} style={{ color: "inherit", textDecoration: "none" }}>
                  Call {phone}
                </a>
              )}
              {whatsapp && (
                <a
                  href={buildWhatsAppURL(whatsapp, "Hi, a page on the RohanReality website is not loading for me.")}
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{ color: "inherit", textDecoration: "none" }}
                >
                  WhatsApp us
                </a>
              )}
            </div>
          )}
          {error.digest && (
            <p style={{ ...eyebrow, marginTop: 32, fontSize: 10, color: "rgba(246,241,232,0.3)" }}>Reference {error.digest}</p>
          )}
        </main>
      </body>
    </html>
  );
}
