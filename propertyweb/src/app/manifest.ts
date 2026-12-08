import type { MetadataRoute } from "next";

// Colours match the theme tokens in globals.css (--ink, --ivory).
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "RohanReality — Verified property in Mangalore",
    short_name: "RohanReality",
    description: "Verified homes, plots and commercial property for sale and rent in Mangalore.",
    start_url: "/",
    scope: "/",
    display: "standalone",
    background_color: "#f6f1e8",
    theme_color: "#12110f",
    lang: "en-IN",
    categories: ["business", "lifestyle"],
    icons: [
      { src: "/icon.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/apple-icon.png", sizes: "180x180", type: "image/png" },
      { src: "/favicon.ico", sizes: "any", type: "image/x-icon" },
    ],
  };
}
