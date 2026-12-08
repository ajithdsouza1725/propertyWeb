import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Sales panel",
  robots: { index: false, follow: false },
};

export default function SalesRootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <>{children}</>;
}
