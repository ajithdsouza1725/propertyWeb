import { cn } from "@/lib/utils";

type CanonicalType = "residential" | "commercial" | "land" | "agricultural-land" | "other";

/** Normalize slug and map legacy V1 types (apartment, plot, …) to the four active families. */
export function canonicalPropertyTypeSlug(slug: string | null | undefined): CanonicalType {
  const s = String(slug ?? "")
    .trim()
    .toLowerCase()
    .replace(/[\s_]+/g, "-");
  if (!s) return "other";

  const alias: Record<string, CanonicalType> = {
    apartment: "residential",
    villa: "residential",
    "independent-house": "residential",
    office: "commercial",
    shop: "commercial",
    warehouse: "commercial",
    showroom: "commercial",
    plot: "land",
    agricultural: "agricultural-land",
  };
  if (alias[s]) return alias[s];
  if (s === "residential" || s === "commercial" || s === "land" || s === "agricultural-land") return s;
  return "other";
}

/** Badge by property type slug: one restrained ink treatment for every family (luxury palette). */
export function propertyTypeBadgeClass(slug: string): string {
  canonicalPropertyTypeSlug(slug);
  return "bg-ink text-ivory ring-1 ring-gold/40";
}

/** Chip on filters: idle state (hairline outline). */
export function propertyTypeChipIdleClass(slug: string): string {
  canonicalPropertyTypeSlug(slug);
  return "border-border bg-card text-ink hover:border-gold hover:text-primary";
}

export function propertyTypeChipSelectedClass(slug: string): string {
  return cn(propertyTypeBadgeClass(slug));
}

/** Label for “popular” locality accents (warm coral/amber — distinct from type colors). */
export const popularLocalityItemClass =
  "font-medium text-ink";

export const popularLocalitySectionLabelClass =
  "text-[10px] font-semibold uppercase tracking-[0.26em] text-primary";
