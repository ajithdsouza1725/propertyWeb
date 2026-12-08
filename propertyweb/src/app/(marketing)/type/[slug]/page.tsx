import { notFound } from "next/navigation";
import { PublicPropertyCard, type PublicPropertySummary } from "@/components/property/public-property-card";
import Link from "next/link";
import { PageIntro } from "@/components/site/page-intro";
import { apiFetch } from "@/lib/api";
import type { PageResponse } from "@/lib/page-response";
import { fetchPublicPropertyTypes, type PublicPropertyType } from "@/lib/catalog";

async function getType(slug: string) {
  const all = await fetchPublicPropertyTypes();
  return all.find((t) => t.slug === slug) ?? null;
}

async function getTypeListings(slug: string): Promise<PublicPropertySummary[]> {
  try {
    const res = await apiFetch<PageResponse<PublicPropertySummary>>(
      `/api/public/properties?type=${encodeURIComponent(slug)}&page=0&size=24`
    );
    return res.content ?? [];
  } catch {
    return [];
  }
}

export default async function PropertyTypePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  let type: PublicPropertyType | null = null;
  try {
    type = await getType(slug);
  } catch {
    type = null;
  }
  if (!type) notFound();

  const listings = await getTypeListings(slug);

  return (
    <div className="min-h-screen bg-background">
      <PageIntro
        watermark={type.name}
        eyebrow="Property type"
        title={type.name}
        accent="in Mangalore"
        breadcrumb={[{ label: "Home", href: "/" }, { label: "Properties", href: "/listings" }, { label: type.name }]}
        meta={`${listings.length} ${listings.length === 1 ? "residence" : "residences"}`}
      />
      <div className="mx-auto max-w-7xl px-6 py-16 lg:px-10 lg:py-24">
      <div className="grid gap-x-8 gap-y-14 sm:grid-cols-2 lg:grid-cols-3">
        {listings.length ? (
          listings.map((p) => <PublicPropertyCard key={p.id} property={p} />)
        ) : (
          <div className="border-y border-border py-16 text-center sm:col-span-2 lg:col-span-3">
            <p className="text-2xl font-light">No {type.name.toLowerCase()} listed just now.</p>
            <Link href="/post-requirement" className="link-lux mt-6 inline-block">Tell us what you need</Link>
          </div>
        )}
      </div>
      </div>
    </div>
  );
}

