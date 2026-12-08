/** Keep in sync with the inline script in `google-consent-bootstrap.tsx`. */
export const COOKIE_CONSENT_STORAGE_KEY = "mh_cookie_consent";

export type CookieConsentChoice = "accepted" | "rejected";

/** Fired on window when the visitor makes a choice in the cookie banner (same tab). */
export const COOKIE_CONSENT_EVENT = "mh-cookie-consent";

/**
 * True only when the visitor clicked "Accept" in the cookie banner. "Accept" covers optional
 * analytics and advertising cookies (Google Consent Mode ad_storage / ad_user_data and the Meta
 * Pixel); "Reject non-essential" or no choice yet means false.
 */
export function hasMarketingConsent(): boolean {
  if (typeof window === "undefined") return false;
  try {
    return localStorage.getItem(COOKIE_CONSENT_STORAGE_KEY) === "accepted";
  } catch {
    return false;
  }
}

/** Subscribe to consent changes (this tab via COOKIE_CONSENT_EVENT, other tabs via storage). */
export function subscribeConsent(onChange: () => void): () => void {
  const onStorage = (e: StorageEvent) => {
    if (e.key === null || e.key === COOKIE_CONSENT_STORAGE_KEY) onChange();
  };
  window.addEventListener(COOKIE_CONSENT_EVENT, onChange);
  window.addEventListener("storage", onStorage);
  return () => {
    window.removeEventListener(COOKIE_CONSENT_EVENT, onChange);
    window.removeEventListener("storage", onStorage);
  };
}

/** Meta Pixel ID from env, digits only (anything else is ignored). */
export function metaPixelId(): string | null {
  const id = process.env.NEXT_PUBLIC_META_PIXEL_ID?.trim() ?? "";
  return /^\d{5,20}$/.test(id) ? id : null;
}
