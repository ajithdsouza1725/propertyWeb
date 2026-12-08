import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ROHAN_PROJECTS } from "@/lib/rohan-projects";
import { PROJECT_SAMPLES, projectBuilder, builderSlug } from "@/lib/project-samples";
import { BreadcrumbJsonLd } from "@/components/seo/json-ld";
import { getSiteSettings } from "@/lib/site-settings";
import { buildWhatsAppURL } from "@/lib/whatsapp";
import { formatCompactINR } from "@/lib/format";

export function generateStaticParams() {
  return ROHAN_PROJECTS.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const p = ROHAN_PROJECTS.find((x) => x.slug === slug);
  if (!p) return {};
  return {
    title: `${p.name}, ${p.location} | Rohan Corporation`,
    description: `${p.name} by Rohan Corporation at ${p.location}, Mangalore. ${p.status} project.`,
  };
}

export default async function ProjectPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const idx = ROHAN_PROJECTS.findIndex((x) => x.slug === slug);
  if (idx < 0) notFound();
  const p = ROHAN_PROJECTS[idx];
  const s = PROJECT_SAMPLES[slug];
  const builder = projectBuilder(slug);
  const photos = [...p.images, ...(s?.photos ?? [])];
  const settings = await getSiteSettings();
  const ask = `Hi, I'm interested in ${p.name} (${p.location}). Please share details.`;
  const related = ROHAN_PROJECTS.filter((x) => x.slug !== slug && x.status === p.status).slice(0, 3);

  const facts = s
    ? [
        { k: "Status", v: p.status },
        { k: "Homes", v: s.configurations.join(" · ") },
        { k: "Sizes", v: s.sizes },
        { k: "Starting from", v: formatCompactINR(s.priceFrom) },
        { k: "Possession", v: s.possession },
        { k: "Floors · Units", v: `${s.floors} · ${s.units}` },
      ]
    : [{ k: "Status", v: p.status }];

  return (
    <div className="bg-background">
      <BreadcrumbJsonLd
        crumbs={[
          { label: "Home", href: "/" },
          { label: "Projects", href: "/projects" },
          { label: p.name, href: `/projects/${p.slug}` },
        ]}
      />
      {/* Hero */}
      <section data-dark-top="" className="relative -mt-24 overflow-hidden bg-ink pt-24 text-ivory">
        {photos[0] && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={photos[0]} alt="" className="kenburns absolute inset-0 h-full w-full object-cover opacity-45" />
        )}
        <div className="absolute inset-0 bg-gradient-to-b from-ink/70 via-ink/30 to-ink" />
        <div className="relative mx-auto max-w-7xl px-6 pb-20 pt-28 lg:px-10 lg:pt-40">
          <Link href="/projects" className="text-[10.5px] uppercase tracking-[0.3em] text-ivory/60 hover:text-gold">
            ← All projects
          </Link>
          <p className="mt-8 text-[10.5px] font-semibold uppercase tracking-[0.4em] text-gold">
            {p.status} · {p.location}, Mangalore
          </p>
          <Link
            href={`/builders/${builderSlug(builder)}`}
            className="mt-3 inline-block text-[10.5px] uppercase tracking-[0.3em] text-ivory/60 hover:text-gold"
          >
            By {builder}
          </Link>
          <h1 className="display-headline mt-5 text-ivory" style={{ fontSize: "clamp(2.6rem, 6vw, 5.5rem)" }}>
            {p.name}
          </h1>
          <div className="mt-10 flex flex-wrap gap-4">
            {settings.whatsapp && (
              <a
                href={buildWhatsAppURL(settings.whatsapp, ask)}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-lux border-ivory bg-ivory text-ink hover:border-gold hover:bg-gold hover:text-ink"
              >
                WhatsApp us
              </a>
            )}
            <Link href="/contact" className="btn-lux-outline text-ivory">Arrange a site visit</Link>
          </div>
        </div>
      </section>

      {/* Facts */}
      <section className="mx-auto max-w-7xl px-6 py-16 lg:px-10">
        <dl className="grid grid-cols-2 gap-px border border-border bg-border md:grid-cols-3 lg:grid-cols-6">
          {facts.map((f) => (
            <div key={f.k} className="bg-background p-5">
              <dt className="text-[10px] font-semibold uppercase tracking-[0.24em] text-muted-foreground">{f.k}</dt>
              <dd className="mt-2 text-lg font-light">{f.v}</dd>
            </div>
          ))}
        </dl>
        {s && (
          <p className="mt-3 text-xs text-muted-foreground">
            Sample details for preview. Prices, sizes and dates are indicative; confirm with our team.
          </p>
        )}
      </section>

      {/* Gallery */}
      {photos.length > 1 && (
        <section className="mx-auto max-w-7xl px-6 pb-16 lg:px-10">
          <div className="grid gap-3 md:grid-cols-3">
            {photos.slice(1, 5).map((src, i) => (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                key={src}
                src={src}
                alt={`${p.name}, view ${i + 2}`}
                loading="lazy"
                className={`w-full object-cover ${i === 0 ? "aspect-[16/10] md:col-span-2 md:row-span-2 md:h-full" : "aspect-[16/10]"}`}
              />
            ))}
          </div>
        </section>
      )}

      {s && (
        <section className="mx-auto grid max-w-7xl gap-14 px-6 pb-24 lg:grid-cols-12 lg:px-10">
          <div className="lg:col-span-7">
            <p className="eyebrow">About the project</p>
            <p className="mt-5 text-lg font-light leading-relaxed">{s.about}</p>
            <ul className="mt-10 space-y-4">
              {s.highlights.map((h) => (
                <li key={h} className="flex gap-4 border-b border-border pb-4 text-[15px]">
                  <span className="mt-2 h-px w-6 shrink-0 bg-gold" />
                  {h}
                </li>
              ))}
            </ul>
          </div>
          <div className="lg:col-span-5">
            <p className="eyebrow">Amenities</p>
            <ul className="mt-5 grid grid-cols-2 gap-px border border-border bg-border text-sm">
              {s.amenities.map((a) => (
                <li key={a} className="bg-background px-4 py-3">{a}</li>
              ))}
            </ul>
            <div className="mt-10 border border-gold/40 bg-card p-6">
              <p className="text-xl font-light">Interested in {p.name}?</p>
              <p className="mt-2 text-sm text-muted-foreground">Ask for the brochure, floor plans and current offers.</p>
              <Link href="/contact" className="btn-lux mt-5 inline-block">Request details</Link>
            </div>
          </div>
        </section>
      )}

      {related.length > 0 && (
        <section className="grain bg-ink py-20 text-ivory">
          <div className="mx-auto max-w-7xl px-6 lg:px-10">
            <p className="eyebrow text-gold">More {p.status.toLowerCase()} projects</p>
            <div className="mt-10 grid gap-8 md:grid-cols-3">
              {related.map((r) => {
                const img = r.images[0] ?? PROJECT_SAMPLES[r.slug]?.photos[0];
                return (
                  <Link key={r.slug} href={`/projects/${r.slug}`} className="group block">
                    {img && (
                      <div className="overflow-hidden">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={img} alt="" loading="lazy" className="aspect-[4/3] w-full object-cover transition-transform duration-700 group-hover:scale-[1.04]" />
                      </div>
                    )}
                    <h3 className="mt-4 text-2xl font-normal">{r.name}</h3>
                    <p className="mt-1 text-[10.5px] uppercase tracking-[0.22em] text-ivory/50">{r.location}</p>
                  </Link>
                );
              })}
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
