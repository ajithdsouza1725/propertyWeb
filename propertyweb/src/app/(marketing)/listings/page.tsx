import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ListingsFilters } from "@/components/listings/listings-filters";
import { SaveSearchButton } from "@/components/account/save-search-button";
import { ListingsSort } from "@/components/listings/listings-sort";
import { PublicPropertyCard, type PublicPropertySummary } from "@/components/property/public-property-card";
import { PageIntro } from "@/components/site/page-intro";
import { apiFetch, getApiErrorMessage } from "@/lib/api";
import { parseBudgetToPriceRange } from "@/lib/budget-parse";
import type { PageResponse } from "@/lib/page-response";
import { SAMPLE_FALLBACK_ENABLED, SAMPLE_LISTINGS } from "@/lib/sample-data";
import { ChevronLeft, ChevronRight, X } from "lucide-react";

export const metadata: Metadata = {
  title: "Properties for Sale & Rent in Mangalore",
  description: "Browse admin-verified flats, houses, plots and commercial spaces for sale and rent across Mangalore. Filter by locality, budget and type.",
  alternates: { canonical: "/listings" },
};


type SP = Record<string, string | string[] | undefined>;

function first(v: string | string[] | undefined) {
  return Array.isArray(v) ? v[0] : v;
}

function purposeLabel(p?: string) {
  if (!p) return null;
  const m: Record<string, string> = { buy: "Buy", rent: "Rent" };
  return m[p.toLowerCase()] ?? p;
}

const TYPE_LABELS: Record<string, string> = {
  apartment: "Apartments",
  villa: "Villas",
  "independent-house": "Houses",
  plot: "Plots & Land",
  commercial: "Commercial Properties",
};

function typeLabel(t?: string) {
  if (!t) return null;
  return TYPE_LABELS[t.toLowerCase()] ?? (t.charAt(0).toUpperCase() + t.slice(1));
}

export default async function ListingsPage({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const purpose = first(sp.purpose);
  const locality = first(sp.locality);
  const type = first(sp.type);
  const budget = first(sp.budget);
  const q = (first(sp.q) ?? "").trim().toLowerCase();
  const minBedrooms = first(sp.minBedrooms);
  const minAreaSqft = first(sp.minAreaSqft);
  const sort = first(sp.sort) ?? "relevance";
  const page = Math.max(0, Number(first(sp.page) ?? 0) || 0);
  const { minPrice, maxPrice } = parseBudgetToPriceRange(budget, purpose);

  const params = new URLSearchParams();
  if (purpose) params.set("purpose", purpose);
  if (locality) params.set("locality", locality);
  if (type) params.set("type", type);
  if (q) params.set("q", q);
  if (minPrice != null) params.set("minPrice", String(minPrice));
  if (maxPrice != null) params.set("maxPrice", String(maxPrice));
  if (minBedrooms) params.set("minBedrooms", String(minBedrooms));
  if (minAreaSqft) params.set("minAreaSqft", String(minAreaSqft));
  if (sort && sort !== "relevance") params.set("sort", sort);
  params.set("page", String(page));
  params.set("size", "12");

  let payload: PageResponse<PublicPropertySummary> = { content: [], totalElements: 0, totalPages: 0, number: 0, size: 12 };
  let fetchError: string | null = null;
  try {
    const res = await apiFetch<PageResponse<PublicPropertySummary>>(`/api/public/properties?${params.toString()}`);
    // A different server on the API port can answer with another shape; use sample data then.
    if (!Array.isArray(res?.content) || typeof res.totalElements !== "number") {
      throw new Error("Unexpected listings response shape");
    }
    payload = res;
  } catch (e: unknown) {
    fetchError = getApiErrorMessage(e, "Could not load listings. Please try again in a moment.");
  }
  if (fetchError && SAMPLE_FALLBACK_ENABLED) {
    // Development only: filter sample data when the API is offline
    let filtered = SAMPLE_LISTINGS as PublicPropertySummary[];
    if (purpose) filtered = filtered.filter((p) => p.purpose === purpose);
    if (locality) filtered = filtered.filter((p) => p.localitySlug === locality);
    if (type) filtered = filtered.filter((p) => p.propertyTypeSlug === type);
    if (q) filtered = filtered.filter((p) => p.title.toLowerCase().includes(q) || (p.locality ?? "").toLowerCase().includes(q));
    if (minPrice != null) filtered = filtered.filter((p) => p.price >= minPrice);
    if (maxPrice != null) filtered = filtered.filter((p) => p.price <= maxPrice);
    if (minBedrooms) filtered = filtered.filter((p) => (p.bedrooms ?? 0) >= Number(minBedrooms));

    const startIdx = page * 12;
    const sliced = filtered.slice(startIdx, startIdx + 12);
    payload = {
      content: sliced,
      totalElements: filtered.length,
      totalPages: Math.ceil(filtered.length / 12),
      number: page,
      size: 12,
    };
    fetchError = null; // Don't show error since we have sample data
  }

  const rows = payload.content ?? [];
  const total = payload.totalElements;
  const totalPages = Math.max(1, payload.totalPages);
  const size = payload.size || 12;
  // Clamp page to valid range so out-of-bounds URLs don't show nonsensical ranges
  const safePage = Math.min(page, Math.max(0, totalPages - 1));
  const start = total === 0 ? 0 : Math.min(safePage * size + 1, total);
  const end = Math.min((safePage + 1) * size, total);

  function pageHref(nextPage: number) {
    const p = new URLSearchParams();
    if (purpose) p.set("purpose", purpose);
    if (locality) p.set("locality", locality);
    if (type) p.set("type", type);
    if (budget) p.set("budget", budget);
    if (q) p.set("q", q);
    if (minBedrooms) p.set("minBedrooms", String(minBedrooms));
    if (minAreaSqft) p.set("minAreaSqft", String(minAreaSqft));
    if (sort && sort !== "relevance") p.set("sort", sort);
    if (minPrice != null) p.set("minPrice", String(minPrice));
    if (maxPrice != null) p.set("maxPrice", String(maxPrice));
    p.set("page", String(nextPage));
    p.set("size", "12");
    return `/listings?${p.toString()}`;
  }

  /** Current URL without one filter (and back to page 1): the href of that chip's remove "×". */
  function withoutParam(key: string) {
    const p = new URLSearchParams();
    for (const [k, v] of Object.entries(sp)) {
      const val = first(v);
      if (val == null || val === "" || k === key || k === "page" || k === "size") continue;
      // Removing the budget also drops any price bounds that came from it.
      if (key === "budget" && (k === "minPrice" || k === "maxPrice")) continue;
      p.set(k, val);
    }
    const qs = p.toString();
    return qs ? `/listings?${qs}` : "/listings";
  }

  const activeFilters = [
    purpose && { label: purposeLabel(purpose)!, href: withoutParam("purpose") },
    locality && { label: locality, href: withoutParam("locality") },
    type && { label: typeLabel(type) ?? type, href: withoutParam("type") },
    budget && { label: `Budget: ${budget}`, href: withoutParam("budget") },
    q && { label: `"${q}"`, href: withoutParam("q") },
    minBedrooms && { label: `${minBedrooms}+ BHK`, href: withoutParam("minBedrooms") },
    minAreaSqft && { label: `${minAreaSqft}+ sq ft`, href: withoutParam("minAreaSqft") },
  ].filter(Boolean) as { label: string; href: string }[];

  const loc = locality ? locality.charAt(0).toUpperCase() + locality.slice(1) : null;
  const heading = type ? (typeLabel(type) ?? "Properties") : purpose === "rent" ? "Homes" : purpose ? "Properties" : "Properties";
  const accent = type
    ? (loc ? `in ${loc}` : "in Mangalore")
    : purpose === "rent"
      ? (loc ? `for rent in ${loc}` : "for rent in Mangalore")
      : purpose
        ? (loc ? `for sale in ${loc}` : "for sale in Mangalore")
        : (loc ? `in ${loc}` : "in Mangalore");

  return (
    <div className="min-h-screen bg-background">
      <PageIntro
        dark
        watermark={loc ?? "Mangalore"}
        eyebrow="Properties"
        title={heading}
        accent={accent}
        breadcrumb={[{ label: "Home", href: "/" }, { label: "Properties", href: purpose ? "/listings" : undefined }, ...(purpose ? [{ label: purposeLabel(purpose) ?? purpose }] : [])]}
        meta={
          total === 0
            ? "No results"
            : <>{total.toLocaleString("en-IN")} {total === 1 ? "residence" : "residences"}<span className="mx-3 inline-block h-px w-5 bg-gold align-middle" />showing {start}–{end}</>
        }
        aside={
          <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
            <Link
              href={`/map${purpose || type ? `?${new URLSearchParams({ ...(purpose ? { purpose } : {}), ...(type ? { type } : {}) })}` : ""}`}
              className="link-lux text-ivory"
            >
              Map view
            </Link>
            <div className="flex items-center gap-3">
              <span className="text-[10px] font-semibold uppercase tracking-[0.28em] text-ivory/50">Sort</span>
              <Suspense fallback={null}>
                <ListingsSort value={sort} />
              </Suspense>
            </div>
          </div>
        }
      />

      {activeFilters.length > 0 && (
        <div className="border-b border-border">
          <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-3 px-6 py-4 lg:px-10">
            <span className="text-[10px] font-semibold uppercase tracking-[0.28em] text-muted-foreground">Refined by</span>
            {activeFilters.map((f) => (
              <Link
                key={f.label}
                href={f.href}
                aria-label={`Remove filter: ${f.label}`}
                className="group inline-flex items-center gap-2 border border-border bg-card px-3 py-1.5 text-[11px] capitalize tracking-[0.06em] text-foreground transition-colors hover:border-gold"
              >
                {f.label}
                <X className="size-3 text-muted-foreground transition-colors group-hover:text-primary" strokeWidth={1.5} aria-hidden />
              </Link>
            ))}
            <Link href="/listings" className="link-lux ml-2">Clear all</Link>
            <div className="ml-auto">
              <SaveSearchButton
                params={{ purpose, locality, type, q: q || undefined, budget, minBedrooms, minAreaSqft }}
                priceRange={{ minPrice, maxPrice }}
              />
            </div>
          </div>
        </div>
      )}

      {fetchError && (
        <div className="mx-auto max-w-7xl px-6 pt-6 lg:px-10">
          <div role="alert" className="border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive">
            {fetchError}
          </div>
        </div>
      )}

      <div className="mx-auto max-w-7xl px-6 py-12 lg:px-10 lg:py-16">
        <div className="grid gap-8 lg:grid-cols-12 lg:gap-12">
          <aside className="lg:col-span-3">
            <div className="lg:sticky lg:top-28">
              <Suspense fallback={<div className="skeleton h-64" aria-label="Loading filters" />}>
                <ListingsFilters />
              </Suspense>
            </div>
          </aside>

          <section className="lg:col-span-9">
            {rows.length > 0 ? (
              <>
                <div className="grid gap-x-8 gap-y-14 sm:grid-cols-2 xl:grid-cols-3">
                  {rows.map((p) => (
                    <PublicPropertyCard key={p.id} property={p} />
                  ))}
                </div>

                {totalPages > 1 && (
                  <nav aria-label="Pagination" className="mt-20 flex items-center justify-between border-t border-border pt-8">
                    {safePage > 0 ? (
                      <Link href={pageHref(safePage - 1)} className="link-lux inline-flex items-center gap-2">
                        <ChevronLeft className="size-3.5" strokeWidth={1.5} /> Previous
                      </Link>
                    ) : (
                      <span className="text-[11px] font-semibold uppercase tracking-[0.26em] text-muted-foreground/40">Previous</span>
                    )}
                    <div className="hidden items-center gap-6 sm:flex">
                      {Array.from({ length: Math.min(5, totalPages) }).map((_, i) => {
                        const pg = Math.max(0, Math.min(safePage - 2, totalPages - 5)) + i;
                        return pg === safePage ? (
                          <span key={pg} aria-current="page" className="border-b border-gold pb-1 font-display text-2xl text-foreground">
                            {String(pg + 1).padStart(2, "0")}
                          </span>
                        ) : (
                          <Link key={pg} href={pageHref(pg)} className="pb-1 font-display text-2xl text-muted-foreground transition-colors hover:text-primary">
                            {String(pg + 1).padStart(2, "0")}
                          </Link>
                        );
                      })}
                    </div>
                    <span className="font-display text-lg text-muted-foreground sm:hidden">
                      {safePage + 1} / {totalPages}
                    </span>
                    {safePage < totalPages - 1 ? (
                      <Link href={pageHref(safePage + 1)} className="link-lux inline-flex items-center gap-2">
                        Next <ChevronRight className="size-3.5" strokeWidth={1.5} />
                      </Link>
                    ) : (
                      <span className="text-[11px] font-semibold uppercase tracking-[0.26em] text-muted-foreground/40">Next</span>
                    )}
                  </nav>
                )}
              </>
            ) : (
              <div className="border border-border bg-card px-8 py-24 text-center">
                <p className="eyebrow">Nothing yet</p>
                <h2 className="mx-auto mt-5 max-w-md text-[2.2rem] font-normal leading-tight">
                  No residences match <em className="font-light text-primary">this brief</em>
                </h2>
                <div className="gold-rule mx-auto mt-8 w-24" />
                <p className="mx-auto mt-8 max-w-sm text-sm leading-7 text-muted-foreground">
                  Widen the budget, remove a filter, or tell us what you are looking for and we will search privately.
                </p>
                <div className="mt-10 flex flex-wrap items-center justify-center gap-6">
                  <Link href="/listings" className="btn-lux">Clear filters</Link>
                  <Link href="/post-requirement" className="link-lux">Brief our team</Link>
                </div>
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
