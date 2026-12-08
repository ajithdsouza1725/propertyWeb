import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PageIntro } from "@/components/site/page-intro";
import { JsonLd, absoluteUrl } from "@/components/seo/json-ld";
import { getBuilder, getBuilders } from "@/lib/builders";
import { PROJECT_SAMPLES } from "@/lib/project-samples";
import { formatCompactINR } from "@/lib/format";

export function generateStaticParams() {
  return getBuilders().map((b) => ({ slug: b.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const b = getBuilder(slug);
  if (!b) return { title: "Builder not found" };
  const title = `${b.name} Projects in Mangalore`;
  const description = `${b.projects.length} projects by ${b.name} in Mangalore: ${b.counts.Ongoing} ongoing, ${b.counts.Upcoming} upcoming and ${b.counts.Completed} completed, in ${b.localities.slice(0, 5).join(", ")} and more.`;
  return { title, description, alternates: { canonical: `/builders/${b.slug}` }, openGraph: { title, description } };
}

const GROUPS = ["Ongoing", "Upcoming", "Completed"] as const;

export default async function BuilderPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const b = getBuilder(slug);
  if (!b) notFound();

  const itemList = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: `Projects by ${b.name}`,
    itemListElement: b.projects.map((p, i) => ({
      "@type": "ListItem",
      position: i + 1,
      url: absoluteUrl(`/projects/${p.slug}`),
      name: p.name,
    })),
  };

  return (
    <div className="bg-background">
      <JsonLd data={itemList} />
      <PageIntro
        watermark={b.name.split(" ")[0]}
        eyebrow="Developer"
        title={b.name}
        accent="in Mangalore"
        breadcrumb={[{ label: "Home", href: "/" }, { label: "Builders", href: "/builders" }, { label: b.name }]}
        lead={`${b.projects.length} projects across ${b.localities.length} neighbourhoods, from ${b.localities.slice(0, 3).join(", ")} to ${b.localities[b.localities.length - 1]}.`}
        meta={GROUPS.map((g) => `${b.counts[g]} ${g.toLowerCase()}`).join(" · ")}
      />

      <section className="mx-auto max-w-7xl space-y-20 px-6 py-20 lg:px-10 lg:py-28">
        {GROUPS.map((g) => {
          const list = b.projects.filter((p) => p.status === g);
          if (!list.length) return null;
          return (
            <div key={g}>
              <div className="relative flex items-baseline justify-between border-b border-border pb-6">
                <h2 className="text-[clamp(2rem,3vw,2.6rem)] font-light leading-none tracking-[-0.025em]">
                  {g} <em className="text-primary">projects</em>
                </h2>
                <span className="numeral text-sm">{String(list.length).padStart(2, "0")}</span>
                <span aria-hidden className="absolute -bottom-px left-0 h-px w-16 bg-gold" />
              </div>
              <ul className="mt-10 grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
                {list.map((p) => {
                  const s = PROJECT_SAMPLES[p.slug];
                  const img = p.images[0] ?? s?.photos[0];
                  return (
                    <li key={p.slug}>
                      <Link href={`/projects/${p.slug}`} className="group block">
                        <div className="relative aspect-[4/3] overflow-hidden bg-ink">
                          {img ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={img}
                              alt={`${p.name}, ${p.location}`}
                              loading="lazy"
                              className="h-full w-full object-cover opacity-90 transition-transform duration-700 group-hover:scale-105"
                            />
                          ) : (
                            <span className="absolute inset-0 flex items-center justify-center font-display text-3xl font-light text-ivory/40">
                              {p.name}
                            </span>
                          )}
                        </div>
                        <h3 className="mt-5 text-xl font-normal transition-colors group-hover:text-primary">{p.name}</h3>
                        <p className="mt-1 text-[10.5px] uppercase tracking-[0.24em] text-muted-foreground">
                          {p.location}, Mangalore
                        </p>
                        {s && (
                          <p className="mt-3 text-sm text-muted-foreground">
                            {s.configurations.join(" · ")} · from {formatCompactINR(s.priceFrom)}
                            <span className="ml-2 text-[10px] uppercase tracking-[0.2em] text-muted-foreground/70">(sample details)</span>
                          </p>
                        )}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          );
        })}

        <div className="grid gap-8 border border-gold/40 bg-card p-8 md:grid-cols-[1fr_auto] md:items-center md:p-12">
          <div>
            <h2 className="text-3xl font-light">Visit a {b.name} project</h2>
            <p className="mt-3 max-w-xl text-muted-foreground">
              Tell us which project interests you and we will arrange a site visit and share the approvals and RERA details.
            </p>
          </div>
          <div className="flex flex-wrap gap-4">
            <Link href="/contact" className="btn-lux">
              Arrange a site visit
            </Link>
            <Link href="/builders" className="btn-lux-outline">
              All builders
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
