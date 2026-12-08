import type { Metadata } from "next";
import Link from "next/link";
import { ROHAN_PROJECTS, ROHAN_SHOWCASE } from "@/lib/rohan-projects";
import { PROJECT_SAMPLES } from "@/lib/project-samples";
import { BreadcrumbJsonLd } from "@/components/seo/json-ld";

export const metadata: Metadata = {
  title: "Rohan Corporation Projects in Mangalore",
  description:
    "Ongoing, upcoming and completed developments by Rohan Corporation across Mangalore — Rohan City, Rohan Square, Rohan Marina One and more.",
};

const GROUPS = ["Ongoing", "Upcoming", "Completed"] as const;
const pad = (n: number) => String(n).padStart(2, "0");

export default function ProjectsPage() {
  return (
    <div className="bg-background">
      <BreadcrumbJsonLd crumbs={[{ label: "Home", href: "/" }, { label: "Projects", href: "/projects" }]} />
      {/* Intro */}
      <section data-dark-top="" className="relative -mt-24 overflow-hidden bg-ink pt-24 text-ivory">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/rohan/rohan-city-street.jpg" alt="" className="kenburns absolute inset-0 h-full w-full object-cover opacity-35" />
        <div className="absolute inset-0 bg-gradient-to-b from-ink/70 via-ink/40 to-ink" />
        <div className="relative mx-auto max-w-7xl px-6 pb-20 pt-24 lg:px-10 lg:pt-32">
          <div className="flex items-center gap-4">
            <span className="h-px w-12 bg-gold" />
            <span className="text-[10.5px] font-semibold uppercase tracking-[0.4em] text-gold">Rohan Corporation</span>
          </div>
          <h1 className="display-headline mt-8 max-w-4xl text-ivory" style={{ fontSize: "clamp(2.5rem, 5.4vw, 5rem)" }}>
            The portfolio, <em className="text-gradient">built in Mangalore</em>
          </h1>
          <dl className="mt-14 grid max-w-3xl grid-cols-3 border-t border-ivory/15 pt-6">
            {GROUPS.map((s) => (
              <div key={s}>
                <dt className="text-[10px] uppercase tracking-[0.3em] text-ivory/50">{s}</dt>
                <dd className="mt-2 font-display text-4xl">{pad(ROHAN_PROJECTS.filter((p) => p.status === s).length)}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      {/* Showcase: projects with official renders */}
      {ROHAN_SHOWCASE.length > 0 && (
        <section className="mx-auto max-w-7xl space-y-24 px-6 py-24 lg:px-10 lg:py-32">
          {ROHAN_SHOWCASE.map((p, i) => (
            <article key={p.slug} id={p.slug} className="grid scroll-mt-28 items-center gap-10 lg:grid-cols-12">
              <div className={`scroll-animate reveal frame-gold relative overflow-hidden lg:col-span-7 ${i % 2 ? "lg:order-2" : ""}`}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={p.images[0]} alt={`${p.name}, ${p.location}`} className="aspect-[16/10] w-full object-cover" />
              </div>
              <div className="lg:col-span-5">
                <p className="eyebrow">{p.status}</p>
                <h2 className="mt-5 text-[clamp(2.2rem,4vw,3.4rem)] font-normal leading-none">{p.name}</h2>
                <p className="mt-3 text-[11px] uppercase tracking-[0.28em] text-muted-foreground">{p.location}, Mangalore</p>
                <div className="gold-rule-left mt-8 w-24" />
                {p.images[1] && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={p.images[1]} alt={`${p.name} — second view`} className="mt-8 aspect-[16/9] w-2/3 object-cover" />
                )}
                <div className="mt-8 flex gap-8">
                  <Link href={`/projects/${p.slug}`} className="link-lux">View project</Link>
                  <Link href="/contact" className="link-lux">Request details</Link>
                </div>
              </div>
            </article>
          ))}
        </section>
      )}

      {/* Full index, grouped by status */}
      <section className="grain bg-ink py-24 text-ivory lg:py-32">
        <div className="mx-auto max-w-7xl px-6 lg:px-10">
          <p className="eyebrow text-gold">Complete index</p>
          <h2 className="section-heading mt-4 text-ivory">
            Every <em className="text-gold">Rohan address</em>
          </h2>
          <div className="mt-16 grid gap-16 lg:grid-cols-3">
            {GROUPS.map((g) => {
              const list = ROHAN_PROJECTS.filter((p) => p.status === g);
              return (
                <div key={g}>
                  <div className="flex items-baseline justify-between border-b border-gold/50 pb-4">
                    <h3 className="text-2xl font-normal text-ivory">{g}</h3>
                    <span className="numeral text-sm">{pad(list.length)}</span>
                  </div>
                  <ul>
                    {list.map((p, i) => (
                      <li key={p.slug} id={p.images.length ? undefined : p.slug} className="scroll-mt-28 border-b border-ivory/10">
                        <Link href={`/projects/${p.slug}`} className="group flex items-center gap-4 py-4">
                          <span className="numeral w-6 text-xs">{pad(i + 1)}</span>
                          {(p.images[0] ?? PROJECT_SAMPLES[p.slug]?.photos[0]) && (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img src={p.images[0] ?? PROJECT_SAMPLES[p.slug]?.photos[0]} alt="" loading="lazy" className="h-12 w-16 shrink-0 object-cover opacity-80 transition-opacity group-hover:opacity-100" />
                          )}
                          <span className="flex-1">
                            <span className="block text-lg leading-tight text-ivory transition-colors group-hover:text-gold">{p.name}</span>
                            <span className="mt-1 block text-[10.5px] uppercase tracking-[0.22em] text-ivory/45">{p.location}</span>
                          </span>
                          <span className="text-ivory/30 transition-colors group-hover:text-gold" aria-hidden>→</span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              );
            })}
          </div>
          <div className="mt-16 flex flex-wrap gap-4">
            <Link href="/contact" className="btn-lux border-ivory bg-ivory text-ink hover:border-gold hover:bg-gold hover:text-ink">
              Arrange a site visit
            </Link>
            <Link href="/listings" className="btn-lux-outline text-ivory">Resale &amp; rental listings</Link>
          </div>
        </div>
      </section>
    </div>
  );
}
