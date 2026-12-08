import type { NextConfig } from "next";

const isDev = process.env.NODE_ENV === "development";

/** Origin of the Spring Boot API: listing photos (/uploads/…) are loaded from it directly. */
function apiOrigin(): string | null {
  try {
    return new URL(process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:8080").origin;
  } catch {
    return null;
  }
}

/**
 * Content-Security-Policy. Allows only what the site really loads:
 * - Google Analytics / Consent Mode (googletagmanager.com, google-analytics.com)
 * - Google AdSense (googlesyndication.com, doubleclick.net, adtrafficquality.google)
 * - Google Maps embed (contact page, property page when NEXT_PUBLIC_GOOGLE_MAPS_KEY is set)
 * - OpenStreetMap embed (property page "Approximate location")
 * - Unsplash and API-hosted listing photos, data:/blob: images
 * - Meta Pixel (connect.facebook.net script, www.facebook.com beacons) — loaded only after cookie consent
 * - YouTube (privacy-enhanced youtube-nocookie.com) and Vimeo video embeds
 * Next.js emits inline bootstrap scripts, so script-src needs 'unsafe-inline' (no nonce middleware).
 * Dev additionally needs 'unsafe-eval' (React Refresh) and websockets (HMR).
 */
/** Origin of a custom map tile server (NEXT_PUBLIC_MAP_TILE_URL), with {s} subdomains as a wildcard. */
function mapTileOrigin(): string | null {
  const raw = process.env.NEXT_PUBLIC_MAP_TILE_URL?.trim();
  if (!raw) return null;
  const m = /^https:\/\/([^/]+)/.exec(raw);
  return m ? `https://${m[1].replace("{s}", "*")}` : null;
}

function contentSecurityPolicy(): string {
  const api = apiOrigin();
  const tiles = mapTileOrigin();
  const google = [
    "https://www.googletagmanager.com",
    "https://*.googletagmanager.com",
    "https://*.google-analytics.com",
    "https://*.analytics.google.com",
    "https://pagead2.googlesyndication.com",
    "https://*.googlesyndication.com",
    "https://*.doubleclick.net",
    "https://*.adtrafficquality.google",
    "https://www.google.com",
  ];
  const metaPixel = { script: "https://connect.facebook.net", beacon: "https://www.facebook.com" };
  const directives: Record<string, string[]> = {
    "default-src": ["'self'"],
    "script-src": ["'self'", "'unsafe-inline'", ...(isDev ? ["'unsafe-eval'"] : []), ...google, metaPixel.script],
    "style-src": ["'self'", "'unsafe-inline'"],
    "img-src": [
      "'self'",
      "data:",
      "blob:",
      "https://images.unsplash.com",
      "https://*.tile.openstreetmap.org",
      ...(tiles ? [tiles] : []),
      ...(api ? [api] : []),
      ...google,
      "https://*.google.co.in",
      "https://*.gstatic.com",
      metaPixel.beacon,
    ],
    "font-src": ["'self'", "data:"],
    "connect-src": ["'self'", ...google, metaPixel.beacon, ...(isDev ? ["ws:", "wss:"] : [])],
    "frame-src": [
      "https://www.google.com",
      "https://www.openstreetmap.org",
      "https://*.googlesyndication.com",
      "https://*.doubleclick.net",
      "https://*.adtrafficquality.google",
      "https://www.youtube-nocookie.com",
      "https://player.vimeo.com",
    ],
    "media-src": ["'self'", "blob:"],
    "worker-src": ["'self'", "blob:"],
    "manifest-src": ["'self'"],
    "object-src": ["'none'"],
    "base-uri": ["'self'"],
    "form-action": ["'self'"],
    "frame-ancestors": ["'none'"],
  };
  const parts = Object.entries(directives).map(([k, v]) => `${k} ${v.join(" ")}`);
  if (!isDev && (process.env.NEXT_PUBLIC_SITE_URL ?? "").startsWith("https://")) {
    parts.push("upgrade-insecure-requests");
  }
  return parts.join("; ");
}

const securityHeaders = [
  { key: "Content-Security-Policy", value: contentSecurityPolicy() },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=(), payment=(), usb=()",
  },
  // HSTS only matters over HTTPS; skip it in dev so localhost is never pinned.
  ...(isDev ? [] : [{ key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" }]),
];

const nextConfig: NextConfig = {
  // Hide the Next.js dev badge ("N" / "Compiling…") so demos on the dev server look like the real site.
  devIndicators: false,
  poweredByHeader: false,
  images: {
    // AVIF first (smaller), WebP fallback; browsers without either get the original format.
    formats: ["image/avif", "image/webp"],
    remotePatterns: [
      {
        protocol: "https",
        hostname: "images.unsplash.com",
      },
    ],
  },
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
};

export default nextConfig;
