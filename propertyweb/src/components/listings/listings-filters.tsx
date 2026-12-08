"use client";

import { useMemo, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectSeparator,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  popularLocalityItemClass,
  popularLocalitySectionLabelClass,
} from "@/lib/property-type-style";
import { usePublicCatalog } from "@/lib/use-public-catalog";
import { cn } from "@/lib/utils";
import { Home, Key, LandPlot, Layers, SlidersHorizontal } from "lucide-react";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";

/* ── Quick-filter categories ──────────────────────── */
const CATEGORIES = [
  { key: "all",   label: "All",   icon: Layers,   purpose: "",     type: ""     },
  { key: "buy",   label: "Buy",   icon: Home,     purpose: "buy",  type: ""     },
  { key: "rent",  label: "Rent",  icon: Key,      purpose: "rent", type: ""     },
  { key: "plots", label: "Plots", icon: LandPlot, purpose: "buy",  type: "plot" },
] as const;

function detectActiveCategory(purpose: string, type: string): string {
  if (type === "plot") return "plots";
  if (purpose === "rent") return "rent";
  if (purpose === "buy") return "buy";
  return "all";
}

export function ListingsFilters() {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const { localities, propertyTypes } = usePublicCatalog();

  const purposeFromUrl = params.get("purpose") ?? "";
  const typeFromUrl = params.get("type") ?? "";

  const [locality, setLocality] = useState(params.get("locality") ?? "any");
  const [type, setType] = useState(typeFromUrl || "any");
  const [q, setQ] = useState(params.get("q") ?? "");
  const [minBedrooms, setMinBedrooms] = useState(params.get("minBedrooms") ?? "");
  const [minAreaSqft, setMinAreaSqft] = useState(params.get("minAreaSqft") ?? "");
  // Phones: the refine panel opens in a bottom sheet so results start near the top.
  const [refineOpen, setRefineOpen] = useState(false);

  // Sync local state when URL params change (e.g. after category click navigation).
  // Each field resets only when its own URL param changes (adjusting state during render).
  const urlParams = {
    locality: params.get("locality"),
    type: typeFromUrl,
    q: params.get("q"),
    minBedrooms: params.get("minBedrooms"),
    minAreaSqft: params.get("minAreaSqft"),
  };
  const [prevUrlParams, setPrevUrlParams] = useState(urlParams);
  if (
    prevUrlParams.locality !== urlParams.locality ||
    prevUrlParams.type !== urlParams.type ||
    prevUrlParams.q !== urlParams.q ||
    prevUrlParams.minBedrooms !== urlParams.minBedrooms ||
    prevUrlParams.minAreaSqft !== urlParams.minAreaSqft
  ) {
    if (prevUrlParams.locality !== urlParams.locality) setLocality(urlParams.locality ?? "any");
    if (prevUrlParams.type !== urlParams.type) setType(urlParams.type || "any");
    if (prevUrlParams.q !== urlParams.q) setQ(urlParams.q ?? "");
    if (prevUrlParams.minBedrooms !== urlParams.minBedrooms) setMinBedrooms(urlParams.minBedrooms ?? "");
    if (prevUrlParams.minAreaSqft !== urlParams.minAreaSqft) setMinAreaSqft(urlParams.minAreaSqft ?? "");
    setPrevUrlParams(urlParams);
  }

  const activeCategory = detectActiveCategory(purposeFromUrl, typeFromUrl);

  const featuredLocalities = useMemo(
    () =>
      [...localities]
        .filter((l) => l.isFeatured)
        .sort((a, b) => a.name.localeCompare(b.name)),
    [localities]
  );
  const otherLocalities = useMemo(
    () =>
      [...localities]
        .filter((l) => !l.isFeatured)
        .sort((a, b) => a.name.localeCompare(b.name)),
    [localities]
  );

  const appliedCount = useMemo(() => {
    let c = 0;
    if (locality !== "any") c += 1;
    if (type !== "any" && type !== typeFromUrl) c += 1;
    if (q.trim()) c += 1;
    if (minBedrooms.trim()) c += 1;
    if (minAreaSqft.trim()) c += 1;
    return c;
  }, [locality, type, q, minBedrooms, minAreaSqft, typeFromUrl]);

  /** Instant navigate on category click — no "Apply" needed */
  function selectCategory(cat: (typeof CATEGORIES)[number]) {
    const next = new URLSearchParams();
    if (cat.purpose) next.set("purpose", cat.purpose);
    if (cat.type) next.set("type", cat.type);
    // Preserve locality if set
    if (locality !== "any") next.set("locality", locality);
    if (q.trim()) next.set("q", q.trim());
    router.push(`${pathname}?${next.toString()}`);
  }

  function apply() {
    const next = new URLSearchParams(params.toString());
    if (locality === "any") next.delete("locality");
    else next.set("locality", locality);
    if (type === "any") next.delete("type");
    else next.set("type", type);
    if (!q.trim()) next.delete("q");
    else next.set("q", q.trim());
    if (!minBedrooms.trim()) next.delete("minBedrooms");
    else next.set("minBedrooms", minBedrooms.trim());
    if (!minAreaSqft.trim()) next.delete("minAreaSqft");
    else next.set("minAreaSqft", minAreaSqft.trim());
    next.delete("page");
    router.push(`${pathname}?${next.toString()}`);
  }

  function reset() {
    router.push(pathname);
    setLocality("any");
    setType("any");
    setQ("");
    setMinBedrooms("");
    setMinAreaSqft("");
  }

  const chip = (on: boolean) =>
    cn(
      "border px-3 py-2 text-[11px] tracking-[0.08em] transition-colors",
      on ? "border-ink bg-ink text-ivory" : "border-border bg-transparent text-muted-foreground hover:border-gold hover:text-foreground",
    );

  const panel = (
    <>
      <div className="mt-10 flex items-baseline justify-between">
        <h2 className="text-[1.6rem] font-normal leading-none">
          Refine{appliedCount > 0 && <span className="numeral ml-2 text-lg">({appliedCount})</span>}
        </h2>
        <button type="button" onClick={reset} className="link-lux">
          Reset
        </button>
      </div>
      <div className="gold-rule-left mt-4" />

      <div className="mt-8 grid gap-8">
        <div>
          <FilterLabel>Neighbourhood</FilterLabel>
          <Select value={locality} onValueChange={setLocality}>
            <SelectTrigger className="mt-3 w-full">
              <SelectValue placeholder="Any locality" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="any">Any locality</SelectItem>
              {featuredLocalities.length > 0 ? (
                <SelectGroup>
                  <SelectLabel className={popularLocalitySectionLabelClass}>Popular localities</SelectLabel>
                  {featuredLocalities.map((l) => (
                    <SelectItem key={l.id} value={l.slug} className={popularLocalityItemClass}>
                      {l.name}
                    </SelectItem>
                  ))}
                </SelectGroup>
              ) : null}
              {featuredLocalities.length > 0 && otherLocalities.length > 0 ? <SelectSeparator /> : null}
              {otherLocalities.length > 0 ? (
                <SelectGroup>
                  {featuredLocalities.length > 0 ? (
                    <SelectLabel className="text-[10px] font-semibold uppercase tracking-[0.24em] text-muted-foreground">
                      All areas
                    </SelectLabel>
                  ) : null}
                  {otherLocalities.map((l) => (
                    <SelectItem key={l.id} value={l.slug}>
                      {l.name}
                    </SelectItem>
                  ))}
                </SelectGroup>
              ) : null}
            </SelectContent>
          </Select>
        </div>

        {activeCategory !== "plots" && (
          <div>
            <FilterLabel>Category</FilterLabel>
            <div className="mt-3 flex flex-wrap gap-2">
              <button type="button" onClick={() => setType("any")} aria-pressed={type === "any"} className={chip(type === "any")}>
                All
              </button>
              {propertyTypes.map((t) => (
                <button key={t.id} type="button" onClick={() => setType(t.slug)} aria-pressed={type === t.slug} className={chip(type === t.slug)}>
                  {t.name}
                </button>
              ))}
            </div>
          </div>
        )}

        {(type === "residential" || activeCategory === "buy") && (
          <div>
            <FilterLabel>Bedrooms</FilterLabel>
            <div className="mt-3 grid grid-cols-5 border-l border-t border-border">
              {["", "1", "2", "3", "4"].map((v) => (
                <button
                  key={v}
                  type="button"
                  onClick={() => setMinBedrooms(v)}
                  aria-pressed={minBedrooms === v}
                  className={cn(
                    "border-b border-r border-border py-2.5 font-display text-lg leading-none transition-colors",
                    minBedrooms === v ? "bg-ink text-ivory" : "text-muted-foreground hover:bg-muted hover:text-foreground",
                  )}
                >
                  {v ? `${v}+` : <span className="font-sans text-[10px] uppercase tracking-[0.2em]">Any</span>}
                </button>
              ))}
            </div>
          </div>
        )}

        {(type === "commercial" || type === "land" || type === "agricultural-land" || activeCategory === "plots") && (
          <div>
            <FilterLabel>Minimum area (sq ft)</FilterLabel>
            <Input
              className="mt-3"
              inputMode="numeric"
              value={minAreaSqft}
              onChange={(e) => setMinAreaSqft(e.target.value)}
              placeholder="e.g. 1000"
            />
          </div>
        )}

        <div>
          <FilterLabel>Keywords</FilterLabel>
          <Input
            className="mt-3"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && apply()}
            placeholder="Sea view, near Kadri Park…"
          />
        </div>

        <button
          type="button"
          onClick={() => {
            apply();
            setRefineOpen(false);
          }}
          className="btn-lux w-full"
        >
          Show results
        </button>
      </div>
    </>
  );

  return (
    <div>
      {/* Intent tabs: instant navigation */}
      <FilterLabel>I am looking to</FilterLabel>
      <div className="mt-3 flex gap-6 border-b border-border">
        {CATEGORIES.map((cat) => {
          const active = activeCategory === cat.key;
          return (
            <button
              key={cat.key}
              type="button"
              onClick={() => selectCategory(cat)}
              aria-pressed={active}
              className={cn(
                "-mb-px border-b pb-3 text-[11px] font-semibold uppercase tracking-[0.22em] transition-colors",
                active ? "border-gold text-foreground" : "border-transparent text-muted-foreground hover:text-foreground",
              )}
            >
              {cat.label}
            </button>
          );
        })}
      </div>

      <button
        type="button"
        onClick={() => setRefineOpen(true)}
        aria-haspopup="dialog"
        aria-expanded={refineOpen}
        className="mt-4 flex w-full items-center justify-between border border-border bg-card px-4 py-3.5 text-[11px] font-semibold uppercase tracking-[0.24em] text-foreground transition-colors hover:border-gold lg:hidden"
      >
        <span className="inline-flex items-center gap-3">
          <SlidersHorizontal className="size-4 text-primary" strokeWidth={1.5} />
          Filters
          {appliedCount > 0 && (
            <span className="inline-flex size-5 items-center justify-center bg-ink text-[10px] tracking-normal text-ivory">{appliedCount}</span>
          )}
        </span>
        <span className="text-muted-foreground">
          {appliedCount > 0 ? `${appliedCount} applied` : "Refine"}
        </span>
      </button>

      {/* Desktop: inline panel. Phones: the same panel in a bottom sheet. */}
      <div className="hidden lg:block">{panel}</div>
      <Sheet open={refineOpen} onOpenChange={setRefineOpen}>
        <SheetContent side="bottom" className="max-h-[88dvh] overflow-y-auto rounded-none px-6 pb-8 pt-2 lg:hidden">
          <SheetHeader className="sr-only">
            <SheetTitle>Filters</SheetTitle>
            <SheetDescription>Refine the listings by neighbourhood, category, bedrooms, area and keywords.</SheetDescription>
          </SheetHeader>
          {panel}
        </SheetContent>
      </Sheet>
    </div>
  );
}

function FilterLabel({ children }: { children: React.ReactNode }) {
  return (
    <div className="text-[10px] font-semibold uppercase tracking-[0.28em] text-muted-foreground">
      {children}
    </div>
  );
}
