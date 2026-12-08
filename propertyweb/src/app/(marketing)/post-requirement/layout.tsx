import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Post Your Property Requirement",
  description: "Can't find the right home, plot or office in Mangalore? Tell us your budget and preferred areas and our team will find matching properties for you.",
  alternates: { canonical: "/post-requirement" },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
