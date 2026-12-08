import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "You are offline", robots: { index: false } };

export default function OfflinePage() {
  return (
    <section className="mx-auto flex min-h-[60vh] max-w-xl flex-col items-center justify-center px-6 py-24 text-center">
      <p className="text-[10.5px] font-semibold uppercase tracking-[0.3em] text-gold">No connection</p>
      <h1 className="mt-4 text-4xl font-light">You are offline</h1>
      <p className="mt-4 text-muted-foreground">
        Check your internet connection and try again. Listings and enquiries need a connection to load.
      </p>
      <Link href="/" className="btn-lux mt-8">
        Try again
      </Link>
    </section>
  );
}
