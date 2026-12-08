import type { Metadata } from "next";
import { PageIntro } from "@/components/site/page-intro";
import { MapExplorer } from "@/components/map/map-explorer";
import { apiFetch } from "@/lib/api";

export const metadata: Metadata = {
  title: "Map Search: Homes for Sale and Rent in Mangalore",
  description:
    "Browse verified flats, houses, villas, plots and commercial space on a map of Mangalore. Filter by buy or rent and property type.",
  alternates: { canonical: "/map" },
};

async function loadTypes() {
  try {
    return (await apiFetch<{ name: string; slug: string }[]>("/api/public/property-types")) ?? [];
  } catch {
    return [];
  }
}

export default async function MapPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sp = await searchParams;
  const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";
  const purpose = one(sp.purpose) === "rent" ? "rent" : one(sp.purpose) === "buy" || one(sp.purpose) === "sell" ? "buy" : "";
  const types = await loadTypes();
  return (
    <div className="bg-background">
      <PageIntro
        eyebrow="Map search"
        title="Find it"
        accent="on the map"
        lead="Every verified home with a location, plotted across Mangalore. Tap a price to preview the home."
        breadcrumb={[{ label: "Home", href: "/" }, { label: "Map" }]}
        watermark="Mangalore"
      />
      <section className="mx-auto max-w-[1600px] px-4 py-10 lg:px-8">
        <MapExplorer types={types} initialPurpose={purpose} initialType={one(sp.type)} />
      </section>
    </div>
  );
}
