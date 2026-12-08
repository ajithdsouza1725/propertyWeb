import type { Metadata } from "next";
import Link from "next/link";
import { PageIntro } from "@/components/site/page-intro";
import { GUIDES, readingMinutes } from "@/lib/guides";

export const metadata: Metadata = {
  title: "Property Guides for Mangalore & Karnataka",
  description:
    "Plain-English guides for buyers, tenants, owners and NRIs: documents to check, registration, stamp duty, home loans and renting in Mangalore.",
  alternates: { canonical: "/guides" },
};

const pad = (n: number) => String(n).padStart(2, "0");

export default function GuidesPage() {
  return (
    <div className="bg-background">
      <PageIntro
        watermark="Guides"
        eyebrow="Guides"
        title="Know before"
        accent="you sign"
        breadcrumb={[{ label: "Home", href: "/" }, { label: "Guides" }]}
        lead="Plain-English guides to buying, renting and owning property in Mangalore and Karnataka: the documents, the costs and the steps, without the jargon."
        meta={`${GUIDES.length} guides`}
      />

      <section className="mx-auto max-w-7xl px-6 py-20 lg:px-10 lg:py-28">
        <ul className="grid gap-px border border-border bg-border md:grid-cols-2 lg:grid-cols-3">
          {GUIDES.map((g, i) => (
            <li key={g.slug} className="bg-background">
              <Link href={`/guides/${g.slug}`} className="group flex h-full flex-col p-8 transition-colors duration-500 hover:bg-ink hover:text-ivory">
                <div className="flex items-center justify-between">
                  <span className="numeral text-sm">{pad(i + 1)}</span>
                  <span className="text-[9.5px] font-semibold uppercase tracking-[0.28em] text-primary group-hover:text-gold">{g.category}</span>
                </div>
                <h2 className="mt-6 text-[1.55rem] font-light leading-snug">{g.title}</h2>
                <p className="mt-4 flex-1 text-sm leading-7 text-muted-foreground group-hover:text-ivory/60">{g.description}</p>
                <p className="mt-8 text-[10px] font-semibold uppercase tracking-[0.26em] text-muted-foreground group-hover:text-ivory/50">
                  {readingMinutes(g)} min read · {g.audience}
                </p>
              </Link>
            </li>
          ))}
        </ul>

        <p className="mt-10 max-w-3xl text-sm leading-7 text-muted-foreground">
          These guides are general information, not legal, tax or financial advice. Rules and rates change: check the official
          source linked in each guide, and have a lawyer review documents for the property you are buying or renting.
        </p>

        <div className="mt-16 grid gap-8 border border-gold/40 bg-card p-8 md:grid-cols-[1fr_auto] md:items-center md:p-12">
          <div>
            <h2 className="text-3xl font-light">Ready to look?</h2>
            <p className="mt-3 max-w-xl text-muted-foreground">
              Browse verified homes, or tell us what you need and we will send a shortlist.
            </p>
          </div>
          <div className="flex flex-wrap gap-4">
            <Link href="/listings" className="btn-lux">Browse homes</Link>
            <Link href="/post-requirement" className="btn-lux-outline">Post a requirement</Link>
          </div>
        </div>
      </section>
    </div>
  );
}
