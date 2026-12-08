import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Home Loan EMI & Eligibility Calculator",
  description: "Calculate your home loan EMI and check how much you can borrow. Get free help comparing home loan options for your Mangalore property.",
  alternates: { canonical: "/home-loan" },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
