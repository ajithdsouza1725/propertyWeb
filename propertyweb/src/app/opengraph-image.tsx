import { ImageResponse } from "next/og";

export const alt = "RohanReality — Verified property in Mangalore";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const INK = "#12110f";
const IVORY = "#f6f1e8";
const GOLD = "#b8955a";

/** Default share image for every page without its own (brand style: ink, ivory, gold). */
export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          background: INK,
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
        <div style={{ display: "flex", alignItems: "baseline", fontSize: 112, letterSpacing: "-0.02em", lineHeight: 1 }}>
          <span style={{ color: IVORY, fontWeight: 300 }}>Rohan</span>
          <span style={{ color: GOLD, fontStyle: "italic", fontWeight: 300 }}>Reality</span>
        </div>
        <div style={{ display: "flex", alignItems: "center", marginTop: 44 }}>
          <div style={{ width: 90, height: 2, background: GOLD, display: "flex" }} />
          <div
            style={{
              margin: "0 28px",
              color: IVORY,
              opacity: 0.75,
              fontSize: 26,
              letterSpacing: "0.32em",
              textTransform: "uppercase",
            }}
          >
            Verified listings · Mangalore
          </div>
          <div style={{ width: 90, height: 2, background: GOLD, display: "flex" }} />
        </div>
      </div>
    ),
    { ...size },
  );
}
