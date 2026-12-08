"use client";

import { useEffect, useState } from "react";
import { apiFetch, getApiErrorMessage } from "@/lib/api";
import { formatCompactINR } from "@/lib/format";
import { cn } from "@/lib/utils";

export type PriceInsight = {
  propertyId: number;
  purpose: string;
  scope: "locality" | "city";
  comparableCount: number;
  yourPerSqft: number | null;
  yourPrice: number | null;
  areaSqft: number | null;
  medianPerSqft: number | null;
  lowPerSqft: number | null;
  highPerSqft: number | null;
  suggestedLow: number | null;
  suggestedHigh: number | null;
  verdict: "below" | "in_range" | "above" | "not_enough_data";
};

function perSqft(v: number | null | undefined) {
  if (v == null) return "—";
  const n = v >= 100 ? Math.round(v).toLocaleString("en-IN") : v.toLocaleString("en-IN", { maximumFractionDigits: 1 });
  return `₹${n}`;
}

const verdictCopy: Record<PriceInsight["verdict"], { label: string; tone: string }> = {
  below: { label: "Below the usual range", tone: "border-sky-300 text-sky-800" },
  in_range: { label: "Within the usual range", tone: "border-gold/60 text-primary" },
  above: { label: "Above the usual range", tone: "border-amber-400 text-amber-800" },
  not_enough_data: { label: "Not enough data", tone: "border-border text-muted-foreground" },
};

/**
 * Where an owner's asking price sits against comparable live listings
 * (same purpose and property type; same locality first, else city-wide).
 */
export function PriceCheck({
  propertyId,
  token,
  locality,
  compact = false,
}: {
  propertyId: number;
  token: string | null | undefined;
  locality?: string | null;
  compact?: boolean;
}) {
  const key = token ? `${token}|${propertyId}` : null;
  const [result, setResult] = useState<{ key: string; data: PriceInsight | null; error: string | null } | null>(null);
  const ready = key !== null && result?.key === key;
  const loading = key !== null && !ready;
  const data = ready ? result.data : null;
  const error = ready ? result.error : null;

  useEffect(() => {
    if (!key || !token) return;
    let alive = true;
    apiFetch<PriceInsight>(`/api/seller/properties/${propertyId}/price-insight`, { token })
      .then((d) => {
        if (alive) setResult({ key, data: d, error: null });
      })
      .catch((e: unknown) => {
        if (alive) setResult({ key, data: null, error: getApiErrorMessage(e, "Could not load the price check.") });
      });
    return () => {
      alive = false;
    };
  }, [key, token, propertyId]);

  if (!token) return null;
  if (loading) return <p className="py-3 text-sm text-muted-foreground">Checking similar listings…</p>;
  if (error || !data) return <p className="py-3 text-sm text-destructive">{error ?? "Could not load the price check."}</p>;

  const isRent = String(data.purpose).toLowerCase() === "rent";
  const where = data.scope === "locality" && locality ? `in ${locality}` : "across Mangalore";
  const unit = isRent ? "per sq ft per month" : "per sq ft";
  const v = verdictCopy[data.verdict];
  const comparables = `${data.comparableCount} comparable live ${data.comparableCount === 1 ? "listing" : "listings"}`;

  if (data.verdict === "not_enough_data") {
    const noArea = data.comparableCount >= 3 && data.yourPerSqft == null;
    return (
      <div className={cn("text-sm", compact ? "py-2" : "py-3")}>
        <span className={cn("inline-block border px-1.5 py-px text-[9px] font-semibold uppercase tracking-[0.2em]", v.tone)}>{v.label}</span>
        <p className="mt-2 text-muted-foreground">
          {noArea
            ? "Add the built-up area to this listing so we can compare its price per sq ft."
            : `There are only ${data.comparableCount} similar live ${data.comparableCount === 1 ? "listing" : "listings"} ${where} right now, so we can't judge your price fairly yet. We need at least 3.`}
        </p>
        {noArea && data.lowPerSqft != null && (
          <p className="mt-1 text-xs text-muted-foreground">
            For reference, the middle half ask {perSqft(data.lowPerSqft)}–{perSqft(data.highPerSqft)} {unit} {where}.
          </p>
        )}
      </div>
    );
  }

  // Position of the owner's price on a bar that spans a little beyond the usual range.
  const low = data.lowPerSqft ?? 0;
  const high = data.highPerSqft ?? 0;
  const mine = data.yourPerSqft ?? 0;
  const span = Math.max(high - low, high * 0.1, 1);
  const min = Math.min(low - span * 0.5, mine);
  const max = Math.max(high + span * 0.5, mine);
  const pct = (x: number) => `${(((x - min) / (max - min || 1)) * 100).toFixed(1)}%`;

  return (
    <div className={cn("text-sm", compact ? "py-2" : "py-3")}>
      <div className="flex flex-wrap items-center gap-2">
        <span className={cn("inline-block border px-1.5 py-px text-[9px] font-semibold uppercase tracking-[0.2em]", v.tone)}>{v.label}</span>
        <span className="text-xs text-muted-foreground">Based on {comparables} {where}</span>
      </div>

      <div className="relative mt-4 h-2 bg-muted" aria-hidden>
        <span className="absolute inset-y-0 bg-gold/40" style={{ left: pct(low), width: `calc(${pct(high)} - ${pct(low)})` }} />
        <span className="absolute -top-1 h-4 w-px bg-foreground/50" style={{ left: pct(data.medianPerSqft ?? low) }} />
        <span
          className="absolute -top-1.5 h-5 w-1.5 -translate-x-1/2 bg-ink ring-2 ring-background"
          style={{ left: pct(mine) }}
          title={`Your price: ${perSqft(mine)} ${unit}`}
        />
      </div>
      <div className="mt-1.5 flex justify-between text-[10.5px] tabular-nums text-muted-foreground">
        <span>{perSqft(low)}</span>
        <span>median {perSqft(data.medianPerSqft)}</span>
        <span>{perSqft(high)}</span>
      </div>

      <p className="mt-3 text-muted-foreground">
        Your price works out to <span className="font-medium text-foreground">{perSqft(mine)}</span> {unit}. The middle half of similar listings ask{" "}
        {perSqft(low)}–{perSqft(high)}.
      </p>
      {data.suggestedLow != null && data.suggestedHigh != null && (
        <p className="mt-1 text-muted-foreground">
          For {data.areaSqft?.toLocaleString("en-IN")} sq ft that suggests{" "}
          <span className="font-medium text-foreground">
            {formatCompactINR(data.suggestedLow)}–{formatCompactINR(data.suggestedHigh)}
          </span>
          {isRent ? " a month" : ""}.
        </p>
      )}
      {!compact && (
        <p className="mt-2 text-xs text-muted-foreground">
          A guide from asking prices on RohanReality, not a valuation. Floor, view, age and furnishing can justify a different price.
        </p>
      )}
    </div>
  );
}
