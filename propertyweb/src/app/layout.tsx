import type { Metadata, Viewport } from "next";
import { Cormorant_Garamond, Geist_Mono, Manrope } from "next/font/google";
import { ScrollAnimateObserver } from "@/components/ui/scroll-animate";
import { RegisterServiceWorker } from "@/components/pwa/register-sw";
import { ErrorListener } from "@/components/analytics/error-listener";
import "./globals.css";

const manrope = Manrope({
  variable: "--font-manrope",
  subsets: ["latin"],
  display: "swap",
});


// Classic serif for public-site headings and prices (the look of established property houses).
const cormorant = Cormorant_Garamond({
  variable: "--font-cormorant",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  style: ["normal", "italic"],
  display: "swap",
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL?.trim().replace(/\/$/, "");

/** Search Console / Bing Webmaster ownership tags, only for the keys that are set. */
function siteVerification(): Metadata["verification"] {
  const google = process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION?.trim();
  const bing = process.env.NEXT_PUBLIC_BING_SITE_VERIFICATION?.trim();
  if (!google && !bing) return undefined;
  return {
    ...(google ? { google } : {}),
    ...(bing ? { other: { "msvalidate.01": bing } } : {}),
  };
}

const verification = siteVerification();

export const metadata: Metadata = {
  title: {
    default: "RohanReality — Buy & List Property in Mangalore",
    template: "%s — RohanReality",
  },
  description:
    "Discover verified properties across Kadri, Bejai, Kottara, Attavar and more. Buy, list and manage enquiries — all in one place.",
  // Absolute URLs for social previews. Set NEXT_PUBLIC_SITE_URL in production.
  metadataBase: new URL(siteUrl || "http://localhost:3000"),
  applicationName: "RohanReality",
  openGraph: {
    type: "website",
    siteName: "RohanReality",
    locale: "en_IN",
  },
  twitter: {
    card: "summary_large_image",
  },
  ...(verification ? { verification } : {}),
};

export const viewport: Viewport = {
  themeColor: "#12110f",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body
        className={`${manrope.variable} ${cormorant.variable} ${geistMono.variable} antialiased font-sans`}
      >
        {/* First focusable element on every page; each layout's main content has id="main". */}
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[1000] focus:bg-ink focus:px-5 focus:py-3 focus:text-[11px] focus:font-semibold focus:uppercase focus:tracking-[0.22em] focus:text-ivory focus:outline-2 focus:outline-offset-2 focus:outline-gold"
        >
          Skip to main content
        </a>
        {/* Without JavaScript the fade-in never runs, so show listing photos straight away. */}
        <noscript>
          <style>{"img[data-fade]{opacity:1!important}"}</style>
        </noscript>
        {children}
        <ScrollAnimateObserver />
        <RegisterServiceWorker />
        <ErrorListener />
      </body>
    </html>
  );
}
