import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Contact Us",
  description: "Talk to the RohanReality team about buying, renting or listing a property in Mangalore.",
  alternates: { canonical: "/contact" },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
