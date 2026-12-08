import Link from "next/link";
import { apiFetch } from "@/lib/api";
import { getSiteSettings, safeUrl } from "@/lib/site-settings";
import { Phone, Mail, MapPin, Clock } from "lucide-react";
import { Wordmark } from "@/components/site/wordmark";
import { GoogleRatingBadge } from "@/components/site/google-rating-badge";

async function getTypeLinks(): Promise<{ href: string; label: string }[]> {
  try {
    const types = await apiFetch<{ name: string; slug: string }[]>("/api/public/property-types");
    return (types ?? []).map((t) => ({ href: `/listings?type=${encodeURIComponent(t.slug)}`, label: t.name }));
  } catch {
    return [];
  }
}

export async function SiteFooter() {
  const [settings, typeLinks] = await Promise.all([getSiteSettings(), getTypeLinks()]);
  const { siteName, supportPhone, supportEmail, address, operatingHours, reraNumber, companyName } = settings;
  const socials = [
    { label: "Facebook", href: safeUrl(settings.facebookUrl) },
    { label: "Instagram", href: safeUrl(settings.instagramUrl) },
    { label: "LinkedIn", href: safeUrl(settings.linkedinUrl) },
  ].filter((x): x is { label: string; href: string } => !!x.href);

  const columns: { title: string; links: { href: string; label: string }[] }[] = [
    {
      title: "Discover",
      links: [
        { href: "/listings?purpose=buy", label: "Buy" },
        { href: "/listings?purpose=rent", label: "Rent" },
        { href: "/localities", label: "Neighbourhoods" },
        { href: "/map", label: "Map Search" },
        { href: "/projects", label: "Projects" },
        { href: "/builders", label: "Builders" },
        { href: "/guides", label: "Guides" },
        { href: "/nri", label: "NRI Corner" },
        { href: "/post-requirement", label: "Post a Requirement" },
        { href: "/home-loan", label: "Home Loan & EMI" },
      ],
    },
    {
      title: "Owners",
      links: [
        { href: "/list-your-property", label: "Sell with Us" },
        { href: "/seller/properties/new", label: "List a Property" },
        { href: "/property-valuation", label: "Free Valuation" },
        { href: "/seller/login", label: "Seller Sign In" },
      ],
    },
    ...(typeLinks.length ? [{ title: "Property types", links: typeLinks }] : []),
    {
      title: "Company",
      links: [
        { href: "/about", label: "About" },
        { href: "/contact", label: "Contact" },
        { href: "/faq", label: "FAQ" },
        { href: "/fees", label: "Our Fees" },
        { href: "/login", label: "Sign In" },
        { href: "/terms", label: "Terms" },
        { href: "/privacy", label: "Privacy" },
      ],
    },
  ];

  return (
    <footer className="noise bg-ink text-ivory">
      {/* Statement */}
      <div className="mx-auto max-w-7xl px-4 pt-20 sm:px-6 lg:px-8">
        <div className="grid items-end gap-10 md:grid-cols-12">
          <div className="md:col-span-7">
            <p className="eyebrow text-gold!">Talk to us</p>
            <p className="mt-5 font-display text-[40px] leading-[1.02] font-light text-ivory sm:text-[56px]">
              Buying, selling or renting
              <br />
              <span className="italic">in Mangalore?</span>
            </p>
          </div>
          <div className="md:col-span-5 md:text-right">
            <p className="text-sm leading-7 text-ivory/55 md:ml-auto md:max-w-sm">
              Speak to our team for honest advice on price, documents and the right area. Every listing on
              {" "}{siteName} is checked before it is published.
            </p>
            <Link href="/contact" className="link-lux mt-6 inline-block text-ivory hover:text-gold!">
              Book a free consultation
            </Link>
          </div>
        </div>
        <div className="gold-rule mt-16 opacity-60" />
      </div>

      {/* Columns */}
      <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="grid gap-12 md:grid-cols-12">
          <div className="md:col-span-4">
            <Wordmark tone="light" />
            <div className="mt-8 space-y-3 text-sm text-ivory/60">
              {supportPhone && (
                <a href={`tel:${supportPhone.replace(/\s/g, "")}`} className="flex items-center gap-3 transition-colors hover:text-ivory">
                  <Phone className="size-3.5 text-gold" strokeWidth={1.5} />
                  {supportPhone}
                </a>
              )}
              {supportEmail && (
                <a href={`mailto:${supportEmail}`} className="flex items-center gap-3 transition-colors hover:text-ivory">
                  <Mail className="size-3.5 text-gold" strokeWidth={1.5} />
                  {supportEmail}
                </a>
              )}
              {address && (
                <div className="flex items-center gap-3">
                  <MapPin className="size-3.5 text-gold" strokeWidth={1.5} />
                  {address}
                </div>
              )}
              {operatingHours && (
                <div className="flex items-center gap-3">
                  <Clock className="size-3.5 text-gold" strokeWidth={1.5} />
                  {operatingHours}
                </div>
              )}
              <GoogleRatingBadge settings={settings} tone="dark" className="mt-2" />
              {socials.length > 0 && (
                <div className="flex gap-6 pt-3">
                  {socials.map((x) => (
                    <a
                      key={x.label}
                      href={x.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-[10px] font-semibold uppercase tracking-[0.26em] text-ivory/60 transition-colors hover:text-gold"
                    >
                      {x.label}
                    </a>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="grid gap-10 sm:grid-cols-2 md:col-span-8 lg:grid-cols-4">
            {columns.map((col) => (
              <div key={col.title}>
                <h4 className="mb-5 text-[10px] font-semibold uppercase tracking-[0.32em] text-gold">{col.title}</h4>
                <ul className="space-y-3 text-sm">
                  {col.links.map((l) => (
                    <li key={l.href + l.label}>
                      <Link href={l.href} className="text-ivory/60 transition-colors hover:text-ivory">
                        {l.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Bottom bar */}
      <div className="border-t border-ivory/10">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-3 px-4 py-6 sm:flex-row sm:px-6 lg:px-8">
          <span className="text-[10px] uppercase tracking-[0.22em] text-ivory/40">
            &copy; {new Date().getFullYear()} {companyName || siteName}
            {reraNumber && <> · RERA {reraNumber}</>}
          </span>
          <div className="flex gap-6">
            {[
              { href: "/privacy", label: "Privacy" },
              { href: "/terms", label: "Terms" },
              { href: "/contact", label: "Contact" },
            ].map((l) => (
              <Link
                key={l.href}
                href={l.href}
                className="text-[10px] uppercase tracking-[0.22em] text-ivory/40 transition-colors hover:text-gold"
              >
                {l.label}
              </Link>
            ))}
          </div>
        </div>
      </div>
    </footer>
  );
}
