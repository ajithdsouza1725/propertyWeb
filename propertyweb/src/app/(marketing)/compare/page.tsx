"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { PageIntro } from "@/components/site/page-intro";
import { apiFetch, mediaAbsoluteUrl } from "@/lib/api";
import { formatINR, formatCompactINR } from "@/lib/format";
import { getCompareIds, clearCompare, removeFromCompare } from "@/lib/compare";
import { X, Home } from "lucide-react";

type PropertyDetail = {
  id: number;
  title: string;
  slug: string;
  purpose: string;
  price: number;
  propertyType: string | null;
  locality: string | null;
  city: string | null;
  bedrooms: number | null;
  bathrooms: number | null;
  areaSqft: number | null;
  parkingCount: number | null;
  furnishingStatus: string | null;
  possessionStatus: string | null;
  imageUrls: string[];
};

const ROWS: { label: string; render: (p: PropertyDetail) => string }[] = [
  { label: "Price", render: (p) => formatINR(p.price) },
  { label: "Price/sqft", render: (p) => p.areaSqft ? `₹${Math.round(p.price / p.areaSqft).toLocaleString("en-IN")}` : "—" },
  { label: "Type", render: (p) => p.propertyType ?? "—" },
  { label: "Purpose", render: (p) => (p.purpose ?? "").toLowerCase() },
  { label: "Locality", render: (p) => p.locality ?? "—" },
  { label: "Bedrooms", render: (p) => p.bedrooms != null ? String(p.bedrooms) : "—" },
  { label: "Bathrooms", render: (p) => p.bathrooms != null ? String(p.bathrooms) : "—" },
  { label: "Area", render: (p) => p.areaSqft ? `${p.areaSqft.toLocaleString("en-IN")} sqft` : "—" },
  { label: "Parking", render: (p) => p.parkingCount != null ? String(p.parkingCount) : "—" },
  { label: "Furnishing", render: (p) => p.furnishingStatus ?? "—" },
  { label: "Possession", render: (p) => p.possessionStatus ?? "—" },
];

export default function ComparePage() {
  const [properties, setProperties] = useState<PropertyDetail[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const ids = getCompareIds();
    // Nothing to compare: skip the fetches, just finish loading (state is only set in promise callbacks).
    if (ids.length === 0) {
      Promise.resolve().then(() => setLoading(false));
      return;
    }

    // Try individual fetches first, fall back to bulk fetch
    Promise.all(
      ids.map((id) =>
        apiFetch<PropertyDetail>(`/api/public/properties/${id}`)
          .catch(() => null)
      )
    ).then((results) => {
      const found = results.filter(Boolean) as PropertyDetail[];
      if (found.length > 0) {
        setProperties(found);
        setLoading(false);
        return;
      }
      // Fallback: fetch all and filter by ID
      return apiFetch<{ content: PropertyDetail[] }>("/api/public/properties?size=500")
        .then((data) => {
          const all = data.content ?? [];
          const matched = ids.map((id) => all.find((p) => p.id === id)).filter(Boolean) as PropertyDetail[];
          setProperties(matched);
        })
        .catch(() => setProperties([]));
    }).finally(() => setLoading(false));
  }, []);

  const intro = (
    <PageIntro
        watermark={"Shortlist"}
      eyebrow="Side by side"
      title="Compare"
      accent="residences"
      breadcrumb={[{ label: "Home", href: "/" }, { label: "Properties", href: "/listings" }, { label: "Compare" }]}
      meta={loading ? "Loading" : `${properties.length} of 3 selected`}
      aside={
        properties.length > 0 ? (
          <button type="button" className="link-lux text-ivory" onClick={() => { clearCompare(); setProperties([]); }}>
            Clear all
          </button>
        ) : undefined
      }
    />
  );

  if (loading) {
    return (
      <div className="bg-background">
        {intro}
        <div className="mx-auto max-w-7xl px-6 py-24 text-center text-[11px] uppercase tracking-[0.28em] text-muted-foreground lg:px-10">
          Preparing comparison…
        </div>
      </div>
    );
  }

  if (properties.length === 0) {
    return (
      <div className="bg-background">
        {intro}
        <div className="mx-auto max-w-xl px-6 py-24 text-center">
          <h2 className="text-[2rem] font-normal">Nothing selected <em className="font-light text-primary">yet</em></h2>
          <div className="gold-rule mx-auto mt-6 w-20" />
          <p className="mt-6 text-sm leading-7 text-muted-foreground">
            Choose &ldquo;Compare&rdquo; on up to three listings to view them side by side.
          </p>
          <Link href="/listings" className="btn-lux mt-10">View all properties</Link>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-background">
      {intro}
      <div className="mx-auto max-w-7xl px-6 py-16 lg:px-10">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] border-collapse">
            <thead>
              <tr>
                <th className="w-44 align-bottom" />
                {properties.map((p) => (
                  <th key={p.id} className="px-4 pb-8 text-left align-bottom font-normal">
                    <div className="relative">
                      <button
                        type="button"
                        onClick={() => { removeFromCompare(p.id); setProperties((prev) => prev.filter((x) => x.id !== p.id)); }}
                        className="absolute right-2 top-2 z-10 bg-ivory/95 p-1.5 text-foreground hover:bg-ink hover:text-ivory"
                        aria-label="Remove"
                      >
                        <X className="size-3" />
                      </button>
                      <div className="frame-gold relative aspect-[4/3] overflow-hidden bg-muted">
                        {p.imageUrls?.[0] ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={mediaAbsoluteUrl(p.imageUrls[0])} alt="" className="h-full w-full object-cover" />
                        ) : (
                          <div className="flex h-full items-center justify-center">
                            <Home className="size-8 text-gold/60" strokeWidth={1} />
                          </div>
                        )}
                      </div>
                      <div className="mt-4 text-[10px] font-semibold uppercase tracking-[0.26em] text-primary">
                        {p.locality ?? p.city ?? "Mangalore"}
                      </div>
                      <Link href={`/property/${p.slug}`} className="mt-2 line-clamp-2 block font-display text-[1.35rem] leading-tight transition-colors hover:text-primary">
                        {p.title}
                      </Link>
                      <div className="mt-3 font-display text-2xl">{formatCompactINR(p.price)}</div>
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {ROWS.map((row) => (
                <tr key={row.label} className="border-t border-border">
                  <td className="py-4 pr-4 text-[10px] font-semibold uppercase tracking-[0.26em] text-muted-foreground">{row.label}</td>
                  {properties.map((p) => (
                    <td key={p.id} className="px-4 py-4 text-sm capitalize">
                      {row.render(p)}
                    </td>
                  ))}
                </tr>
              ))}
              <tr className="border-t border-border">
                <td />
                {properties.map((p) => (
                  <td key={p.id} className="px-4 pt-8">
                    <Link href={`/property/${p.slug}`} className="link-lux">View residence</Link>
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
