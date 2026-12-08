import type { Metadata } from "next";
import Link from "next/link";
import { PageIntro } from "@/components/site/page-intro";
import { fetchPublicLocalities } from "@/lib/catalog";

export const metadata: Metadata = {
  title: "Mangalore Localities",
  description: "Explore Mangalore neighbourhoods like Kadri, Bejai, Kottara, Attavar and Surathkal, and see properties in each.",
  alternates: { canonical: "/localities" },
};


async function getLocalities() {
  try {
    return await fetchPublicLocalities();
  } catch {
    return [];
  }
}

export default async function LocalitiesPage() {
  const raw = await getLocalities();
  const localities = [...raw].sort((a, b) => {
    if (a.isFeatured !== b.isFeatured) return a.isFeatured ? -1 : 1;
    return a.name.localeCompare(b.name);
  });
  return (
    <div className="bg-background">
      <PageIntro
        watermark={"Mangalore"}
        eyebrow="Neighbourhoods"
        title="Know the"
        accent="address"
        breadcrumb={[{ label: "Home", href: "/" }, { label: "Neighbourhoods" }]}
        lead="From the old-town lanes of Kodialbail to the sea air of Surathkal. Choose a neighbourhood to see what is available there now."
        meta={`${localities.length} neighbourhoods`}
      />
      <div className="mx-auto max-w-7xl px-6 py-16 lg:px-10 lg:py-24">
        <div className="grid border-l border-t border-border sm:grid-cols-2 lg:grid-cols-4">
          {localities.map((l, i) => (
            <Link
              key={l.id}
              href={`/locality/${l.slug}`}
              className="group relative flex min-h-40 flex-col justify-between border-b border-r border-border p-6 transition-colors duration-500 hover:bg-ink hover:text-ivory"
            >
              <span className="flex items-center justify-between">
                <span className="numeral text-sm">{String(i + 1).padStart(2, "0")}</span>
                {l.isFeatured && (
                  <span className="text-[9.5px] font-semibold uppercase tracking-[0.26em] text-primary group-hover:text-gold">Popular</span>
                )}
              </span>
              <span>
                <span className="block font-display text-[1.8rem] leading-none">{l.name}</span>
                <span className="mt-2 block text-[10px] uppercase tracking-[0.26em] text-muted-foreground group-hover:text-ivory/50">
                  {l.city || "Mangalore"}
                </span>
              </span>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
