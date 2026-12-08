"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { apiFetch, getApiErrorMessage } from "@/lib/api";
import { describeSearch } from "@/components/account/search-describe";
import { BellOff, BellRing, Trash2 } from "lucide-react";

export type SavedSearch = { id: number; name: string; query: string; alerts: boolean; createdAt?: string };

/** Buyer's saved searches with alert on/off and delete. */
export function SavedSearches({ token }: { token: string | null }) {
  const [rows, setRows] = useState<SavedSearch[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(() => {
    if (!token) return;
    apiFetch<SavedSearch[]>("/api/account/saved-searches", { token })
      .then((r) => {
        setRows(r);
        setError(null);
      })
      .catch((e) => {
        setRows([]);
        setError(getApiErrorMessage(e, "Could not load saved searches."));
      });
  }, [token]);

  useEffect(load, [load]);

  async function toggle(s: SavedSearch) {
    try {
      await apiFetch(`/api/account/saved-searches/${s.id}`, { token, method: "POST", body: { alerts: !s.alerts } });
      load();
    } catch (e) {
      setError(getApiErrorMessage(e, "Could not update."));
    }
  }

  async function remove(s: SavedSearch) {
    try {
      await apiFetch(`/api/account/saved-searches/${s.id}`, { token, method: "DELETE" });
      load();
    } catch (e) {
      setError(getApiErrorMessage(e, "Could not delete."));
    }
  }

  if (rows == null) return <p className="py-8 text-center text-sm text-muted-foreground">Loading…</p>;

  return (
    <div className="space-y-3">
      {error && <div className="rounded-xl border border-destructive/30 bg-destructive/5 p-3 text-sm">{error}</div>}
      {rows.length === 0 ? (
        <Card className="border-muted/60">
          <CardContent className="p-8 text-center text-sm text-muted-foreground">
            No saved searches yet. On{" "}
            <Link href="/listings" className="link-lux">
              the listings page
            </Link>
            , pick an area, budget or type and tap “Save this search”. We will tell you when a new home matches.
          </CardContent>
        </Card>
      ) : (
        rows.map((s) => (
          <Card key={s.id} className="border-muted/60">
            <CardContent className="flex flex-wrap items-center gap-4 p-4">
              <div className="min-w-0 flex-1">
                <div className="font-medium">{s.name}</div>
                <div className="mt-0.5 text-xs text-muted-foreground">{describeSearch(s.query)}</div>
                <div className="mt-1 text-xs">
                  {s.alerts ? (
                    <span className="text-emerald-700">Alerts on · we check for new matches every hour</span>
                  ) : (
                    <span className="text-muted-foreground">Alerts off</span>
                  )}
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Button variant="outline" size="sm" asChild>
                  <Link href={`/listings?${s.query}`}>See matches</Link>
                </Button>
                <Button variant="ghost" size="sm" onClick={() => void toggle(s)} aria-label={s.alerts ? "Turn alerts off" : "Turn alerts on"}>
                  {s.alerts ? <BellOff className="size-4" /> : <BellRing className="size-4" />}
                </Button>
                <Button variant="ghost" size="sm" onClick={() => void remove(s)} aria-label={`Delete ${s.name}`}>
                  <Trash2 className="size-4" />
                </Button>
              </div>
            </CardContent>
          </Card>
        ))
      )}
    </div>
  );
}
