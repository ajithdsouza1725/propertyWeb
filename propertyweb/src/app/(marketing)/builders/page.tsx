import type { Metadata } from "next";
import Link from "next/link";
import { PageIntro } from "@/components/site/page-intro";
import { getBuilders } from "@/lib/builders";

export const metadata: Metadata = {
  title: "Builders & Developers in Mangalore",
  description:
    "Developers whose projects are on RohanReality: ongoing, upcoming and completed residential and commercial projects across Mangalore.",
  alternates: { canonical: "/builders" },
};

const pad = (n: number) => String(n).padStart(2, "0");

export default function BuildersPage() {
  const builders = getBuilders();
  return (
    <div className="bg-background">
      <PageIntro
        watermark="Builders"
        eyebrow="Developers"
        title="Who is"
        accent="building Mangalore"
        breadcrumb={[{ label: "Home", href: "/" }, { label: "Builders" }]}
        lead="The developers behind the projects on RohanReality, with every ongoing, upcoming and completed project in one place."
        meta={`${builders.length} ${builders.length === 1 ? "developer" : "developers"}`}
      />

      <section className="mx-auto max-w-7xl px-6 py-20 lg:px-10 lg:py-28">
        <ul className="grid gap-px border border-border bg-border md:grid-cols-2">
          {builders.map((b, i) => (
            <li key={b.slug} className="bg-background">
              <Link href={`/builders/${b.slug}`} className="group grid h-full gap-6 p-8 sm:grid-cols-[1fr_auto] lg:p-10">
                <div>
                  <span className="numeral text-sm">{pad(i + 1)}</span>
                  <h2 className="mt-4 text-[clamp(1.8rem,3vw,2.4rem)] font-light leading-none transition-colors group-hover:text-primary">
                    {b.name}
                  </h2>
                  <p className="mt-4 text-[10.5px] uppercase tracking-[0.26em] text-muted-foreground">
                    {b.projects.length} projects · {b.localities.slice(0, 4).join(", ")}
                    {b.localities.length > 4 ? " and more" : ""}
                  </p>
                  <dl className="mt-8 grid max-w-sm grid-cols-3 border-t border-border pt-5">
                    {(["Ongoing", "Upcoming", "Completed"] as const).map((s) => (
                      <div key={s}>
                        <dt className="text-[9.5px] uppercase tracking-[0.28em] text-muted-foreground">{s}</dt>
                        <dd className="mt-1 font-display text-2xl">{pad(b.counts[s])}</dd>
                      </div>
                    ))}
                  </dl>
                  <span className="link-lux mt-8 inline-block">View projects</span>
                </div>
                {b.cover && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={b.cover}
                    alt=""
                    loading="lazy"
                    className="hidden aspect-[3/4] w-40 object-cover opacity-90 transition-opacity group-hover:opacity-100 sm:block"
                  />
                )}
              </Link>
            </li>
          ))}
        </ul>

        <div className="mt-16 grid gap-8 border border-gold/40 bg-card p-8 md:grid-cols-[1fr_auto] md:items-center md:p-12">
          <div>
            <h2 className="text-3xl font-light">Looking at a new project?</h2>
            <p className="mt-3 max-w-xl text-muted-foreground">
              Check the project&apos;s Karnataka RERA registration and approvals before you book. Our guide lists what to ask for.
            </p>
          </div>
          <div className="flex flex-wrap gap-4">
            <Link href="/guides/documents-to-check-before-buying-property" className="btn-lux">
              Documents to check
            </Link>
            <Link href="/contact" className="btn-lux-outline">
              Arrange a site visit
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
