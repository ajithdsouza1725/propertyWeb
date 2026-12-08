import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PublicPropertyCard, type PublicPropertySummary } from "@/components/property/public-property-card";
import { PageIntro } from "@/components/site/page-intro";
import { apiFetch } from "@/lib/api";
import type { PageResponse } from "@/lib/page-response";
import { fetchPublicLocalities, fetchPublicPropertyTypes } from "@/lib/catalog";
import { formatCompactINR } from "@/lib/format";
import { typePlural, typePluralLower } from "@/lib/seo-combos";

/**
 * "<Type> in <Area>, Mangalore" landing page, e.g. /locality/kadri/apartment.
 * Built for search: people search "apartments in Kadri", not "listings?type=…".
 * Pages with no live listing still render (useful to visitors) but are not indexed.
 */

const SITE = (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000").replace(/\/$/, "");

/**
 * The public type list only has the top-level groups (Residential, Commercial, Land…), while
 * listings carry finer types (apartment, villa…). So a type is known if it is in the catalog or
 * if any live listing uses it; its display name comes from either.
 */
async function resolve(slug: string, typeSlug: string) {
  try {
    const [locs, types, sample] = await Promise.all([
      fetchPublicLocalities(),
      fetchPublicPropertyTypes().catch(() => []),
      apiFetch<PageResponse<PublicPropertySummary>>(`/api/public/properties?type=${encodeURIComponent(typeSlug)}&page=0&size=1`)
        .then((r) => r.content?.[0] ?? null)
        .catch(() => null),
    ]);
    const locality = locs.find((l) => l.slug === slug) ?? null;
    const fromCatalog = types.find((t) => t.slug === typeSlug);
    const name = fromCatalog?.name ?? (sample?.propertyTypeSlug === typeSlug ? sample.propertyType : null);
    return { locality, type: name ? { slug: typeSlug, name } : null };
  } catch {
    return { locality: null, type: null };
  }
}

async function listings(query: string): Promise<{ rows: PublicPropertySummary[]; total: number }> {
  try {
    const res = await apiFetch<PageResponse<PublicPropertySummary>>(`/api/public/properties?${query}&page=0&size=50`);
    const rows = Array.isArray(res?.content) ? res.content : [];
    return { rows, total: typeof res?.totalElements === "number" ? res.totalElements : rows.length };
  } catch {
    return { rows: [], total: 0 };
  }
}

function summary(rows: PublicPropertySummary[]) {
  const sale = rows.filter((r) => String(r.purpose).toLowerCase() !== "rent");
  const rent = rows.filter((r) => String(r.purpose).toLowerCase() === "rent");
  const range = (xs: number[]) => (xs.length ? { min: Math.min(...xs), max: Math.max(...xs) } : null);
  const perSqft = sale.filter((r) => r.areaSqft && r.areaSqft > 0 && r.price > 0).map((r) => r.price / (r.areaSqft as number));
  return {
    saleCount: sale.length,
    rentCount: rent.length,
    salePrice: range(sale.map((r) => r.price).filter((p) => p > 0)),
    rent: range(rent.map((r) => r.price).filter((p) => p > 0)),
    avgPerSqft: perSqft.length ? Math.round(perSqft.reduce((a, b) => a + b, 0) / perSqft.length) : null,
  };
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string; type: string }>;
}): Promise<Metadata> {
  const { slug, type: typeSlug } = await params;
  const { locality, type } = await resolve(slug, typeSlug);
  if (!locality || !type) return { title: "Page Not Found" };
  const { total } = await listings(`locality=${encodeURIComponent(slug)}&type=${encodeURIComponent(typeSlug)}`);
  const what = typePlural(type.name);
  const title = `${what} in ${locality.name}, Mangalore`;
  const description =
    total > 0
      ? `${total} verified ${typePluralLower(type.name)} for sale and rent in ${locality.name}, Mangalore. Prices, photos and documents checked by the RohanReality team.`
      : `${what} in ${locality.name}, Mangalore. Tell us what you need and we will let you know when one is listed.`;
  return {
    title,
    description,
    alternates: { canonical: `/locality/${slug}/${typeSlug}` },
    openGraph: { title, description },
    // Thin pages (no listings) stay out of search results.
    robots: total > 0 ? undefined : { index: false, follow: true },
  };
}

export default async function LocalityTypePage({
  params,
}: {
  params: Promise<{ slug: string; type: string }>;
}) {
  const { slug, type: typeSlug } = await params;
  const { locality, type } = await resolve(slug, typeSlug);
  if (!locality || !type) notFound();

  const [here, inArea, ofType] = await Promise.all([
    listings(`locality=${encodeURIComponent(slug)}&type=${encodeURIComponent(typeSlug)}`),
    listings(`locality=${encodeURIComponent(slug)}`),
    listings(`type=${encodeURIComponent(typeSlug)}`),
  ]);
  const rows = here.rows;
  const s = summary(rows);
  const what = typePlural(type.name);

  // Internal links: other types in this area, and this type in other areas (only where listings exist).
  const otherTypes = [...new Map(
    inArea.rows
      .filter((r) => r.propertyTypeSlug && r.propertyTypeSlug !== typeSlug)
      .map((r) => [r.propertyTypeSlug, r.propertyType] as const),
  )].slice(0, 8);
  const otherAreas = [...new Map(
    ofType.rows
      .filter((r) => r.localitySlug && r.localitySlug !== slug)
      .map((r) => [r.localitySlug as string, r.locality as string] as const),
  )].slice(0, 10);

  const pageUrl = `${SITE}/locality/${slug}/${typeSlug}`;
  const breadcrumbLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: SITE },
      { "@type": "ListItem", position: 2, name: "Localities", item: `${SITE}/localities` },
      { "@type": "ListItem", position: 3, name: locality.name, item: `${SITE}/locality/${slug}` },
      { "@type": "ListItem", position: 4, name: what, item: pageUrl },
    ],
  };
  const listLd = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: `${what} in ${locality.name}, Mangalore`,
    numberOfItems: here.total,
    itemListElement: rows.slice(0, 20).map((p, i) => ({
      "@type": "ListItem",
      position: i + 1,
      url: `${SITE}/property/${p.slug}`,
      name: p.title,
    })),
  };
  const ld = (o: object) => ({ __html: JSON.stringify(o).replace(/</g, "\\u003c") });

  const facts = [
    s.saleCount ? ["For sale", String(s.saleCount)] : null,
    s.rentCount ? ["For rent", String(s.rentCount)] : null,
    s.salePrice
      ? ["Sale prices", s.salePrice.min === s.salePrice.max ? formatCompactINR(s.salePrice.min) : `${formatCompactINR(s.salePrice.min)} – ${formatCompactINR(s.salePrice.max)}`]
      : null,
    s.avgPerSqft ? ["Average per sq ft", `₹${s.avgPerSqft.toLocaleString("en-IN")}`] : null,
    s.rent ? ["Monthly rent", s.rent.min === s.rent.max ? formatCompactINR(s.rent.min) : `${formatCompactINR(s.rent.min)} – ${formatCompactINR(s.rent.max)}`] : null,
  ].filter(Boolean) as [string, string][];

  return (
    <div className="min-h-screen bg-background">
      <script type="application/ld+json" dangerouslySetInnerHTML={ld(breadcrumbLd)} />
      {rows.length > 0 && <script type="application/ld+json" dangerouslySetInnerHTML={ld(listLd)} />}
      <PageIntro
        watermark={locality.name}
        eyebrow={locality.name}
        title={what}
        accent={`in ${locality.name}`}
        lead={
          rows.length
            ? `Verified ${typePluralLower(type.name)} in ${locality.name}, Mangalore. Our team checks every listing and its documents before it goes live.`
            : `There are no ${typePluralLower(type.name)} listed in ${locality.name} right now.`
        }
        breadcrumb={[
          { label: "Home", href: "/" },
          { label: "Localities", href: "/localities" },
          { label: locality.name, href: `/locality/${slug}` },
          { label: what },
        ]}
        meta={`${here.total} ${here.total === 1 ? "property" : "properties"}`}
      />
      <div className="mx-auto max-w-7xl px-6 py-16 lg:px-10 lg:py-20">
        {facts.length > 0 && (
          <dl className="mb-14 grid grid-cols-2 gap-px border border-border bg-border sm:grid-cols-3 lg:grid-cols-5">
            {facts.map(([k, v]) => (
              <div key={k} className="bg-background p-5">
                <dt className="text-[11px] uppercase tracking-[0.14em] text-muted-foreground">{k}</dt>
                <dd className="mt-2 font-display text-2xl">{v}</dd>
              </div>
            ))}
          </dl>
        )}

        <div className="grid gap-x-8 gap-y-14 sm:grid-cols-2 lg:grid-cols-3">
          {rows.length ? (
            rows.map((p) => <PublicPropertyCard key={p.id} property={p} />)
          ) : (
            <div className="border-y border-border py-16 text-center sm:col-span-2 lg:col-span-3">
              <p className="text-2xl font-light">
                No {typePluralLower(type.name)} in {locality.name} just now.
              </p>
              <div className="mt-6 flex flex-wrap justify-center gap-6">
                <Link href="/post-requirement" className="link-lux">Tell us what you need</Link>
                <Link href={`/locality/${slug}`} className="link-lux">All properties in {locality.name}</Link>
              </div>
            </div>
          )}
        </div>

        {(otherTypes.length > 0 || otherAreas.length > 0) && (
          <div className="mt-20 grid gap-12 border-t border-border pt-12 md:grid-cols-2">
            {otherTypes.length > 0 && (
              <nav aria-label={`More in ${locality.name}`}>
                <h2 className="font-display text-2xl">More in {locality.name}</h2>
                <ul className="mt-5 flex flex-wrap gap-2">
                  {otherTypes.map(([tSlug, tName]) => (
                    <li key={tSlug}>
                      <Link href={`/locality/${slug}/${tSlug}`} className="inline-block border border-border px-4 py-2 text-sm hover:border-foreground">
                        {typePlural(tName)}
                      </Link>
                    </li>
                  ))}
                </ul>
              </nav>
            )}
            {otherAreas.length > 0 && (
              <nav aria-label={`${what} in other areas`}>
                <h2 className="font-display text-2xl">{what} in other areas</h2>
                <ul className="mt-5 flex flex-wrap gap-2">
                  {otherAreas.map(([lSlug, lName]) => (
                    <li key={lSlug}>
                      <Link href={`/locality/${lSlug}/${typeSlug}`} className="inline-block border border-border px-4 py-2 text-sm hover:border-foreground">
                        {lName}
                      </Link>
                    </li>
                  ))}
                </ul>
              </nav>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
