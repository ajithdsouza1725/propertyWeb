"use client";

import Link from "next/link";
import { useState } from "react";
import { apiFetch, getApiErrorMessage } from "@/lib/api";
import { defaultSearchName } from "@/components/account/search-describe";
import { useAuth } from "@/lib/use-access-token";
import { BellRing, Check } from "lucide-react";

const KEYS = ["purpose", "locality", "type", "q", "budget", "minBedrooms", "minAreaSqft"];

/**
 * "Save this search" on the listings page. Buyers get an alert when a new listing
 * matches. Visitors who are not signed in are asked to sign in first.
 */
export function SaveSearchButton({
  params,
  priceRange,
}: {
  params: Record<string, string | undefined>;
  /** Budget turned into rupees, so the server can match it without the budget table. */
  priceRange?: { minPrice?: number | null; maxPrice?: number | null };
}) {
  const { user, loading } = useAuth();
  const [state, setState] = useState<"idle" | "saving" | "saved">("idle");
  const [error, setError] = useState<string | null>(null);

  const q = new URLSearchParams();
  for (const k of KEYS) {
    const v = params[k];
    if (v) q.set(k, v);
  }
  if (priceRange?.minPrice != null) q.set("minPrice", String(priceRange.minPrice));
  if (priceRange?.maxPrice != null) q.set("maxPrice", String(priceRange.maxPrice));
  const query = q.toString();
  if (!query || loading) return null;

  const role = (user?.role ?? "").toLowerCase();
  const back = `/listings?${query}`;

  if (!user) {
    return (
      <Link
        href={`/login?redirect=${encodeURIComponent(back)}`}
        className="inline-flex items-center gap-2 text-[10.5px] font-semibold uppercase tracking-[0.24em] text-muted-foreground hover:text-primary"
      >
        <BellRing className="size-3.5" /> Sign in to get alerts for this search
      </Link>
    );
  }
  if (role !== "buyer") return null;

  async function save() {
    setState("saving");
    setError(null);
    try {
      await apiFetch("/api/account/saved-searches", {
        method: "POST",
        body: { name: defaultSearchName(query), query, alerts: true },
      });
      setState("saved");
    } catch (e) {
      setError(getApiErrorMessage(e, "Could not save this search."));
      setState("idle");
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-3">
      {state === "saved" ? (
        <span className="inline-flex items-center gap-2 text-[10.5px] font-semibold uppercase tracking-[0.24em] text-primary">
          <Check className="size-3.5" /> Saved · we will alert you ·{" "}
          <Link href="/account?tab=searches" className="link-lux normal-case tracking-normal">
            Manage
          </Link>
        </span>
      ) : (
        <button
          type="button"
          onClick={() => void save()}
          disabled={state === "saving"}
          className="inline-flex items-center gap-2 border border-gold/60 px-4 py-2 text-[10.5px] font-semibold uppercase tracking-[0.24em] transition-colors hover:bg-gold hover:text-ink disabled:opacity-60"
        >
          <BellRing className="size-3.5" /> {state === "saving" ? "Saving…" : "Save this search"}
        </button>
      )}
      {error && <span className="text-xs text-destructive">{error}</span>}
    </div>
  );
}
