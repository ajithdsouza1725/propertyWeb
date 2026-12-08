import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Free Property Valuation in Mangalore",
  description: "Get a free instant estimate of your property's sale price or rent in Mangalore, based on live verified listings in your locality.",
  alternates: { canonical: "/property-valuation" },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
