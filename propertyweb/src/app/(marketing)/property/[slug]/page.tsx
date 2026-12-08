import type { Metadata } from "next";
import type { ReactNode } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { EmiCalculator } from "@/components/property/emi-calculator";
import { EnquiryCard } from "@/components/property/enquiry-card";
import { PropertyDetailActions } from "@/components/property/property-detail-actions";
import { MobileContactBar } from "@/components/property/mobile-contact-bar";
import { PropertyGallery } from "@/components/property/property-gallery";
import { PublicPropertyCard, type PublicPropertySummary } from "@/components/property/public-property-card";
import { TrackPropertyView } from "@/components/property/track-property-view";
import { apiFetch, mediaAbsoluteUrl } from "@/lib/api";
import type { PageResponse } from "@/lib/page-response";
import { formatCompactINR, formatDate, formatINR } from "@/lib/format";
import { availabilityLabel, verificationDocLabel, videoEmbed } from "@/lib/listing-media";
import { CopyListingCode } from "@/components/property/copy-listing-code";
import { SAMPLE_FALLBACK_ENABLED, SAMPLE_LISTINGS } from "@/lib/sample-data";
import { cn } from "@/lib/utils";
import { ExternalLink, MapPin, ShieldCheck } from "lucide-react";

type PublicPropertyDetails = {
  id: number;
  title: string;
  slug: string;
  purpose: string;
  description: string | null;
  price: number;
  securityDeposit: number | null;
  propertyType: string;
  propertyTypeSlug: string;
  city: string | null;
  addressLine: string | null;
  locality: string | null;
  localitySlug: string | null;
  pincode: string | null;
  latitude: number | null;
  longitude: number | null;
  bedrooms: number | null;
  bathrooms: number | null;
  balconies: number | null;
  areaSqft: number | null;
  carpetAreaSqft: number | null;
  furnishingStatus: string | null;
  parkingCount: number | null;
  floorNumber: number | null;
  totalFloors: number | null;
  possessionStatus: string | null;
  isFeatured: boolean;
  isVerified: boolean;
  imageUrls: string[];
  amenities: string[];
  viewsCount: number;
  saved: boolean;
  listingCode?: string | null;
  availableFrom?: string | null;
  videoUrl?: string | null;
  floorPlanUrls?: string[];
  /** Set only when RohanReality has verified the listing. */
  verifiedAt?: string | null;
  verifiedByName?: string | null;
  /** Keys of documents that were checked. */
  verificationDocs?: string[];
};

function sampleToDetails(s: typeof SAMPLE_LISTINGS[number]): PublicPropertyDetails {
  return {
    id: s.id,
    title: s.title,
    slug: s.slug,
    purpose: s.purpose,
    propertyType: s.propertyType,
    propertyTypeSlug: s.propertyTypeSlug,
    locality: s.locality,
    localitySlug: s.localitySlug,
    price: s.price,
    bedrooms: s.bedrooms,
    bathrooms: s.bathrooms,
    areaSqft: s.areaSqft,
    isFeatured: s.isFeatured,
    isVerified: s.isVerified,
    description: `Beautiful ${s.propertyType.toLowerCase()} located in ${s.locality ?? "Mangalore"}. This verified listing offers excellent value in one of Mangalore's most sought-after neighbourhoods. Contact us directly for a site visit.`,
    addressLine: `${s.locality ?? "Mangalore"}, Karnataka`,
    city: "Mangalore",
    pincode: "575001",
    latitude: null,
    longitude: null,
    furnishingStatus: s.bedrooms ? "semi-furnished" : null,
    parkingCount: s.bedrooms ? 1 : null,
    floorNumber: s.bedrooms ? 3 : null,
    totalFloors: s.bedrooms ? 8 : null,
    possessionStatus: "ready",
    securityDeposit: s.purpose === "rent" ? s.price * 2 : null,
    carpetAreaSqft: s.areaSqft ? Math.round(s.areaSqft * 0.8) : null,
    balconies: s.bedrooms ? Math.min(s.bedrooms, 2) : null,
    imageUrls: s.thumbUrl ? [s.thumbUrl] : [],
    amenities: s.bedrooms ? ["Lift", "Parking", "Security", "Power Backup", "Water Supply"] : ["Road Access", "Water Supply"],
    viewsCount: Math.floor(Math.random() * 200) + 50,
    saved: false,
    listingCode: null,
    availableFrom: null,
    videoUrl: null,
    floorPlanUrls: [],
    verifiedAt: null,
    verifiedByName: null,
    verificationDocs: [],
  };
}

async function getProperty(slug: string): Promise<PublicPropertyDetails | null> {
  try {
    return await apiFetch<PublicPropertyDetails>(`/api/public/properties/${slug}`);
  } catch (e: unknown) {
    // A missing/hidden listing is a real 404, never a sample.
    if ((e as { status?: number })?.status === 404 || !SAMPLE_FALLBACK_ENABLED) return null;
    const sample = SAMPLE_LISTINGS.find((s) => s.slug === slug);
    return sample ? sampleToDetails(sample) : null;
  }
}

/** Seller-entered extras (facing, age, maintenance, floor, 3D tour); each null when not given. */
type ListingDetails = {
  facing: string | null;
  ageYears: number | null;
  maintenancePerMonth: number | null;
  floorNumber: number | null;
  totalFloors: number | null;
  tourUrl: string | null;
};

type PriceInsight = {
  scope: "locality" | "city";
  locality: string | null;
  comparableCount: number;
  medianPerSqft: number | null;
  lowPerSqft: number | null;
  highPerSqft: number | null;
  yourPerSqft: number | null;
  verdict: "below" | "in_range" | "above" | "not_enough_data";
};

// Both are extras: a failure (or a sample listing) just hides them.
async function getListingDetails(slug: string): Promise<ListingDetails | null> {
  try {
    return await apiFetch<ListingDetails>(`/api/public/properties/${encodeURIComponent(slug)}/listing-details`);
  } catch {
    return null;
  }
}

async function getPriceInsight(slug: string): Promise<PriceInsight | null> {
  try {
    return await apiFetch<PriceInsight>(`/api/public/properties/${encodeURIComponent(slug)}/price-insight`);
  } catch {
    return null;
  }
}

/** "About 12% below similar homes in Kadri (8 listings)", or null when there is not enough data. */
function priceCheckText(pi: PriceInsight | null, fallbackLocality: string | null, isHome: boolean): string | null {
  if (!pi || pi.verdict === "not_enough_data" || !pi.medianPerSqft || pi.yourPerSqft == null) return null;
  const where = pi.scope === "locality" ? (pi.locality ?? fallbackLocality ?? "Mangalore") : "Mangalore";
  const similar = `similar ${isHome ? "homes" : "properties"} in ${where} (${pi.comparableCount} listings)`;
  const pct = Math.round((Math.abs(pi.yourPerSqft - pi.medianPerSqft) / pi.medianPerSqft) * 100);
  if (pi.verdict === "in_range" || pct === 0) return `In line with ${similar}`;
  return `About ${pct}% ${pi.verdict === "below" ? "below" : "above"} ${similar}`;
}

/** Only well-formed https links are rendered as the 3D tour button. */
function safeHttpsUrl(raw: string | null | undefined): string | null {
  if (!raw) return null;
  try {
    const u = new URL(raw);
    return u.protocol === "https:" ? u.toString() : null;
  } catch {
    return null;
  }
}

async function getSimilar(p: PublicPropertyDetails): Promise<PublicPropertySummary[]> {
  try {
    const params = new URLSearchParams();
    if (p.purpose) params.set("purpose", String(p.purpose).toLowerCase());
    if (p.localitySlug) params.set("locality", p.localitySlug);
    params.set("page", "0");
    params.set("size", "12");
    const res = await apiFetch<PageResponse<PublicPropertySummary>>(`/api/public/properties?${params.toString()}`);
    return (res.content ?? []).filter((x) => x.slug !== p.slug).slice(0, 3);
  } catch {
    if (!SAMPLE_FALLBACK_ENABLED) return [];
    const purpose = String(p.purpose ?? "").toLowerCase();
    return (SAMPLE_LISTINGS as PublicPropertySummary[])
      .filter((x) => x.slug !== p.slug && x.purpose === purpose)
      .slice(0, 3);
  }
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const p = await getProperty(slug);
  if (!p) return { title: "Property Not Found" };

  const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").replace(/\/$/, "");
  // The root layout's title template already appends the brand; avoid repeating the locality
  // when the listing title already names it.
  const mentionsLocality = !!p.locality && p.title.toLowerCase().includes(p.locality.toLowerCase());
  const title = `${p.title}${p.locality && !mentionsLocality ? ` in ${p.locality}` : ""}, Mangalore`;
  const description = (p.description ?? "").slice(0, 160) || `${p.title} — verified property listing on RohanReality.`;
  const ogImage = p.imageUrls?.[0] ? mediaAbsoluteUrl(p.imageUrls[0]) : undefined;

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      url: `${siteUrl}/property/${p.slug}`,
      ...(ogImage ? { images: [{ url: ogImage }] } : {}),
    },
  };
}

export default async function PropertyDetailsPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const property = await getProperty(slug);
  if (!property) notFound();

  const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").replace(/\/$/, "");
  const video = videoEmbed(property.videoUrl);
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "RealEstateListing",
    name: property.title,
    description: property.description ?? "",
    url: `${siteUrl}/property/${slug}`,
    image: property.imageUrls?.[0] ? mediaAbsoluteUrl(property.imageUrls[0]) : "",
    ...(property.listingCode ? { identifier: property.listingCode } : {}),
    offers: {
      "@type": "Offer",
      price: property.price,
      priceCurrency: "INR",
      ...(String(property.purpose ?? "").toLowerCase() === "rent" && property.availableFrom ? { availabilityStarts: property.availableFrom } : {}),
    },
    ...(video
      ? {
          subjectOf: {
            "@type": "VideoObject",
            name: `Video walkthrough: ${property.title}`,
            description: `Video walkthrough of ${property.title}`,
            embedUrl: video.src,
            ...(video.provider === "youtube"
              ? { thumbnailUrl: `https://i.ytimg.com/vi/${video.id}/hqdefault.jpg` }
              : {}),
          },
        }
      : {}),
    address: {
      "@type": "PostalAddress",
      addressLocality: property.locality ?? "Mangalore",
      addressRegion: "Karnataka",
      addressCountry: "IN",
    },
  };

  const breadcrumbLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { name: "Home", item: `${siteUrl}/` },
      { name: "Listings", item: `${siteUrl}/listings` },
      ...(property.locality && property.localitySlug
        ? [{ name: property.locality, item: `${siteUrl}/locality/${property.localitySlug}` }]
        : []),
      { name: property.title, item: `${siteUrl}/property/${slug}` },
    ].map((b, i) => ({ "@type": "ListItem", position: i + 1, ...b })),
  };

  const purpose = String(property.purpose ?? "").toLowerCase();
  const isRent = purpose === "rent";
  const availability = isRent ? availabilityLabel(property.availableFrom) : null;
  const [similar, listingDetails, priceInsight] = await Promise.all([
    getSimilar(property),
    getListingDetails(property.slug),
    getPriceInsight(property.slug),
  ]);
  const priceCheck = priceCheckText(priceInsight, property.locality, property.propertyTypeSlug !== "commercial");
  const tourUrl = safeHttpsUrl(listingDetails?.tourUrl);
  const ld = listingDetails;
  const ageText =
    ld?.ageYears == null ? null : ld.ageYears === 0 ? "New construction" : `${ld.ageYears} ${ld.ageYears === 1 ? "year" : "years"}`;
  const floorName = (n: number) => (n === 0 ? "Ground" : String(n));
  const floorText =
    ld?.floorNumber != null
      ? `${floorName(ld.floorNumber)}${ld.totalFloors ? ` of ${ld.totalFloors}` : ""}`
      : ld?.totalFloors
        ? `${ld.totalFloors} floors in building`
        : null;

  const imgs = Array.isArray(property.imageUrls) ? property.imageUrls : [];
  const amenityList = Array.isArray(property.amenities) ? property.amenities : [];
  const siteBase = (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").replace(/\/$/, "");
  const shareUrl = `${siteBase}/property/${property.slug}`;
  const hasCoords = property.latitude != null && property.longitude != null;
  // Links to the area, not a pin on the exact address.
  const mapHref = hasCoords
    ? `https://www.openstreetmap.org/#map=15/${Number(property.latitude).toFixed(3)}/${Number(property.longitude).toFixed(3)}`
    : null;
  const areaQuery = `${property.locality ?? "Mangalore"}, Mangalore`;
  // Approximate on purpose: a ~1 km box around the point, no pin, so the exact address stays private.
  const osmEmbed = hasCoords
    ? (() => {
        const lat = Number(property.latitude);
        const lng = Number(property.longitude);
        const d = 0.009;
        return `https://www.openstreetmap.org/export/embed.html?bbox=${lng - d},${lat - d},${lng + d},${lat + d}&layer=mapnik`;
      })()
    : null;
  const osmSearchHref = `https://www.openstreetmap.org/search?query=${encodeURIComponent(areaQuery + ", Karnataka")}`;
  const googleKey = process.env.NEXT_PUBLIC_GOOGLE_MAPS_KEY;

  const typeLabel = property.propertyType ?? "Property";
  const facts = [
    { label: "Bedrooms", value: property.bedrooms != null ? `${property.bedrooms}` : null },
    { label: "Bathrooms", value: property.bathrooms != null ? `${property.bathrooms}` : null },
    { label: "Built-up", value: property.areaSqft != null ? `${property.areaSqft.toLocaleString("en-IN")}` : null, unit: "sq ft" },
    { label: "Parking", value: property.parkingCount != null ? `${property.parkingCount}` : null },
    { label: "Floor", value: ld ? null : property.floorNumber != null ? `${property.floorNumber}${property.totalFloors ? ` / ${property.totalFloors}` : ""}` : null },
    { label: "Furnishing", value: property.furnishingStatus ? String(property.furnishingStatus).replace(/-/g, " ") : null },
  ].filter((f) => f.value);
  const particulars: { label: string; value: ReactNode }[] = [
    { label: "Category", value: property.propertyType },
    { label: "Offered for", value: isRent ? "Lease" : "Sale" },
    { label: "Carpet area", value: property.carpetAreaSqft ? `${property.carpetAreaSqft.toLocaleString("en-IN")} sq ft` : null },
    { label: "Possession", value: property.possessionStatus ? String(property.possessionStatus).replace(/[-_]/g, " ") : null },
    { label: "Security deposit", value: isRent && property.securityDeposit ? formatINR(property.securityDeposit) : null },
    { label: "Availability", value: availability },
    { label: "Rate", value: !isRent && property.areaSqft ? `₹${Math.round(Number(property.price) / Number(property.areaSqft)).toLocaleString("en-IN")} per sq ft` : null },
    { label: "Facing", value: ld?.facing ?? null },
    { label: "Age of property", value: ageText },
    { label: "Maintenance", value: ld?.maintenancePerMonth ? `${formatINR(ld.maintenancePerMonth)} / month` : null },
    { label: "Floor", value: floorText },
    {
      label: "3D tour",
      value: tourUrl ? (
        <a
          href={tourUrl}
          target="_blank"
          rel="noopener noreferrer nofollow"
          className="inline-flex items-center gap-1.5 border border-border px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[0.22em] transition-colors hover:border-gold hover:text-primary focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-gold"
        >
          Open 3D tour <ExternalLink className="size-3" strokeWidth={1.5} aria-hidden />
          <span className="sr-only"> (opens in a new tab)</span>
        </a>
      ) : null,
    },
    { label: "Neighbourhood", value: property.locality },
    { label: "City", value: property.city },
    { label: "Pincode", value: property.pincode },
  ].filter((r) => r.value);
  const floorPlans = Array.isArray(property.floorPlanUrls) ? property.floorPlanUrls : [];
  const verified = Boolean(property.isVerified && property.verifiedAt);
  const checkedDocs = verified && Array.isArray(property.verificationDocs) ? property.verificationDocs : [];
  const heroPhoto = imgs.find((u: string) => !/\.svg($|\?)/i.test(u));
  const heroPhotoUrl = heroPhoto ? mediaAbsoluteUrl(heroPhoto) : null;
  const rate = !isRent && property.areaSqft ? `₹${Math.round(Number(property.price) / Number(property.areaSqft)).toLocaleString("en-IN")} / sq ft` : null;
  let section = 0;
  const roman = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX"];
  const next = () => roman[section++];

  return (
    <div className="min-h-screen bg-background">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbLd).replace(/</g, "\\u003c") }}
      />
      <TrackPropertyView slug={property.slug} title={property.title} />

      {/* ━━━ Cinematic header ━━━ */}
      <header data-dark-top="" className="grain relative -mt-24 overflow-hidden bg-ink pt-24 text-ivory">
        {heroPhotoUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={heroPhotoUrl} alt="" aria-hidden className="kenburns absolute inset-0 h-full w-full object-cover opacity-30" />
        ) : (
          <span
            aria-hidden
            className="text-outline pointer-events-none absolute right-0 top-28 select-none whitespace-nowrap font-light uppercase leading-none tracking-[0.04em] opacity-30 lg:top-24"
            style={{ fontSize: "clamp(5rem, 16vw, 15rem)" }}
          >
            {property.locality ?? "Mangalore"}
          </span>
        )}
        <div aria-hidden className="absolute inset-0 bg-gradient-to-b from-ink/80 via-ink/50 to-ink" />

        <div className="relative mx-auto max-w-7xl px-6 pb-36 pt-16 lg:px-10 lg:pb-44 lg:pt-24">
          <nav aria-label="Breadcrumb" className="animate-fade-up flex items-center gap-3 text-[10px] font-semibold uppercase tracking-[0.3em] text-ivory/50" style={{ animationFillMode: "both" }}>
            <Link href="/listings" className="transition-colors hover:text-gold">Properties</Link>
            <span className="h-px w-5 bg-gold" />
            {property.localitySlug ? (
              <Link href={`/locality/${property.localitySlug}`} className="transition-colors hover:text-gold">{property.locality}</Link>
            ) : (
              <span>{property.locality ?? "Mangalore"}</span>
            )}
          </nav>

          <div className="mt-10 grid gap-10 lg:grid-cols-12 lg:items-end">
            <div className="animate-fade-up lg:col-span-8" style={{ animationDelay: "0.1s", animationFillMode: "both" }}>
              <div className="flex flex-wrap items-center gap-3 text-[10.5px] font-semibold uppercase tracking-[0.32em] text-gold">
                <span>{isRent ? "To Let" : "For Sale"}</span>
                <span className="h-1 w-1 rotate-45 bg-gold" />
                <span>{typeLabel}</span>
                {verified && (
                  <>
                    <span className="h-1 w-1 rotate-45 bg-gold" />
                    <a href="#verification" className="inline-flex items-center gap-1.5 transition-colors hover:text-ivory">
                      <ShieldCheck className="size-3.5" strokeWidth={1.5} /> Verified by RohanReality on {formatDate(property.verifiedAt)}
                    </a>
                  </>
                )}
                {property.isFeatured && (
                  <span className="border border-gold/60 px-2 py-0.5 text-[9.5px]">Featured</span>
                )}
              </div>
              <h1 className="display-headline mt-6 text-ivory" style={{ fontSize: "clamp(2.4rem, 5vw, 4.6rem)" }}>
                {property.title}
              </h1>
              {property.listingCode && (
                <p className="mt-4 text-[10.5px] uppercase text-ivory/45">
                  <span className="mr-2 tracking-[0.28em]">Listing</span>
                  <CopyListingCode code={property.listingCode} className="text-ivory/70" />
                </p>
              )}
              <p className="mt-6 flex items-center gap-2 text-sm text-ivory/60">
                <MapPin className="size-4 shrink-0 text-gold" strokeWidth={1.5} />
                {[property.addressLine, property.locality, property.city].filter(Boolean).join(", ") || "Mangalore"}
              </p>
            </div>
            <div className="animate-fade-up lg:col-span-4 lg:border-l lg:border-ivory/15 lg:pl-10 lg:text-right" style={{ animationDelay: "0.2s", animationFillMode: "both" }}>
              <div className="text-[10.5px] font-semibold uppercase tracking-[0.32em] text-ivory/50">
                {isRent ? "Monthly rent" : "Asking price"}
              </div>
              <div className="text-gradient mt-3 font-light leading-none" style={{ fontSize: "clamp(2.6rem, 4.4vw, 4rem)" }}>
                {formatINR(property.price)}
              </div>
              {isRent && <div className="mt-2 text-[10px] uppercase tracking-[0.3em] text-ivory/45">per month</div>}
              {availability && (
                <div className="mt-3 text-[10.5px] font-semibold uppercase tracking-[0.26em] text-gold">{availability}</div>
              )}
              {!isRent && rate && <div className="mt-2 text-[10px] uppercase tracking-[0.3em] text-ivory/45">{rate}</div>}
              {priceCheck && (
                <p
                  className="mt-3 text-xs leading-5 text-ivory/60"
                  title="Compares this listing's asking price per sq ft with the middle of live listings of the same type and purpose on RohanReality."
                >
                  <span className="mr-1.5 text-[9.5px] font-semibold uppercase tracking-[0.26em] text-gold">Price check</span>
                  {priceCheck}
                </p>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* ━━━ Gallery (overlaps the header) ━━━ */}
      <div className="relative z-10 mx-auto -mt-28 max-w-7xl px-6 lg:-mt-36 lg:px-10">
        <div className="scroll-animate-scale shadow-[0_40px_80px_-40px_rgba(18,17,15,0.55)]">
          <PropertyGallery images={imgs} title={property.title} />
        </div>
        <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
          <p className="text-[10px] font-semibold uppercase tracking-[0.3em] text-muted-foreground">
            Ref. {property.listingCode ?? String(property.id).padStart(4, "0")}{imgs.length > 0 ? ` · ${imgs.length} ${imgs.length === 1 ? "photograph" : "photographs"}` : ""}
          </p>
          <PropertyDetailActions
            propertyId={Number(property.id)}
            initialSaved={Boolean(property.saved)}
            shareTitle={property.title}
            shareUrl={shareUrl}
          />
        </div>
      </div>

      {/* ━━━ Facts strip ━━━ */}
      {facts.length > 0 && (
        <div className="mx-auto mt-10 max-w-7xl px-6 lg:px-10">
          <dl className="scroll-animate grid grid-cols-2 border-y border-border sm:grid-cols-3 lg:grid-cols-6">
            {facts.map((f, i) => (
              <div key={f.label} className={cn("px-1 py-6 sm:px-6", i > 0 && "lg:border-l lg:border-border")}>
                <dt className="text-[10px] font-semibold uppercase tracking-[0.28em] text-muted-foreground">{f.label}</dt>
                <dd className="mt-2 font-display text-[1.9rem] capitalize leading-none">
                  {f.value}
                  {"unit" in f && f.unit && <span className="ml-1.5 font-sans text-[10px] uppercase tracking-[0.2em] text-muted-foreground">{f.unit}</span>}
                </dd>
              </div>
            ))}
          </dl>
        </div>
      )}

      <div className="mx-auto max-w-7xl px-6 py-16 lg:px-10 lg:py-20">
        <div className="grid gap-16 lg:grid-cols-12">
          {/* ── Narrative ── */}
          <article className="space-y-20 lg:col-span-7">
            {property.description && (
              <section className="scroll-animate">
                <SectionHead n={next()} title="About this" accent="property" />
                <p className="mt-8 font-display text-[1.55rem] font-light leading-[1.55] text-foreground/90">
                  {property.description}
                </p>
              </section>
            )}

            {particulars.length > 0 && (
              <section className="scroll-animate">
                <SectionHead n={next()} title="Property" accent="details" />
                <dl className="mt-8 grid border-t border-border sm:grid-cols-2 sm:gap-x-12">
                  {particulars.map((r) => (
                    <div key={r.label} className="flex items-baseline justify-between gap-6 border-b border-border py-4">
                      <dt className="text-[10.5px] font-semibold uppercase tracking-[0.24em] text-muted-foreground">{r.label}</dt>
                      <dd className="text-right text-sm capitalize text-foreground">{r.value}</dd>
                    </div>
                  ))}
                </dl>
              </section>
            )}

            {amenityList.length > 0 && (
              <section className="scroll-animate">
                <SectionHead n={next()} title="Amenities" accent="" />
                <ul className="mt-8 grid gap-x-10 gap-y-4 sm:grid-cols-2">
                  {amenityList.map((a) => (
                    <li key={a} className="flex items-center gap-4 text-[15px]">
                      <span className="h-px w-5 shrink-0 bg-gold" />
                      {a}
                    </li>
                  ))}
                </ul>
              </section>
            )}

            {video && (
              <section className="scroll-animate">
                <SectionHead n={next()} title="Video" accent="tour" />
                <div className="frame-gold relative mt-8 aspect-video w-full overflow-hidden bg-ink">
                  <iframe
                    title={`Video walkthrough: ${property.title}`}
                    src={video.src}
                    loading="lazy"
                    className="absolute inset-0 h-full w-full"
                    style={{ border: 0 }}
                    allow="accelerometer; encrypted-media; gyroscope; picture-in-picture; fullscreen"
                    allowFullScreen
                    referrerPolicy="strict-origin-when-cross-origin"
                  />
                </div>
              </section>
            )}

            {floorPlans.length > 0 && (
              <section className="scroll-animate">
                <SectionHead n={next()} title="Floor" accent="plans" />
                <ul className={cn("mt-8 grid gap-4", floorPlans.length > 1 && "sm:grid-cols-2")}>
                  {floorPlans.map((u, i) => (
                    <li key={u}>
                      <a
                        href={mediaAbsoluteUrl(u)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="group block border border-border bg-card p-3 transition-colors hover:border-gold focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-gold"
                        aria-label={`Open floor plan ${i + 1} full size`}
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={mediaAbsoluteUrl(u)}
                          alt={`Floor plan ${i + 1} of ${property.title}`}
                          loading="lazy"
                          decoding="async"
                          className="aspect-[4/3] w-full cursor-zoom-in bg-white object-contain"
                        />
                        <span className="mt-3 block text-[10px] font-semibold uppercase tracking-[0.26em] text-muted-foreground transition-colors group-hover:text-primary">
                          Plan {floorPlans.length > 1 ? `${i + 1} ` : ""}· open full size
                        </span>
                      </a>
                    </li>
                  ))}
                </ul>
              </section>
            )}

            {verified && (
              <section id="verification" className="scroll-animate scroll-mt-28">
                <SectionHead n={next()} title="Verified by" accent="RohanReality" />
                <div className="mt-8 border border-border bg-card p-6">
                  <p className="flex items-center gap-3 text-sm text-foreground">
                    <ShieldCheck className="size-5 shrink-0 text-gold" strokeWidth={1.5} />
                    Our team verified this listing on {formatDate(property.verifiedAt)}.
                  </p>
                  {checkedDocs.length > 0 && (
                    <>
                      <p className="eyebrow mt-6">Documents checked</p>
                      <ul className="mt-4 grid gap-x-10 gap-y-3 sm:grid-cols-2">
                        {checkedDocs.map((d) => (
                          <li key={d} className="flex items-center gap-4 text-[15px]">
                            <span className="h-px w-5 shrink-0 bg-gold" />
                            {verificationDocLabel(d)}
                          </li>
                        ))}
                      </ul>
                    </>
                  )}
                  <p className="mt-6 text-xs text-muted-foreground">
                    Verification reflects the documents we saw on that date. Please do your own legal checks before you pay anything.
                  </p>
                </div>
              </section>
            )}

            <section className="scroll-animate">
              <SectionHead n={next()} title="Location" accent="" />
              <div className="frame-gold relative mt-8 aspect-[16/9] w-full overflow-hidden bg-surface">
                {osmEmbed ? (
                  <iframe
                    title={`Approximate location: ${areaQuery}`}
                    width="100%"
                    height="100%"
                    style={{ border: 0, filter: "grayscale(0.85) sepia(0.15) contrast(0.95)" }}
                    loading="lazy"
                    referrerPolicy="strict-origin-when-cross-origin"
                    src={osmEmbed}
                  />
                ) : googleKey ? (
                  <iframe
                    title={`Approximate location: ${areaQuery}`}
                    width="100%"
                    height="100%"
                    style={{ border: 0, filter: "grayscale(0.85) sepia(0.15) contrast(0.95)" }}
                    loading="lazy"
                    referrerPolicy="no-referrer-when-downgrade"
                    src={`https://www.google.com/maps/embed/v1/place?key=${googleKey}&q=${encodeURIComponent(areaQuery + ", Karnataka")}&zoom=13`}
                    allowFullScreen
                  />
                ) : (
                  <div className="flex h-full w-full flex-col items-center justify-center gap-3 bg-ink text-ivory">
                    <span className="font-display text-4xl italic">{property.locality ?? "Mangalore"}</span>
                    <span className="text-[10px] uppercase tracking-[0.3em] text-gold">Mangalore · Karnataka</span>
                  </div>
                )}
                <span className="pointer-events-none absolute left-3 top-3 bg-ink/85 px-2.5 py-1 text-[9.5px] font-semibold uppercase tracking-[0.26em] text-gold">
                  Approximate location
                </span>
              </div>
              <p className="mt-3 text-xs text-muted-foreground">
                The map shows the neighbourhood, not the exact address. Ask our team for the exact location.
              </p>
              <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
                <p className="text-sm text-muted-foreground">
                  {[property.addressLine, property.locality].filter(Boolean).join(", ") || "Mangalore"}
                </p>
                <div className="flex gap-6">
                  {property.localitySlug && (
                    <Link href={`/locality/${property.localitySlug}`} className="link-lux">About {property.locality}</Link>
                  )}
                  <a href={mapHref ?? osmSearchHref} target="_blank" rel="noopener noreferrer" className="link-lux">Open in maps</a>
                </div>
              </div>
            </section>
          </article>

          {/* ── Sidebar ── */}
          <aside className="lg:col-span-5 lg:pl-8">
            <div id="enquire" className="sticky top-24 scroll-mt-28 space-y-8">
              <EnquiryCard
                propertyId={Number(property.id)}
                propertySlug={property.slug}
                propertyTitle={property.title}
                propertyLocality={property.locality}
                propertyPrice={property.price > 0 ? formatCompactINR(Number(property.price)) : ""}
              />

              {!isRent && property.price > 0 && (
                <div>
                  <EmiCalculator propertyPrice={Number(property.price)} />
                  <Link href="/home-loan" className="link-lux mt-4 inline-block">Arrange finance</Link>
                </div>
              )}

              <div className="border-t border-border pt-6">
                <p className="eyebrow">How we work</p>
                <ul className="mt-4 space-y-3 text-sm text-muted-foreground">
                  <li className="flex gap-3"><span className="numeral">i.</span> Every listing is reviewed by our team before publication.</li>
                  <li className="flex gap-3"><span className="numeral">ii.</span> Your details are shared only with the verified owner or agent.</li>
                  <li className="flex gap-3"><span className="numeral">iii.</span> A member of our team calls you personally, usually the same day.</li>
                </ul>
              </div>
            </div>
          </aside>
        </div>
      </div>

      {/* ━━━ Private viewing ━━━ */}
      <section className="noise relative overflow-hidden bg-ink py-24 text-ivory md:py-28">
        <span aria-hidden className="text-outline pointer-events-none absolute -bottom-8 -right-6 select-none whitespace-nowrap font-light uppercase leading-none opacity-25" style={{ fontSize: "clamp(5rem, 14vw, 13rem)" }}>
          Viewing
        </span>
        <div className="relative mx-auto grid max-w-7xl items-end gap-10 px-6 lg:grid-cols-12 lg:px-10">
          <div className="scroll-animate lg:col-span-7">
            <p className="eyebrow text-gold">Site visits</p>
            <h2 className="display-headline mt-6 text-ivory" style={{ fontSize: "clamp(2.2rem, 4.4vw, 3.8rem)" }}>
              Visit this property
            </h2>
            <p className="mt-6 max-w-lg text-sm leading-7 text-ivory/55">
              Our team will arrange a site visit at a time that suits you and go through the documents with you.
            </p>
          </div>
          <div className="scroll-animate flex flex-wrap gap-4 lg:col-span-5 lg:justify-end">
            <a href="#enquire" className="btn-lux border-ivory bg-ivory text-ink hover:border-gold hover:bg-gold hover:text-ink">Book a visit</a>
            <Link href="/listings" className="btn-lux-outline text-ivory">All properties</Link>
          </div>
        </div>
      </section>

      {/* ━━━ Similar ━━━ */}
      {similar.length > 0 && (
        <section className="bg-surface py-24 md:py-28">
          <div className="mx-auto max-w-7xl px-6 lg:px-10">
            <div className="mb-12 flex flex-wrap items-end justify-between gap-6">
              <div>
                <p className="eyebrow">Nearby</p>
                <h2 className="section-heading mt-4">Similar properties</h2>
              </div>
              <Link href="/listings" className="link-lux">View all listings</Link>
            </div>
            <div className="grid gap-x-8 gap-y-14 sm:grid-cols-2 lg:grid-cols-3">
              {similar.map((p) => (
                <PublicPropertyCard key={p.id} property={p} />
              ))}
            </div>
          </div>
        </section>
      )}
      <MobileContactBar propertyId={Number(property.id)} title={property.title} url={shareUrl} />
    </div>
  );
}

function SectionHead({ n, title, accent }: { n: string; title: string; accent: string }) {
  return (
    <div className="relative border-b border-border pb-6">
      <h2 data-section={n} className="text-[clamp(1.9rem,2.8vw,2.4rem)] leading-none">
        {accent ? `${title} ${accent}` : title}
      </h2>
      <span aria-hidden className="absolute -bottom-px left-0 h-px w-16 bg-gold" />
    </div>
  );
}
