import type { Metadata } from "next";
import Link from "next/link";
import { PageIntro } from "@/components/site/page-intro";
import { GoogleRatingBadge } from "@/components/site/google-rating-badge";
import { apiFetch, mediaAbsoluteUrl } from "@/lib/api";
import { getSiteSettings } from "@/lib/site-settings";
import { parseTeam, type TeamMember } from "@/lib/team";

export const metadata: Metadata = {
  title: "About Us",
  description: "RohanReality is Mangalore’s property marketplace: every listing is checked by our team before it goes live.",
  alternates: { canonical: "/about" },
};

// Re-read the admin-edited team at most once a minute.
export const revalidate = 60;

async function getTeam(): Promise<TeamMember[]> {
  try {
    return parseTeam(await apiFetch<Record<string, unknown>>("/api/public/cms/team"));
  } catch {
    return [];
  }
}

function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]!.toUpperCase())
    .join("");
}

function photoSrc(url: string): string | null {
  if (!url) return null;
  if (url.startsWith("/uploads/")) return mediaAbsoluteUrl(url);
  return /^https:\/\//i.test(url) ? url : null;
}

export default async function AboutPage() {
  const [team, settings] = await Promise.all([getTeam(), getSiteSettings()]);
  return (
    <div className="bg-background">
      <PageIntro
        watermark={"Rohan"}
        eyebrow="About us"
        title="A quieter way to find"
        accent="a home in Mangalore"
        breadcrumb={[{ label: "Home", href: "/" }, { label: "About" }]}
      />

      <section className="mx-auto grid max-w-7xl gap-16 px-6 py-20 lg:grid-cols-12 lg:px-10 lg:py-28">
        <div className="lg:col-span-7">
          <p className="font-display text-[clamp(1.6rem,2.8vw,2.4rem)] font-light leading-[1.35]">
            RohanReality is a focused property house for buyers, tenants, owners and agents. We keep the
            collection small, check every address by hand, and handle each enquiry personally.
          </p>
          <p className="mt-8 max-w-xl text-[15px] leading-8 text-muted-foreground">
            Every listing is reviewed before it goes live. Owners get a clear dashboard to manage their
            properties; buyers speak to a person who knows the neighbourhood, not a call centre.
          </p>
          <div className="mt-12 flex flex-wrap items-center gap-8">
            <Link href="/listings" className="btn-lux">View all properties</Link>
            <Link href="/list-your-property" className="link-lux">List a property</Link>
          </div>
          <GoogleRatingBadge settings={settings} className="mt-10" />
        </div>
        <aside className="lg:col-span-5">
          <p className="eyebrow">Our principles</p>
          <ol className="mt-6 border-t border-border">
            {[
              ["Verified, not volume", "Each listing is reviewed by our team before it is published."],
              ["Neighbourhood first", "Clear locality pages so you understand the address, not just the flat."],
              ["Personal follow-up", "Every enquiry is read, routed and followed up by a person."],
              ["Honest presentation", "No invented numbers, no recycled photographs."],
            ].map(([t, d], i) => (
              <li key={t} className="grid grid-cols-[3rem_1fr] gap-4 border-b border-border py-6">
                <span className="numeral text-xl">{String(i + 1).padStart(2, "0")}</span>
                <div>
                  <h3 className="text-[1.4rem] font-normal leading-tight">{t}</h3>
                  <p className="mt-2 text-sm leading-7 text-muted-foreground">{d}</p>
                </div>
              </li>
            ))}
          </ol>
        </aside>
      </section>

      {team.length > 0 && (
        <section aria-labelledby="team-heading" className="border-t border-border">
          <div className="mx-auto max-w-7xl px-6 py-20 lg:px-10 lg:py-28">
            <p className="eyebrow">The people</p>
            <h2 id="team-heading" className="mt-4 text-[2.2rem] font-normal leading-tight">
              Meet the <em className="font-light text-primary">team</em>
            </h2>
            <div className="gold-rule-left mt-6 w-24" />
            <ul className="mt-12 grid gap-x-8 gap-y-12 sm:grid-cols-2 lg:grid-cols-4">
              {team.map((m, i) => {
                const src = photoSrc(m.photoUrl);
                return (
                  <li key={`${m.name}-${i}`}>
                    <div className="frame-gold relative aspect-[4/5] overflow-hidden bg-muted">
                      {src ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={src} alt={m.name} loading="lazy" className="size-full object-cover" />
                      ) : (
                        <span aria-hidden className="flex size-full items-center justify-center font-display text-5xl font-light text-gold">
                          {initials(m.name)}
                        </span>
                      )}
                    </div>
                    <h3 className="mt-5 text-[1.4rem] font-normal leading-tight">{m.name}</h3>
                    {m.role && (
                      <p className="mt-1 text-[10.5px] font-semibold uppercase tracking-[0.24em] text-muted-foreground">{m.role}</p>
                    )}
                    {m.reraId && <p className="mt-2 text-xs text-muted-foreground">RERA {m.reraId}</p>}
                    {m.bio && <p className="mt-3 text-sm leading-7 text-muted-foreground">{m.bio}</p>}
                  </li>
                );
              })}
            </ul>
          </div>
        </section>
      )}
    </div>
  );
}
