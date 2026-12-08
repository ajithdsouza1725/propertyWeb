import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PublicPropertyCard, type PublicPropertySummary } from "@/components/property/public-property-card";
import Link from "next/link";
import { PageIntro } from "@/components/site/page-intro";
import { apiFetch } from "@/lib/api";
import type { PageResponse } from "@/lib/page-response";
import { fetchPublicLocalities, type PublicLocality } from "@/lib/catalog";
import { formatCompactINR } from "@/lib/format";
import { PriceTrend } from "@/components/locality/price-trend";
import { typePlural } from "@/lib/seo-combos";

async function getLocality(slug: string) {
  const all = await fetchPublicLocalities();
  return all.find((l) => l.slug === slug) ?? null;
}

async function getLocalityListings(slug: string): Promise<{ rows: PublicPropertySummary[]; total: number }> {
  try {
    // 50 is the API's page-size cap; the snapshot below is computed from these rows.
    const res = await apiFetch<PageResponse<PublicPropertySummary>>(
      `/api/public/properties?locality=${encodeURIComponent(slug)}&page=0&size=50`
    );
    const rows = Array.isArray(res?.content) ? res.content : [];
    return { rows, total: typeof res?.totalElements === "number" ? res.totalElements : rows.length };
  } catch {
    return { rows: [], total: 0 };
  }
}

type LocalityGuide = {
  guideIntro: string | null;
  schools: string | null;
  hospitals: string | null;
  commute: string | null;
  upcoming: string | null;
  prices: {
    liveListings: number;
    minPerSqft: number | null;
    maxPerSqft: number | null;
    perSqftCount: number;
    minRent: number | null;
    maxRent: number | null;
    rentCount: number;
  } | null;
};

/** Area guide written by the team plus price ranges across all live listings here. */
async function getLocalityGuide(slug: string): Promise<LocalityGuide | null> {
  try {
    return await apiFetch<LocalityGuide>(`/api/public/localities/${encodeURIComponent(slug)}/guide`);
  } catch {
    return null;
  }
}

function lines(v: string | null | undefined): string[] {
  return (v ?? "").split("\n").map((x) => x.trim()).filter(Boolean);
}

function rangeText(lo: number | null, hi: number | null, fmt: (n: number) => string): string | null {
  if (lo == null || hi == null || lo <= 0) return null;
  return lo === hi ? fmt(lo) : `${fmt(lo)} – ${fmt(hi)}`;
}

function priceRange(values: number[]): string | null {
  const v = values.filter((x) => Number.isFinite(x) && x > 0);
  if (!v.length) return null;
  const lo = Math.min(...v);
  const hi = Math.max(...v);
  return lo === hi ? formatCompactINR(lo) : `${formatCompactINR(lo)} – ${formatCompactINR(hi)}`;
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const loc = await getLocality(slug);
  if (!loc) return { title: "Locality Not Found" };
  const title = `Properties in ${loc.name}, Mangalore`;
  const description = `Browse verified properties in ${loc.name}, Mangalore. Apartments, villas, plots and more. Buy, rent or sell on RohanReality.`;
  return { title, description, openGraph: { title, description } };
}

export default async function LocalityPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  let locality: PublicLocality | null = null;
  try {
    locality = await getLocality(slug);
  } catch {
    locality = null;
  }
  if (!locality) notFound();

  const [{ rows: listings, total }, guide] = await Promise.all([getLocalityListings(slug), getLocalityGuide(slug)]);
  // "<Type> in <Area>" links, e.g. Apartments (4) → /locality/kadri/apartment
  const typeCounts = new Map<string, [string, string, number]>();
  for (const p of listings) {
    if (!p.propertyTypeSlug) continue;
    const cur = typeCounts.get(p.propertyTypeSlug);
    typeCounts.set(p.propertyTypeSlug, [p.propertyTypeSlug, p.propertyType, (cur?.[2] ?? 0) + 1]);
  }
  const typesHere = [...typeCounts.values()].sort((a, b) => b[2] - a[2]);

  // Area guide: each part shows only when the team has filled it in.
  const guideSections = [
    { title: "Schools & colleges", items: lines(guide?.schools) },
    { title: "Hospitals", items: lines(guide?.hospitals) },
    { title: "Getting around", items: lines(guide?.commute) },
    { title: "What’s being built", items: lines(guide?.upcoming) },
  ].filter((g) => g.items.length > 0);
  const guideIntro = guide?.guideIntro?.trim() || null;
  const sqftRange = rangeText(guide?.prices?.minPerSqft ?? null, guide?.prices?.maxPerSqft ?? null, (n) => `₹${n.toLocaleString("en-IN")}`);
  const rentRangeAll = rangeText(guide?.prices?.minRent ?? null, guide?.prices?.maxRent ?? null, formatCompactINR);
  const guidePrices = [
    sqftRange && {
      k: "Sale price / sq ft",
      v: sqftRange,
      note: `${guide!.prices!.perSqftCount} sale ${guide!.prices!.perSqftCount === 1 ? "listing" : "listings"} with area`,
    },
    rentRangeAll && {
      k: "Monthly rent",
      v: rentRangeAll,
      note: `${guide!.prices!.rentCount} rental ${guide!.prices!.rentCount === 1 ? "listing" : "listings"}`,
    },
  ].filter(Boolean) as { k: string; v: string; note: string }[];
  const showGuide = Boolean(guideIntro) || guideSections.length > 0 || guidePrices.length > 0;

  // Market snapshot: computed only from this locality's live listings returned by the API.
  const forSale = listings.filter((p) => String(p.purpose).toLowerCase() !== "rent");
  const toLet = listings.filter((p) => String(p.purpose).toLowerCase() === "rent");
  const perSqft = forSale
    .filter((p) => p.areaSqft && p.areaSqft > 0 && p.price > 0)
    .map((p) => p.price / Number(p.areaSqft));
  const avgSqft = perSqft.length ? Math.round(perSqft.reduce((a, b) => a + b, 0) / perSqft.length) : null;
  const saleRange = priceRange(forSale.map((p) => Number(p.price)));
  const rentRange = priceRange(toLet.map((p) => Number(p.price)));
  const snapshot = [
    { k: "Live listings", v: total.toLocaleString("en-IN"), note: null },
    { k: "For sale · To let", v: `${forSale.length} · ${toLet.length}`, note: null },
    saleRange && { k: "Sale prices", v: saleRange, note: null },
    rentRange && { k: "Monthly rent", v: rentRange, note: null },
    avgSqft && {
      k: "Avg. ₹ / sq ft",
      v: avgSqft.toLocaleString("en-IN"),
      note: `for sale, ${perSqft.length} ${perSqft.length === 1 ? "listing" : "listings"} with area`,
    },
  ].filter(Boolean) as { k: string; v: string; note: string | null }[];

  return (
    <div className="bg-background">
      <PageIntro
        watermark={locality.name}
        eyebrow={locality.isFeatured ? "Popular Neighbourhood" : "Neighbourhood"}
        title={locality.name}
        accent={locality.city || "Mangalore"}
        breadcrumb={[{ label: "Home", href: "/" }, { label: "Neighbourhoods", href: "/localities" }, { label: locality.name }]}
        lead={`Verified homes, plots and commercial addresses currently available in ${locality.name}. Every listing below has been reviewed by our team.`}
      />

      {listings.length > 0 && (
        <section aria-labelledby="market-snapshot" className="border-b border-border">
          <div className="mx-auto max-w-7xl px-6 pt-10 lg:px-10">
            <div className="flex flex-wrap items-baseline justify-between gap-4">
              <div className="flex items-center gap-4">
                <span aria-hidden className="h-px w-10 bg-gold" />
                <p id="market-snapshot" className="eyebrow">Market snapshot</p>
              </div>
              <p className="text-[10px] uppercase tracking-[0.24em] text-muted-foreground">
                {total > listings.length
                  ? `From the latest ${listings.length} of ${total} live listings on RohanReality`
                  : "From live listings on RohanReality"}
              </p>
            </div>
          </div>
          <dl className="mx-auto grid max-w-7xl grid-cols-2 px-6 md:grid-cols-3 lg:px-10 xl:grid-cols-5">
            {snapshot.map(({ k, v, note }, i) => (
              <div key={k} className={`py-8 pr-4 ${i > 0 ? "md:border-l md:border-border md:pl-8" : ""}`}>
                <dt className="text-[10px] font-semibold uppercase tracking-[0.28em] text-muted-foreground">{k}</dt>
                <dd className="mt-3 font-display text-[clamp(1.6rem,2.4vw,2.25rem)] leading-none">{v}</dd>
                {note && <p className="mt-2 text-[11px] text-muted-foreground">{note}</p>}
              </div>
            ))}
          </dl>
        </section>
      )}

      {showGuide && (
        <section aria-labelledby="area-guide" className="border-b border-border">
          <div className="mx-auto grid max-w-7xl gap-12 px-6 py-16 lg:grid-cols-12 lg:px-10">
            <div className="lg:col-span-4">
              <div className="flex items-center gap-4">
                <span aria-hidden className="h-px w-10 bg-gold" />
                <p className="eyebrow">Area guide</p>
              </div>
              <h2 id="area-guide" className="section-heading mt-5">
                Living in <em className="font-light">{locality.name}</em>
              </h2>
              {guideIntro && <p className="mt-6 text-sm leading-7 text-muted-foreground">{guideIntro}</p>}
              {guidePrices.length > 0 && (
                <dl className="mt-10 border-t border-border">
                  {guidePrices.map(({ k, v, note }) => (
                    <div key={k} className="border-b border-border py-5">
                      <dt className="text-[10px] font-semibold uppercase tracking-[0.28em] text-muted-foreground">{k}</dt>
                      <dd className="mt-2 font-display text-[1.7rem] leading-none">{v}</dd>
                      <p className="mt-2 text-[11px] text-muted-foreground">From {note} live on RohanReality</p>
                    </div>
                  ))}
                </dl>
              )}
            </div>
            {guideSections.length > 0 && (
              <div className="grid gap-px self-start bg-border sm:grid-cols-2 lg:col-span-8">
                {guideSections.map((g, idx) => (
                  // An odd last card spans the row, so no empty grey cell is left beside it.
                  <div
                    key={g.title}
                    className={`bg-background p-7 ${idx === guideSections.length - 1 && guideSections.length % 2 === 1 ? "sm:col-span-2" : ""}`}
                  >
                    <h3 className="text-[10.5px] font-semibold uppercase tracking-[0.28em] text-primary">{g.title}</h3>
                    <ul className="mt-5 space-y-3">
                      {g.items.map((item, i) => (
                        <li key={`${i}-${item}`} className="flex gap-3 text-sm leading-6">
                          <span aria-hidden className="mt-[0.6rem] h-1 w-1 shrink-0 rotate-45 bg-gold" />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>
      )}

      <div className="mx-auto max-w-7xl px-6 pt-16 lg:px-10">
        <PriceTrend slug={slug} name={locality.name} />
      </div>

      <section className="mx-auto max-w-7xl px-6 py-16 lg:px-10 lg:py-24">
        {typesHere.length > 1 && (
          <nav aria-label={`Property types in ${locality.name}`} className="mb-12">
            <ul className="flex flex-wrap gap-2">
              {typesHere.map(([tSlug, tName, n]) => (
                <li key={tSlug}>
                  <Link
                    href={`/locality/${slug}/${tSlug}`}
                    className="inline-block border border-border px-4 py-2 text-sm hover:border-foreground"
                  >
                    {typePlural(tName)} <span className="text-muted-foreground">({n})</span>
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        )}
        {listings.length ? (
          <div className="grid gap-x-8 gap-y-14 sm:grid-cols-2 lg:grid-cols-3">
            {listings.map((p) => <PublicPropertyCard key={p.id} property={p} />)}
          </div>
        ) : (
          <div className="border border-border bg-card px-8 py-20 text-center">
            <p className="eyebrow">Nothing listed yet</p>
            <h2 className="mt-5 text-[2rem] font-normal">
              Looking in <em className="font-light text-primary">{locality.name}</em>?
            </h2>
            <p className="mx-auto mt-4 max-w-sm text-sm leading-7 text-muted-foreground">
              Brief us and we will tell you first when something suitable comes up here.
            </p>
            <Link href="/post-requirement" className="btn-lux mt-10">Brief our team</Link>
          </div>
        )}

        <div className="mt-20 flex flex-wrap items-center justify-between gap-6 border-t border-border pt-10">
          <p className="font-display text-2xl">
            Own property in {locality.name}? <em className="font-light text-primary">Know its worth.</em>
          </p>
          <div className="flex flex-wrap items-center gap-6">
            <Link href="/property-valuation" className="btn-lux">Free valuation</Link>
            <Link href="/localities" className="link-lux">All neighbourhoods</Link>
          </div>
        </div>
      </section>
    </div>
  );
}
