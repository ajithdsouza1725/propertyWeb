import { apiFetch } from "@/lib/api";

/**
 * Business details edited by the admin under Admin → Settings and served publicly at
 * /api/public/cms/settings. Empty values are hidden in the UI rather than replaced by
 * placeholders, so the site never shows a fake phone number or email.
 */
export type SiteSettings = {
  siteName: string;
  siteTagline: string;
  supportPhone: string;
  supportEmail: string;
  whatsapp: string;
  address: string;
  operatingHours: string;
  facebookUrl: string;
  instagramUrl: string;
  linkedinUrl: string;
  reraNumber: string;
  gstNumber: string;
  companyName: string;
  /** Link to the Google Business reviews page (http/https only). */
  googleReviewsUrl: string;
  /** Average Google rating, e.g. "4.8" (normalised to one decimal, 1–5). */
  googleRating: string;
  /** Number of Google reviews, digits only, e.g. "120". */
  googleReviewCount: string;
};

export const DEFAULT_SETTINGS: SiteSettings = {
  siteName: "RohanReality",
  siteTagline: "Mangalore's trusted property marketplace",
  supportPhone: "",
  supportEmail: "",
  whatsapp: process.env.NEXT_PUBLIC_WHATSAPP_BUSINESS ?? "",
  address: "Mangalore, Karnataka, India",
  operatingHours: "",
  facebookUrl: "",
  instagramUrl: "",
  linkedinUrl: "",
  reraNumber: "",
  gstNumber: "",
  companyName: "",
  googleReviewsUrl: "",
  googleRating: "",
  googleReviewCount: "",
};

// ── Contact value guard ─────────────────────────────────────────────────────
// Admin → Settings is free text, so placeholder or malformed values ("+91 XXXXX", "e.g. …",
// "<your email>") could otherwise reach the footer, contact page, mobile contact bar and
// JSON-LD. Every public consumer reads through getSiteSettings/useSiteSettings, so a value
// rejected here is treated as empty everywhere.

const warned = new Set<string>();

function reject(key: string, value: string): string {
  // Server-side only, once per distinct bad value (the loader runs on every request).
  if (typeof window === "undefined") {
    const id = `${key}=${value}`;
    if (!warned.has(id)) {
      warned.add(id);
      console.warn(`[site-settings] Ignoring invalid ${key} from Admin → Settings: ${JSON.stringify(value)}`);
    }
  }
  return "";
}

/** Indian number: 10 digits, or 12 starting with 91 (a leading 0 is dropped). Returns "+91 98765 43210". */
export function normalizeIndianPhone(raw: string): string | null {
  let d = raw.replace(/\D/g, "");
  if (d.length === 11 && d.startsWith("0")) d = d.slice(1);
  if (d.length === 12 && d.startsWith("91")) d = d.slice(2);
  if (d.length !== 10 || /^0/.test(d)) return null;
  // Only digits and the usual separators may appear in the original text.
  if (/[^\d\s+()\-.]/.test(raw)) return null;
  return `+91 ${d.slice(0, 5)} ${d.slice(5)}`;
}

const EMAIL_RE = /^[^\s@<>()",;]+@[^\s@<>()",;]+\.[a-z]{2,}$/i;
const PLACEHOLDER_TEXT_RE = /[<>]|\be\.g\./i;

function sanitize(key: keyof SiteSettings, value: string): string {
  switch (key) {
    case "supportPhone":
    case "whatsapp":
      return normalizeIndianPhone(value) ?? reject(key, value);
    case "supportEmail":
      return EMAIL_RE.test(value) ? value : reject(key, value);
    case "address":
    case "reraNumber":
      return PLACEHOLDER_TEXT_RE.test(value) ? reject(key, value) : value;
    case "googleReviewsUrl":
      return safeUrl(value) ?? reject(key, value);
    case "googleRating": {
      const n = Number(value.replace(",", "."));
      return Number.isFinite(n) && n >= 1 && n <= 5 ? n.toFixed(1) : reject(key, value);
    }
    case "googleReviewCount": {
      const digits = value.replace(/[,\s]/g, "");
      return /^\d{1,7}$/.test(digits) ? String(Number(digits)) : reject(key, value);
    }
    default:
      return value;
  }
}

export function normalizeSettings(raw: Record<string, unknown> | null | undefined): SiteSettings {
  const out = { ...DEFAULT_SETTINGS };
  for (const key of Object.keys(out) as (keyof SiteSettings)[]) {
    const v = raw?.[key];
    const text = typeof v === "string" ? v.trim() : typeof v === "number" && Number.isFinite(v) ? String(v) : "";
    // Defaults (e.g. the WhatsApp number from the environment) go through the same guard.
    let value = text ? sanitize(key, text) : "";
    // A rejected admin value falls back to the built-in default (e.g. the city for the address).
    if (!value && DEFAULT_SETTINGS[key]) value = sanitize(key, DEFAULT_SETTINGS[key]);
    out[key] = value;
  }
  return out;
}

export async function getSiteSettings(): Promise<SiteSettings> {
  try {
    return normalizeSettings(await apiFetch<Record<string, unknown>>("/api/public/cms/settings"));
  } catch {
    return normalizeSettings(null);
  }
}

/** Only allow http(s) links from settings into href attributes. */
export function safeUrl(url: string): string | null {
  return /^https?:\/\//i.test(url) ? url : null;
}

/**
 * Google rating badge data, only when both the reviews link and the rating are set (and valid).
 * The count is optional.
 */
export function googleReviews(s: SiteSettings): { url: string; rating: string; count: number | null } | null {
  const url = safeUrl(s.googleReviewsUrl);
  if (!url || !s.googleRating) return null;
  const count = s.googleReviewCount ? Number(s.googleReviewCount) : null;
  return { url, rating: s.googleRating, count: count && count > 0 ? count : null };
}
