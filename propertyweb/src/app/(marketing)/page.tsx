import Link from "next/link";
import { PublicPropertyCard, type PublicPropertySummary } from "@/components/property/public-property-card";
import { RecentlyViewedStrip } from "@/components/property/recently-viewed-strip";
import { HeroSearch } from "@/components/search/hero-search";
import { DragScrollRow } from "@/components/site/drag-scroll-row";
import { HeroSlides } from "@/components/site/hero-slides";
import { apiFetch } from "@/lib/api";
import type { PageResponse } from "@/lib/page-response";
import { SAMPLE_FALLBACK_ENABLED, SAMPLE_LISTINGS, SAMPLE_LOCALITIES, SAMPLE_TESTIMONIALS } from "@/lib/sample-data";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import { ROHAN_PROJECTS, ROHAN_SHOWCASE } from "@/lib/rohan-projects";

/* ── Data fetching ─────────────────────────────────── */

const FALLBACK_HERO_TITLE = "Property in Mangalore,\nchecked before it is listed";
const FALLBACK_HERO_SUBTITLE =
  "Homes, plots and commercial spaces across Mangalore. Our team checks every listing and its documents before it goes live.";

type HomeCms = { heroTitle: string; heroSubtitle: string; bannerUrl: string; featuredPropertyIds: string; featuredLocalities: string; testimonialsNote: string };

async function getHomepageCms(): Promise<HomeCms> {
  const fallback: HomeCms = { heroTitle: FALLBACK_HERO_TITLE, heroSubtitle: FALLBACK_HERO_SUBTITLE, bannerUrl: "", featuredPropertyIds: "", featuredLocalities: "", testimonialsNote: "" };
  try {
    const m = await apiFetch<Record<string, unknown>>("/api/public/cms/homepage");
    const s = (v: unknown) => (typeof v === "string" ? v : "");
    return { heroTitle: s(m.heroTitle).trim() || fallback.heroTitle, heroSubtitle: s(m.heroSubtitle).trim() || fallback.heroSubtitle, bannerUrl: s(m.bannerUrl).trim(), featuredPropertyIds: s(m.featuredPropertyIds).trim(), featuredLocalities: s(m.featuredLocalities).trim(), testimonialsNote: s(m.testimonialsNote).trim() };
  } catch { return fallback; }
}

async function getFeaturedListings(idsCsv: string): Promise<PublicPropertySummary[]> {
  const parts = idsCsv.split(/[,;\s]+/).map((x) => x.trim()).filter(Boolean);
  if (!parts.length) return [];
  try { return (await apiFetch<PublicPropertySummary[]>(`/api/public/properties/featured?ids=${encodeURIComponent(parts.join(","))}`)) ?? []; } catch { return []; }
}

async function getHomeListings(): Promise<PublicPropertySummary[]> {
  try { const res = await apiFetch<PageResponse<PublicPropertySummary>>("/api/public/properties?page=0&size=12"); return res.content ?? []; } catch { return []; }
}

type PublicTestimonial = { id?: number; name?: string | null; designation?: string | null; comment?: string | null; imageUrl?: string | null };

async function getPublicTestimonials(): Promise<PublicTestimonial[]> {
  try { return (await apiFetch<PublicTestimonial[]>("/api/public/testimonials")) ?? []; } catch { return []; }
}

async function getLocalities(): Promise<{ id: number; name: string; slug: string; isFeatured: boolean }[]> {
  try { return (await apiFetch<{ id: number; name: string; slug: string; isFeatured: boolean }[]>("/api/public/localities")) ?? []; } catch { return []; }
}

/* ── Static data ───────────────────────────────────── */

async function getPropertyTypes(): Promise<{ name: string; slug: string }[]> {
  try { return (await apiFetch<{ name: string; slug: string }[]>("/api/public/property-types")) ?? []; } catch { return []; }
}

async function getLiveListingCount(): Promise<number | null> {
  try {
    const res = await apiFetch<PageResponse<PublicPropertySummary>>("/api/public/properties?page=0&size=1");
    return typeof res.totalElements === "number" ? res.totalElements : null;
  } catch { return null; }
}

type PublicStats = {
  liveListings?: number;
  verifiedListings?: number;
  enquiriesHandled?: number;
  siteVisitsArranged?: number;
  localitiesCovered?: number;
};

async function getPublicStats(): Promise<PublicStats | null> {
  try { return await apiFetch<PublicStats>("/api/public/stats"); } catch { return null; }
}

const STAT_LABELS: { key: keyof PublicStats; label: string }[] = [
  { key: "liveListings", label: "Live listings" },
  { key: "verifiedListings", label: "Verified by our team" },
  { key: "enquiriesHandled", label: "Enquiries handled" },
  { key: "siteVisitsArranged", label: "Site visits arranged" },
  { key: "localitiesCovered", label: "Neighbourhoods covered" },
];

const TYPE_NOTES: Record<string, string> = {
  residential: "Apartments, villas and independent homes",
  commercial: "Offices, showrooms and retail frontage",
  land: "Residential and investment plots",
  "agricultural-land": "Farmland and plantation estates",
};

const SERVICES = [
  { n: "I", title: "Find a property", desc: "Tell us the home you are looking for. We match it against new listings before they go public.", href: "/post-requirement", cta: "Share your requirement" },
  { n: "II", title: "Free valuation", desc: "An estimate drawn from verified listings in your neighbourhood, followed by a call from our team.", href: "/property-valuation", cta: "Value your home" },
  { n: "III", title: "Sell or rent out", desc: "List with us at no cost. We review, photograph and present your property to serious buyers.", href: "/list-your-property", cta: "List a property" },
  { n: "IV", title: "Home loans", desc: "Indicative EMI and eligibility, and an introduction to lending partners when you are ready.", href: "/home-loan", cta: "Plan finance" },
];

const pad = (n: number) => String(n).padStart(2, "0");

/* ── Page ──────────────────────────────────────────── */

const MARQUEE_PLACES = ["Kadri", "Bejai", "Balmatta", "Attavar", "Kankanady", "Shivbagh", "Surathkal", "Padil", "Yeyyadi", "Kotekar"];

export default async function HomePage() {
  const cms = await getHomepageCms();
  const [featured, fallbackList, apiTestimonials, apiLocalities, propertyTypes, liveCount, stats] = await Promise.all([
    getFeaturedListings(cms.featuredPropertyIds), getHomeListings(), getPublicTestimonials(), getLocalities(),
    getPropertyTypes(), getLiveListingCount(), getPublicStats(),
  ]);
  // Real counts from the database. A number is shown only once it is big enough to reassure
  // a visitor ("1 verified" reads as a weakness, not a strength).
  const statItems = STAT_LABELS.flatMap(({ key, label }) => {
    const n = stats?.[key];
    return typeof n === "number" && Number.isFinite(n) && n >= 5 ? [{ key, label, value: n.toLocaleString("en-IN") }] : [];
  });
  const listings = featured.length ? featured : (fallbackList.length ? fallbackList : (SAMPLE_FALLBACK_ENABLED ? SAMPLE_LISTINGS : []));
  const localities = apiLocalities.length ? apiLocalities : SAMPLE_LOCALITIES;
  const testimonials = apiTestimonials.length ? apiTestimonials : (SAMPLE_FALLBACK_ENABLED ? SAMPLE_TESTIMONIALS : []);
  const [headLine1, headLine2] = splitHeadline(cms.heroTitle);
  const featuredAreas = [...localities.filter((l) => l.isFeatured), ...localities.filter((l) => !l.isFeatured)].slice(0, 12);

  return (
    <div className="min-h-screen bg-background">
      {/* ━━━ HERO ━━━ */}
      <section data-dark-top="" className="relative -mt-24 min-h-[max(680px,min(100svh,980px))] overflow-hidden bg-ink text-ivory">
        <HeroSlides
          slides={[
            { src: "/rohan/hero-tower.jpg" },
            { src: "/rohan/rohan-city-night.jpg", caption: "Rohan City", place: "Bejai · Ongoing" },
            { src: "/rohan/marina-one-night.jpg", caption: "Rohan Marina One", place: "Surathkal · Upcoming" },
          ]}
        />
        <div className="absolute inset-0 bg-[linear-gradient(90deg,rgba(18,17,15,0.92)_0%,rgba(18,17,15,0.55)_45%,rgba(18,17,15,0.1)_100%)]" />
        <div className="absolute inset-0 bg-gradient-to-b from-ink/60 via-transparent to-ink" />

        <div className="relative z-10 mx-auto flex min-h-[max(680px,min(100svh,980px))] max-w-7xl flex-col justify-end px-6 pb-14 pt-40 lg:px-10">
          <div className="max-w-4xl">
            <div className="animate-fade-up flex items-center gap-4" style={{ animationFillMode: "both" }}>
              <span className="h-px w-12 bg-gold" />
              <span className="text-[10.5px] font-semibold uppercase tracking-[0.4em] text-gold">Mangalore · Karnataka</span>
            </div>
            <h1
              className="animate-fade-up display-headline mt-8 text-ivory"
              style={{ fontSize: "clamp(2.5rem, 5.4vw, 5.2rem)", animationDelay: "0.1s", animationFillMode: "both" }}
            >
              {headLine1}
              {headLine2 && (<><br /><em className="font-light italic text-gradient">{headLine2}</em></>)}
            </h1>
            <p
              className="animate-fade-up mt-8 max-w-xl text-[15px] leading-[1.9] text-ivory/65"
              style={{ animationDelay: "0.2s", animationFillMode: "both" }}
            >
              {cms.heroSubtitle}
            </p>
          </div>

          <div className="animate-fade-up mt-12 max-w-3xl" style={{ animationDelay: "0.3s", animationFillMode: "both" }}>
            <HeroSearch />
          </div>

          <div className="mt-14 grid grid-cols-2 border-t border-ivory/15 pt-6 text-[10px] uppercase tracking-[0.3em] text-ivory/50 sm:grid-cols-4">
            {liveCount ? <span><span className="font-display text-2xl normal-case tracking-normal text-ivory">{liveCount}</span>&nbsp; live listings</span> : <span>Verified listings</span>}
            {apiLocalities.length ? <span><span className="font-display text-2xl normal-case tracking-normal text-ivory">{apiLocalities.length}</span>&nbsp; neighbourhoods</span> : <span>Coastal Karnataka</span>}
            <span className="hidden sm:block">Every listing reviewed</span>
            <span className="hidden text-right sm:block">Scroll ↓</span>
          </div>
        </div>
      </section>

      {/* ━━━ ADDRESS TICKER ━━━ */}
      <div aria-hidden className="marquee overflow-hidden border-y border-gold/25 bg-ink py-6">
        <div className="marquee-track">
          {[0, 1].map((k) => (
            <div key={k} className="flex shrink-0 items-center">
              {MARQUEE_PLACES.map((n) => (
                <span key={`${k}-${n}`} className="flex items-center">
                  <span className="text-outline px-8 text-[clamp(1.6rem,3vw,2.6rem)] font-light uppercase tracking-[0.12em]">{n}</span>
                  <span className="h-1.5 w-1.5 rotate-45 bg-gold" />
                </span>
              ))}
            </div>
          ))}
        </div>
      </div>

      {/* ━━━ MANIFESTO ━━━ */}
      <section className="scroll-animate py-24 md:py-36">
        <div className="mx-auto grid max-w-7xl gap-12 px-6 md:grid-cols-12 lg:px-10">
          <div className="md:col-span-4">
            <p className="eyebrow">Why RohanReality</p>
            <div className="gold-rule-left mt-6 w-24" />
          </div>
          <div className="md:col-span-8">
            <p className="font-display text-[clamp(1.75rem,3.4vw,3rem)] font-light leading-[1.25] text-foreground">
              Every property on RohanReality is checked by our team before it goes live, and every enquiry is
              answered by someone who knows the area.
            </p>
            <div className="mt-10 flex flex-wrap gap-8">
              <Link href="/about" className="link-lux">About us</Link>
              <Link href="/listings" className="link-lux">View all properties</Link>
            </div>
          </div>
        </div>
      </section>

      {/* ━━━ TRACK RECORD (live counts) ━━━ */}
      {statItems.length > 0 && (
        <section aria-labelledby="track-record" className="scroll-animate border-t border-border">
          <div className="mx-auto max-w-7xl px-6 lg:px-10">
            <div className="flex items-center gap-4 pt-10">
              <span aria-hidden className="h-px w-10 bg-gold" />
              <h2 id="track-record" className="eyebrow">RohanReality in numbers</h2>
            </div>
            <dl className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5">
              {statItems.map(({ key, label, value }, i) => (
                // Number above its label visually; dt stays first for valid <dl> markup.
                <div key={key} className={`flex flex-col-reverse py-8 pr-4 ${i > 0 ? "md:border-l md:border-border md:pl-8" : ""}`}>
                  <dt className="mt-3 text-[10px] font-semibold uppercase tracking-[0.28em] text-muted-foreground">{label}</dt>
                  <dd className="font-display text-[clamp(2rem,3.2vw,2.9rem)] leading-none">{value}</dd>
                </div>
              ))}
            </dl>
          </div>
        </section>
      )}

      {/* ━━━ ROHAN CORPORATION ━━━ */}
      <section className="grain scroll-animate bg-ink py-24 text-ivory md:py-32">
        <div className="mx-auto max-w-7xl px-6 lg:px-10">
          <div className="mb-14 flex flex-wrap items-end justify-between gap-6">
            <div>
              <p className="eyebrow text-gold">Rohan Corporation</p>
              <h2 className="section-heading mt-4 text-ivory">New developments</h2>
            </div>
            <Link href="/projects" className="link-lux text-ivory">All {ROHAN_PROJECTS.length} projects</Link>
          </div>
          <div className="grid gap-8 lg:grid-cols-2">
            {ROHAN_SHOWCASE.slice(0, 2).map((p, i) => (
              <Link key={p.slug} href={`/projects/${p.slug}`} className={`group block ${i ? "lg:mt-24" : ""}`}>
                <div className="scroll-animate reveal frame-gold relative overflow-hidden">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={p.images[0]} alt={`${p.name}, ${p.location}`} loading="lazy" className="aspect-[4/3] w-full object-cover transition-transform duration-[1600ms] ease-out group-hover:scale-[1.04]" />
                  <div className="absolute inset-0 bg-gradient-to-t from-ink/90 via-ink/30 to-transparent" />
                  <div className="absolute inset-x-0 bottom-0 p-8">
                    <p className="text-[10px] font-semibold uppercase tracking-[0.3em] text-gold">{p.status} · {p.location}, Mangalore</p>
                    <h3 className="mt-3 text-[clamp(2rem,3.4vw,3rem)] font-normal leading-none text-ivory">{p.name}</h3>
                  </div>
                </div>
              </Link>
            ))}
          </div>
          <div className="mt-12 flex flex-wrap gap-x-8 gap-y-3 border-t border-ivory/15 pt-8 text-[11px] uppercase tracking-[0.25em] text-ivory/50">
            {ROHAN_PROJECTS.filter((p) => !p.images.length && p.status === "Ongoing").map((p) => (
              <Link key={p.slug} href={`/projects/${p.slug}`} className="transition-colors hover:text-gold">{p.name}</Link>
            ))}
          </div>
        </div>
      </section>

      {/* ━━━ COLLECTION ━━━ */}
      <section className="scroll-animate border-t border-border py-24 md:py-32">
        <div className="mx-auto max-w-7xl px-6 lg:px-10">
          <div className="mb-14 flex flex-wrap items-end justify-between gap-6">
            <div>
              <p className="eyebrow">Featured</p>
              <h2 className="section-heading mt-4">Featured properties</h2>
            </div>
            <Link href="/listings" className="link-lux">View all listings</Link>
          </div>

          {listings.length ? (
            <>
              <div className="hidden gap-x-8 gap-y-16 sm:grid sm:grid-cols-2 lg:grid-cols-3">
                {listings.slice(0, 6).map((p) => <PublicPropertyCard key={p.id} property={p} />)}
              </div>
              <div className="sm:hidden">
                <DragScrollRow>
                  {listings.slice(0, 6).map((p) => (
                    <div key={p.id} className="w-[82vw] max-w-[320px] shrink-0 snap-start">
                      <PublicPropertyCard property={p} />
                    </div>
                  ))}
                </DragScrollRow>
              </div>
            </>
          ) : (
            <div className="border border-dashed border-border px-6 py-20 text-center">
              <p className="font-display text-2xl">New listings are on the way.</p>
              <p className="mt-2 text-sm text-muted-foreground">New verified listings are added every week.</p>
            </div>
          )}
        </div>
      </section>

      {/* ━━━ INDEX BY TYPE ━━━ */}
      {propertyTypes.length > 0 && (
        <section className="scroll-animate bg-ink py-24 text-ivory md:py-32">
          <div className="mx-auto grid max-w-7xl gap-12 px-6 md:grid-cols-12 lg:px-10">
            <div className="md:col-span-4">
              <p className="eyebrow text-gold">Property types</p>
              <h2 className="section-heading mt-4 text-ivory">Browse by category</h2>
              <p className="mt-6 max-w-xs text-sm leading-7 text-ivory/55">
                Apartments, villas, shops, offices, plots and farmland.
              </p>
            </div>
            <ul className="md:col-span-8">
              {propertyTypes.map((t, i) => (
                <li key={t.slug} className="border-t border-ivory/15 last:border-b">
                  <Link href={`/listings?type=${t.slug}`} className="group flex items-center gap-6 py-7 md:gap-10">
                    <span className="numeral w-8 text-lg">{pad(i + 1)}</span>
                    <span className="flex-1">
                      <span className="block font-display text-[clamp(1.8rem,3.6vw,3rem)] font-light leading-none transition-colors group-hover:text-gold">
                        {t.name}
                      </span>
                      {TYPE_NOTES[t.slug] && (
                        <span className="mt-2 block text-[11px] uppercase tracking-[0.25em] text-ivory/40">{TYPE_NOTES[t.slug]}</span>
                      )}
                    </span>
                    <ArrowUpRight className="size-6 text-ivory/30 transition-all duration-500 group-hover:-translate-y-1 group-hover:translate-x-1 group-hover:text-gold" strokeWidth={1} />
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}

      {/* ━━━ NEIGHBOURHOODS ━━━ */}
      {featuredAreas.length > 0 && (
        <section className="scroll-animate py-24 md:py-32">
          <div className="mx-auto max-w-7xl px-6 lg:px-10">
            <div className="mb-14 flex flex-wrap items-end justify-between gap-6">
              <div>
                <p className="eyebrow">Neighbourhoods</p>
                <h2 className="section-heading mt-4">Popular areas</h2>
              </div>
              <Link href="/localities" className="link-lux">All neighbourhoods</Link>
            </div>
            <div className="grid border-l border-t border-border sm:grid-cols-2 lg:grid-cols-4">
              {featuredAreas.map((loc, i) => (
                <Link
                  key={loc.slug}
                  href={`/locality/${loc.slug}`}
                  className="group relative flex min-h-36 flex-col justify-between border-b border-r border-border p-6 transition-colors duration-500 hover:bg-ink hover:text-ivory"
                >
                  <span className="numeral text-sm">{pad(i + 1)}</span>
                  <span className="flex items-end justify-between gap-3">
                    <span className="font-display text-[1.7rem] leading-none">{loc.name}</span>
                    <ArrowRight className="size-4 -translate-x-2 text-gold opacity-0 transition-all duration-500 group-hover:translate-x-0 group-hover:opacity-100" strokeWidth={1.25} />
                  </span>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* ━━━ PARALLAX BAND ━━━ */}
      <section className="parallax relative flex min-h-[78vh] items-end overflow-hidden text-ivory" style={{ backgroundImage: "url(/rohan/marina-one-beach.jpg)" }}>
        <div className="absolute inset-0 bg-gradient-to-t from-ink via-ink/35 to-ink/10" />
        <div className="relative mx-auto w-full max-w-7xl px-6 pb-16 lg:px-10 lg:pb-24">
          <div className="scroll-animate max-w-2xl">
            <p className="text-[10.5px] font-semibold uppercase tracking-[0.4em] text-gold">Rohan Marina One · Surathkal</p>
            <h2 className="display-headline mt-6 text-ivory" style={{ fontSize: "clamp(2.2rem, 4.6vw, 4.2rem)" }}>
              Sea-facing apartments in Surathkal
            </h2>
            <div className="mt-10 flex flex-wrap gap-6">
              <Link href="/projects#rohan-marina-one" className="btn-lux border-ivory bg-ivory text-ink hover:border-gold hover:bg-gold hover:text-ink">Discover the project</Link>
              <Link href="/contact" className="btn-lux-outline text-ivory">Register interest</Link>
            </div>
          </div>
        </div>
      </section>

      {/* ━━━ SERVICES ━━━ */}
      <section className="scroll-animate border-t border-border bg-surface py-24 md:py-32">
        <div className="mx-auto max-w-7xl px-6 lg:px-10">
          <div className="max-w-2xl">
            <p className="eyebrow">Our services</p>
            <h2 className="section-heading mt-4">How we can help</h2>
          </div>
          <div className="mt-16 grid gap-px bg-border sm:grid-cols-2 lg:grid-cols-4">
            {SERVICES.map((s) => (
              <Link key={s.n} href={s.href} className="group flex flex-col bg-surface p-8 transition-colors duration-500 hover:bg-card">
                <span aria-hidden className="block h-px w-10 bg-gold" />
                <h3 className="mt-8 text-[1.75rem] leading-tight">{s.title}</h3>
                <p className="mt-4 flex-1 text-sm leading-7 text-muted-foreground">{s.desc}</p>
                <span className="mt-8 inline-flex items-center gap-3 text-[10.5px] font-semibold uppercase tracking-[0.26em] text-primary">
                  {s.cta}
                  <span className="h-px w-6 bg-gold transition-all duration-500 group-hover:w-12" />
                </span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* ━━━ RECENTLY VIEWED ━━━ */}
      <section className="py-6">
        <div className="mx-auto max-w-7xl px-6 lg:px-10">
          <RecentlyViewedStrip />
        </div>
      </section>

      {/* ━━━ TESTIMONIAL (only real, admin-approved ones) ━━━ */}
      {testimonials.length > 0 && testimonials[0].comment && (
        <section className="scroll-animate py-24 md:py-32">
          <figure className="mx-auto max-w-4xl px-6 text-center">
            <span className="font-display text-7xl leading-none text-gold">&ldquo;</span>
            <blockquote className="mt-2 font-display text-[clamp(1.5rem,3vw,2.5rem)] font-light italic leading-snug">
              {testimonials[0].comment}
            </blockquote>
            <figcaption className="mt-10 text-[10.5px] font-semibold uppercase tracking-[0.32em] text-muted-foreground">
              {testimonials[0].name}{testimonials[0].designation ? ` — ${testimonials[0].designation}` : ""}
            </figcaption>
          </figure>
        </section>
      )}

      {/* ━━━ CLOSING ━━━ */}
      <section className="noise relative overflow-hidden bg-ink py-28 text-ivory md:py-40">
        <div className="relative mx-auto max-w-5xl px-6 text-center lg:px-10">
          <p className="eyebrow text-gold">Get started</p>
          <h2 className="display-headline mx-auto mt-8 max-w-3xl text-ivory" style={{ fontSize: "clamp(2.4rem, 5.5vw, 4.8rem)" }}>
            Tell us what you are looking for
          </h2>
          <div className="gold-rule mx-auto mt-10 w-40" />
          <p className="mx-auto mt-10 max-w-md text-sm leading-7 text-ivory/55">
            Share what you are looking for, or list a property with us at no cost.
          </p>
          <div className="mt-12 flex flex-wrap items-center justify-center gap-4">
            <Link href="/post-requirement" className="btn-lux border-ivory bg-ivory text-ink hover:border-gold hover:bg-gold hover:text-ink">
              Share your requirement
            </Link>
            <Link href="/list-your-property" className="btn-lux-outline text-ivory">
              List a property
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}

/* ── Helpers ─────────────────────────────────────── */

function splitHeadline(raw: string): [string, string | null] {
  if (raw.includes("\n")) { const [a, ...rest] = raw.split("\n"); return [a.trim(), rest.join(" ").trim() || null]; }
  const words = raw.trim().split(/\s+/);
  if (words.length < 6) return [raw, null];
  const mid = Math.ceil(words.length / 2);
  return [words.slice(0, mid).join(" "), words.slice(mid).join(" ")];
}
