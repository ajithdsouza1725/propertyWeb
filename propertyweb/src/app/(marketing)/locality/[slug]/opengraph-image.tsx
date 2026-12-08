import { ImageResponse } from "next/og";
import { API_BASE_URL } from "@/lib/api";

export const alt = "Homes in Mangalore on RohanReality";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const INK = "#12110f";
const IVORY = "#f6f1e8";
const GOLD = "#b8955a";

type Guide = { name?: string; prices?: { liveListings?: number } };

/** Locality name and live listing count; null when the API is unreachable or the slug is unknown. */
async function loadLocality(slug: string): Promise<{ name: string; count: number } | null> {
  try {
    const res = await fetch(`${API_BASE_URL}/api/public/localities/${encodeURIComponent(slug)}/guide`, {
      next: { revalidate: 3600 },
      signal: AbortSignal.timeout(4000),
    });
    if (!res.ok) return null;
    const g = (await res.json()) as Guide;
    if (typeof g.name !== "string" || !g.name.trim()) return null;
    const count = typeof g.prices?.liveListings === "number" ? g.prices.liveListings : 0;
    return { name: g.name.trim(), count };
  } catch {
    return null;
  }
}

/** Per-locality share image (brand style: ink, ivory, gold). Falls back to a generic card. */
export default async function LocalityOpengraphImage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const loc = await loadLocality(slug);
  const headline = loc ? `Homes in ${loc.name}, Mangalore` : "Homes across Mangalore";
  const footer = loc
    ? loc.count > 0
      ? `${loc.count.toLocaleString("en-IN")} live ${loc.count === 1 ? "listing" : "listings"}`
      : "Verified listings · Area guide"
    : "Verified listings · Mangalore";

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          background: INK,
          padding: "88px 96px",
          position: "relative",
        }}
      >
        <div
          style={{
            position: "absolute",
            top: 40,
            left: 40,
            right: 40,
            bottom: 40,
            border: `2px solid ${GOLD}`,
            opacity: 0.7,
            display: "flex",
          }}
        />
        <div style={{ display: "flex", alignItems: "baseline", fontSize: 44, letterSpacing: "-0.01em", lineHeight: 1 }}>
          <span style={{ color: IVORY, fontWeight: 300 }}>Rohan</span>
          <span style={{ color: GOLD, fontStyle: "italic", fontWeight: 300 }}>Reality</span>
        </div>
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ display: "flex", alignItems: "center" }}>
            <div style={{ width: 70, height: 2, background: GOLD, display: "flex" }} />
            <div
              style={{
                marginLeft: 24,
                color: GOLD,
                fontSize: 22,
                letterSpacing: "0.32em",
                textTransform: "uppercase",
              }}
            >
              Neighbourhood
            </div>
          </div>
          <div
            style={{
              display: "flex",
              marginTop: 28,
              color: IVORY,
              fontSize: headline.length > 34 ? 72 : 88,
              fontWeight: 300,
              lineHeight: 1.05,
              letterSpacing: "-0.02em",
            }}
          >
            {headline}
          </div>
        </div>
        <div
          style={{
            display: "flex",
            color: IVORY,
            opacity: 0.75,
            fontSize: 26,
            letterSpacing: "0.24em",
            textTransform: "uppercase",
          }}
        >
          {footer}
        </div>
      </div>
    ),
    { ...size },
  );
}
