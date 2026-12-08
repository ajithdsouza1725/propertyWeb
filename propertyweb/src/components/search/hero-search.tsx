"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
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
import { usePublicLocalities } from "@/lib/use-public-localities";
import { Search, MapPin, ArrowRight, Home, Key, LandPlot } from "lucide-react";

/* ── Tab config ────────────────────────────────────────
   Buy  = homes/apartments/villas/commercial for purchase
   Rent = rental properties
   Plots = land/plots                                    */
const TABS = [
  {
    key: "buy",
    label: "Buy",
    icon: Home,
    description: "Residences",
  },
  {
    key: "rent",
    label: "Rent",
    icon: Key,
    description: "Leases",
  },
  {
    key: "plots",
    label: "Plots",
    icon: LandPlot,
    description: "Land",
  },
] as const;

type TabKey = (typeof TABS)[number]["key"];

const PLACEHOLDERS: Record<TabKey, string> = {
  buy: "Search apartment, villa, locality...",
  rent: "Search locality, BHK, area...",
  plots: "Search plot, site, locality...",
};

export function HeroSearch() {
  const router = useRouter();
  const { localities } = usePublicLocalities();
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
  const [activeTab, setActiveTab] = useState<TabKey>("buy");
  const [locality, setLocality] = useState<string>("any");
  const [q, setQ] = useState("");

  function handleSearch() {
    const params = new URLSearchParams();

    if (activeTab === "plots") {
      // Plots tab → filter by type=plot, purpose=buy
      params.set("purpose", "buy");
      params.set("type", "plot");
    } else {
      // Buy or Rent → filter by purpose
      params.set("purpose", activeTab);
    }

    if (locality !== "any") params.set("locality", locality);
    if (q.trim()) params.set("q", q.trim());
    router.push(`/listings?${params.toString()}`);
  }

  return (
    <div className="mx-auto max-w-3xl border border-white/25 bg-ivory/95 text-left text-ink shadow-[0_40px_80px_-40px_rgba(0,0,0,0.6)] backdrop-blur-md">
      {/* Tabs: Buy | Rent | Plots */}
      <div role="tablist" className="flex items-end gap-8 border-b border-border px-6 pt-4">
        {TABS.map((t) => {
          const isActive = activeTab === t.key;
          return (
            <button
              key={t.key}
              role="tab"
              aria-selected={isActive}
              onClick={() => setActiveTab(t.key)}
              className={`relative pb-3 text-[11px] font-semibold uppercase tracking-[0.26em] transition-colors ${
                isActive ? "text-ink" : "text-muted-foreground hover:text-ink"
              }`}
            >
              {t.label}
              <span className="ml-2 hidden font-display text-sm normal-case italic tracking-normal text-muted-foreground sm:inline">
                {t.description}
              </span>
              <span
                className={`absolute inset-x-0 -bottom-px h-px bg-gold transition-transform duration-500 origin-left ${
                  isActive ? "scale-x-100" : "scale-x-0"
                }`}
              />
            </button>
          );
        })}
      </div>

      {/* Fields */}
      <div className="flex flex-col sm:flex-row sm:items-stretch">
        <label className="relative flex flex-1 items-center gap-3 border-b border-border px-6 py-2 sm:border-b-0 sm:border-r">
          <Search className="size-4 shrink-0 text-gold" strokeWidth={1.5} />
          <input
            type="text"
            aria-label="Search"
            placeholder={PLACEHOLDERS[activeTab]}
            value={q}
            onChange={(e) => setQ(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && handleSearch()}
            className="h-12 w-full bg-transparent text-sm outline-none placeholder:text-muted-foreground/70"
          />
        </label>

        <div className="relative flex items-center border-b border-border px-4 sm:w-56 sm:border-b-0">
          <MapPin className="pointer-events-none absolute left-6 top-1/2 z-10 size-4 -translate-y-1/2 text-gold" strokeWidth={1.5} />
          <Select value={locality} onValueChange={setLocality}>
            <SelectTrigger className="h-12! w-full rounded-none border-0 bg-transparent pl-9 text-sm shadow-none focus:ring-0 focus-visible:ring-0">
              <SelectValue placeholder="Any locality" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="any">Any locality</SelectItem>
              {featuredLocalities.length > 0 ? (
                <SelectGroup>
                  <SelectLabel className={popularLocalitySectionLabelClass}>Popular</SelectLabel>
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
                    <SelectLabel className="text-[10px] font-semibold uppercase tracking-[0.26em] text-muted-foreground">
                      More areas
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

        <button onClick={handleSearch} className="btn-lux h-auto! min-h-16 sm:px-10!">
          Search
          <ArrowRight className="size-4" strokeWidth={1.5} />
        </button>
      </div>
    </div>
  );
}
