import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Create an Account",
  description: "Join RohanReality to save properties, send enquiries or list your own property.",
  alternates: { canonical: "/signup" },
  robots: { index: false, follow: true },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
