import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Compare Properties",
  description: "Compare shortlisted Mangalore properties side by side.",
  alternates: { canonical: "/compare" },
  robots: { index: false, follow: true },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
