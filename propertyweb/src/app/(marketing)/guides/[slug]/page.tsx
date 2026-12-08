import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PageIntro } from "@/components/site/page-intro";
import { JsonLd, absoluteUrl } from "@/components/seo/json-ld";
import { GUIDES, getGuide, guideWordCount, readingMinutes, relatedGuides, type GuideSection } from "@/lib/guides";

export const dynamicParams = false;

export function generateStaticParams() {
  return GUIDES.map((g) => ({ slug: g.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const g = getGuide(slug);
  if (!g) return { title: "Guide not found" };
  return {
    title: g.title,
    description: g.description,
    alternates: { canonical: `/guides/${g.slug}` },
    openGraph: { type: "article", title: g.title, description: g.description, modifiedTime: g.updated },
  };
}

function formatDate(iso: string): string {
  return new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
}

/** "Term: explanation" → bold term. */
function ListText({ text }: { text: string }) {
  const m = /^([^:]{2,60}):\s(.+)$/.exec(text);
  if (!m) return <>{text}</>;
  return (
    <>
      <strong className="font-semibold text-foreground">{m[1]}:</strong> {m[2]}
    </>
  );
}

const anchor = (heading: string) =>
  heading.replace(/^\d+\.\s*/, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

function Section({ s }: { s: GuideSection }) {
  return (
    <section id={anchor(s.heading)} className="scroll-mt-28">
      <h2 className="text-[clamp(1.6rem,2.4vw,2rem)] font-light leading-tight tracking-[-0.02em]">{s.heading}</h2>
      <span aria-hidden className="mt-4 block h-px w-12 bg-gold" />
      <div className="mt-6 space-y-5 text-[15.5px] leading-8 text-muted-foreground">
        {s.paragraphs?.map((p) => <p key={p}>{p}</p>)}
        {s.list && (
          <ul className="space-y-3">
            {s.list.map((li) => (
              <li key={li} className="flex gap-4">
                <span aria-hidden className="mt-4 h-px w-5 shrink-0 bg-gold" />
                <span>
                  <ListText text={li} />
                </span>
              </li>
            ))}
          </ul>
        )}
        {s.steps && (
          <ol className="space-y-4">
            {s.steps.map((st, i) => (
              <li key={st} className="grid grid-cols-[2.5rem_1fr] items-baseline gap-2">
                <span className="numeral text-lg">{String(i + 1).padStart(2, "0")}</span>
                <span>
                  <ListText text={st} />
                </span>
              </li>
            ))}
          </ol>
        )}
      </div>
    </section>
  );
}

export default async function GuidePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const g = getGuide(slug);
  if (!g) notFound();
  const minutes = readingMinutes(g);
  const related = relatedGuides(g);
  const url = absoluteUrl(`/guides/${g.slug}`);

  const article = {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: g.title,
    description: g.description,
    datePublished: g.updated,
    dateModified: g.updated,
    inLanguage: "en-IN",
    wordCount: guideWordCount(g),
    timeRequired: `PT${minutes}M`,
    articleSection: g.category,
    mainEntityOfPage: { "@type": "WebPage", "@id": url },
    url,
    image: absoluteUrl("/opengraph-image"),
    author: { "@type": "Organization", name: "RohanReality", url: absoluteUrl("/") },
    publisher: {
      "@type": "Organization",
      "@id": `${absoluteUrl("/").replace(/\/$/, "")}/#organization`,
      name: "RohanReality",
      logo: { "@type": "ImageObject", url: absoluteUrl("/icon.png") },
    },
  };

  return (
    <div className="bg-background">
      <JsonLd data={article} />
      <PageIntro
        watermark={g.category}
        eyebrow={`Guide · ${g.category}`}
        title={g.title}
        breadcrumb={[{ label: "Home", href: "/" }, { label: "Guides", href: "/guides" }, { label: g.title }]}
        lead={g.description}
        meta={
          <>
            {minutes} min read <span className="mx-2 text-gold">·</span> Updated{" "}
            <time dateTime={g.updated}>{formatDate(g.updated)}</time>
          </>
        }
      />

      <div className="mx-auto grid max-w-7xl gap-16 px-6 py-16 lg:grid-cols-12 lg:px-10 lg:py-24">
        <article className="lg:col-span-8">
          <p className="font-display text-[1.35rem] font-light leading-[1.6] text-foreground">{g.intro}</p>
          {g.caution && (
            <div role="note" className="mt-10 border-l-2 border-gold bg-card px-6 py-5 text-sm leading-7 text-muted-foreground">
              <p className="mb-1 text-[10px] font-semibold uppercase tracking-[0.28em] text-primary">Please note</p>
              {g.caution}
            </div>
          )}
          <div className="mt-14 space-y-14">
            {g.sections.map((s) => (
              <Section key={s.heading} s={s} />
            ))}
          </div>

          {g.sources && g.sources.length > 0 && (
            <div className="mt-16 border-t border-border pt-8">
              <p className="eyebrow">Official sources</p>
              <ul className="mt-5 space-y-3 text-sm">
                {g.sources.map((s) => (
                  <li key={s.url}>
                    <a href={s.url} target="_blank" rel="noopener noreferrer" className="link-lux">
                      {s.label}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className="mt-16 grid gap-6 border border-gold/40 bg-card p-8 md:grid-cols-[1fr_auto] md:items-center">
            <div>
              <h2 className="text-2xl font-light">Questions about a specific property?</h2>
              <p className="mt-2 text-sm text-muted-foreground">Our team can walk you through the paperwork and arrange a visit.</p>
            </div>
            <div className="flex flex-wrap gap-4">
              <Link href={g.cta.href} className="btn-lux">{g.cta.label}</Link>
              <Link href="/contact" className="btn-lux-outline">Contact us</Link>
            </div>
          </div>
        </article>

        <aside className="lg:col-span-4">
          <div className="space-y-12 lg:sticky lg:top-28">
            <nav aria-label="In this guide">
              <p className="eyebrow">In this guide</p>
              <ol className="mt-5 divide-y divide-border border-y border-border text-sm">
                {g.sections.map((s) => (
                  <li key={s.heading}>
                    <a href={`#${anchor(s.heading)}`} className="block py-3 text-muted-foreground transition-colors hover:text-primary">
                      {s.heading.replace(/^\d+\.\s*/, "")}
                    </a>
                  </li>
                ))}
              </ol>
            </nav>
            {related.length > 0 && (
              <div>
                <p className="eyebrow">Related guides</p>
                <ul className="mt-5 space-y-5">
                  {related.map((r) => (
                    <li key={r.slug}>
                      <Link href={`/guides/${r.slug}`} className="group block">
                        <span className="text-[9.5px] font-semibold uppercase tracking-[0.28em] text-primary">{r.category}</span>
                        <span className="mt-1 block text-lg leading-snug transition-colors group-hover:text-primary">{r.title}</span>
                        <span className="mt-1 block text-xs text-muted-foreground">{readingMinutes(r)} min read</span>
                      </Link>
                    </li>
                  ))}
                </ul>
                <Link href="/guides" className="link-lux mt-8 inline-block">All guides</Link>
              </div>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
