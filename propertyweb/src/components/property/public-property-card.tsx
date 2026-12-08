import Link from "next/link";
import { formatCompactINR } from "@/lib/format";
import { mediaAbsoluteUrl } from "@/lib/api";
import { CompareButton } from "@/components/property/compare-button";
import { FadeImage } from "@/components/property/fade-image";
import { availabilityLabel } from "@/lib/listing-media";
import { Home, ShieldCheck } from "lucide-react";

export type PublicPropertySummary = {
  id: number;
  title: string;
  slug: string;
  purpose: string;
  propertyType: string;
  propertyTypeSlug: string;
  locality: string | null;
  localitySlug: string | null;
  price: number;
  bedrooms: number | null;
  bathrooms: number | null;
  areaSqft: number | null;
  isFeatured: boolean;
  isVerified: boolean;
  /** True when listing locality is marked featured in catalog (popular area). */
  localityFeatured?: boolean;
  thumbUrl?: string | null;
  /** Who posted it: owner, agent or admin (listed by us). */
  postedBy?: string | null;
  createdAt?: string | null;
  possessionStatus?: string | null;
  /** Listed in the last 7 days (computed by the API). */
  isNew?: boolean;
  /** Public reference, e.g. RR-2026-0042. */
  listingCode?: string | null;
  /** Rent listings: yyyy-MM-dd the home is free from. */
  availableFrom?: string | null;
};

const postedByLabel: Record<string, string> = {
  owner: "Owner",
  agent: "Agent",
  admin: "RohanReality",
};

const purposeLabel: Record<string, string> = {
  buy: "For Sale",
  sell: "For Sale",
  rent: "To Let",
};

export function PublicPropertyCard({ property }: { property: PublicPropertySummary }) {
  const purpose = String(property.purpose ?? "").toLowerCase();
  const isRent = purpose === "rent";
  const thumbSrc = property.thumbUrl ? mediaAbsoluteUrl(property.thumbUrl) : null;
  const label = purposeLabel[purpose] ?? "For Sale";
  const tag = property.isFeatured ? "Featured" : null;
  const availability = isRent ? availabilityLabel(property.availableFrom) : null;
  const chips = [
    property.isNew ? "New" : null,
    property.possessionStatus === "under-construction" ? "Under construction" : null,
    property.postedBy ? postedByLabel[property.postedBy.toLowerCase()] ?? null : null,
  ].filter(Boolean) as string[];
  const specs = [
    property.bedrooms != null ? `${property.bedrooms} Bed` : null,
    property.bathrooms != null ? `${property.bathrooms} Bath` : null,
    property.areaSqft != null ? `${property.areaSqft.toLocaleString("en-IN")} sq ft` : null,
  ].filter(Boolean);

  return (
    <Link
      href={`/property/${property.slug}`}
      className="group block focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-gold"
      aria-label={`${property.title} — ${formatCompactINR(Number(property.price ?? 0))}${isRent ? " per month" : ""}`}
    >
      <article>
        <div className="frame-gold relative aspect-[4/3] overflow-hidden bg-muted">
          {thumbSrc ? (
            <FadeImage
              src={thumbSrc}
              alt={property.title}
              loading="lazy"
              decoding="async"
              wrapperClassName="h-full w-full"
              className="h-full w-full object-cover duration-[1200ms] group-hover:scale-[1.04]"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center bg-surface">
              <Home className="size-9 text-gold/60" strokeWidth={1} />
            </div>
          )}
          <div aria-hidden className="absolute inset-0 bg-gradient-to-t from-ink/35 via-transparent to-transparent" />
          {tag && (
            <span className="absolute left-0 top-5 bg-ivory px-3 py-1.5 text-[9.5px] font-semibold uppercase tracking-[0.28em] text-primary">
              {tag}
            </span>
          )}
          {property.isVerified && (
            <span
              className={`absolute left-0 ${tag ? "top-[3.1rem]" : "top-5"} inline-flex items-center gap-1 bg-ink/85 px-2.5 py-1 text-[9px] font-semibold uppercase tracking-[0.24em] text-gold backdrop-blur-sm`}
              title="Documents checked by RohanReality"
            >
              <ShieldCheck className="size-3" strokeWidth={1.75} aria-hidden /> Verified
            </span>
          )}
          {chips.length > 0 && (
            <span className="absolute bottom-3 left-3 flex flex-wrap gap-1.5">
              {chips.map((c) => (
                <span
                  key={c}
                  className={`px-2 py-1 text-[9px] font-semibold uppercase tracking-[0.2em] ${
                    c === "New" ? "bg-gold text-ink" : "bg-ink/80 text-ivory backdrop-blur-sm"
                  }`}
                >
                  {c === "Owner" || c === "Agent" ? `By ${c.toLowerCase()}` : c === "RohanReality" ? "By RohanReality" : c}
                </span>
              ))}
            </span>
          )}
          <span className="absolute right-3 top-3 opacity-0 transition-opacity group-hover:opacity-100">
            <CompareButton propertyId={property.id} />
          </span>
        </div>

        <div className="pt-5">
          <div className="flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.28em] text-primary">
            <span>{label}</span>
            {property.locality && (
              <>
                <span className="h-px w-4 bg-gold" />
                <span className="line-clamp-1 text-muted-foreground">{property.locality}</span>
              </>
            )}
          </div>
          {(availability || property.listingCode) && (
            <div className="mt-1.5 flex items-center justify-between gap-3 text-[10px] tracking-[0.12em] text-muted-foreground">
              <span className={availability === "Available now" ? "text-primary" : undefined}>{availability ?? ""}</span>
              {property.listingCode && <span className="font-mono text-[9.5px] tracking-[0.08em] opacity-70">{property.listingCode}</span>}
            </div>
          )}
          <h3 className="mt-2 line-clamp-2 min-h-[2.3em] font-display text-[1.45rem] font-normal leading-[1.15] text-foreground transition-colors group-hover:text-primary">
            {property.title}
          </h3>
          <div className="mt-4 flex items-end justify-between gap-3 border-t border-border pt-3">
            <span className="text-[11px] tracking-[0.08em] text-muted-foreground">
              {specs.length ? specs.join("  ·  ") : property.propertyType}
            </span>
            <span className="shrink-0 font-display text-[1.35rem] leading-none text-foreground">
              {formatCompactINR(Number(property.price ?? 0))}
              {isRent && <span className="ml-0.5 font-sans text-[10px] tracking-wider text-muted-foreground">/MO</span>}
            </span>
          </div>
        </div>
      </article>
    </Link>
  );
}
