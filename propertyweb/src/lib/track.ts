import { hasMarketingConsent } from "@/lib/cookie-consent";

/**
 * Conversion / analytics events.
 *
 * - GA4: calls window.gtag only when Google Analytics is loaded (NEXT_PUBLIC_GA_ID set);
 *   Consent Mode decides what GA may store.
 * - Meta Pixel: events listed in META_EVENTS are also sent to window.fbq as standard events,
 *   only when the pixel is loaded (NEXT_PUBLIC_META_PIXEL_ID set) and the visitor accepted cookies.
 *
 * Does nothing on the server or when neither tool is present; never throws.
 */
export type TrackParams = Record<string, string | number | boolean | null | undefined>;

/** GA4 event name → Meta standard event. */
const META_EVENTS: Record<string, string> = {
  generate_lead: "Lead", // enquiry / contact / requirement / valuation form submitted
  whatsapp_click: "Contact",
  phone_click: "Contact",
  add_to_wishlist: "AddToWishlist", // save listing
  sign_up: "CompleteRegistration",
};

/** The same event within this window is sent once (e.g. a link's own onClick plus the page-wide click tracker). */
const DEDUPE_MS = 1000;
const lastSent = new Map<string, number>();

function clean(params: TrackParams): Record<string, string | number | boolean> {
  const out: Record<string, string | number | boolean> = {};
  for (const [k, v] of Object.entries(params)) {
    if (v !== null && v !== undefined && v !== "") out[k] = v;
  }
  return out;
}

export function trackEvent(name: string, params: TrackParams = {}): void {
  if (typeof window === "undefined") return;
  const now = Date.now();
  const prev = lastSent.get(name);
  if (prev !== undefined && now - prev < DEDUPE_MS) return;
  lastSent.set(name, now);

  const data = clean(params);

  const gtag = window.gtag;
  if (typeof gtag === "function") {
    try {
      gtag("event", name, data);
    } catch {
      // Analytics must never break the page.
    }
  }

  const metaEvent = META_EVENTS[name];
  const fbq = window.fbq;
  if (metaEvent && typeof fbq === "function" && hasMarketingConsent()) {
    try {
      const meta: Record<string, unknown> = {};
      if (data.item_id !== undefined) meta.content_ids = [String(data.item_id)];
      if (data.item_name !== undefined) meta.content_name = data.item_name;
      if (data.lead_source !== undefined) meta.content_category = data.lead_source;
      if (data.method !== undefined) meta.method = data.method;
      if (name === "whatsapp_click" || name === "phone_click") meta.channel = name === "whatsapp_click" ? "whatsapp" : "phone";
      fbq("track", metaEvent, meta);
    } catch {
      // ignore
    }
  }
}

/** Original name, kept so existing callers keep working. */
export const track = trackEvent;
