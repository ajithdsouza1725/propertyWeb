"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { PanelLabel } from "@/components/app/panel-hero";
import { StageBadge } from "@/components/admin/lead-pipeline";
import { SLOT_LABEL, type Lead } from "@/components/sales/lead-types";
import { apiFetch, getApiErrorMessage } from "@/lib/api";
import { formatCalendarDate } from "@/lib/format";
import type { PageResponse } from "@/lib/page-response";
import { useAccessToken } from "@/lib/use-access-token";

const SLOT_ORDER: Record<string, number> = { morning: 0, afternoon: 1, evening: 2 };

export default function SalesVisitsPage() {
  const token = useAccessToken();
  const [rows, setRows] = useState<Lead[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!token) return;
    apiFetch<PageResponse<Lead>>("/api/sales/leads?view=visits&size=50", { token })
      .then((r) => {
        setRows(r.content ?? []);
        setError(null);
      })
      .catch((e) => setError(getApiErrorMessage(e, "Could not load visits.")))
      .finally(() => setLoading(false));
  }, [token]);

  const byDay = useMemo(() => {
    const m = new Map<string, Lead[]>();
    for (const l of rows) {
      if (!l.visitDate) continue;
      m.set(l.visitDate, [...(m.get(l.visitDate) ?? []), l]);
    }
    for (const list of m.values()) {
      list.sort((a, b) => (SLOT_ORDER[a.visitSlot ?? ""] ?? 3) - (SLOT_ORDER[b.visitSlot ?? ""] ?? 3));
    }
    return [...m.entries()].sort(([a], [b]) => a.localeCompare(b));
  }, [rows]);

  return (
    <div className="space-y-8">
      <div>
        <p className="text-[10.5px] font-semibold uppercase tracking-[0.3em] text-gold">Sales</p>
        <h1 className="mt-2 text-3xl font-light tracking-tight">Site visits</h1>
        <p className="mt-2 max-w-2xl text-sm text-muted-foreground">
          Upcoming visits on your open leads. Confirm each one the day before on WhatsApp, and log how it went afterwards.
        </p>
      </div>
      {error && <div className="border border-destructive/40 bg-destructive/5 p-4 text-sm text-destructive">{error}</div>}
      {loading ? (
        <p className="py-16 text-center text-sm text-muted-foreground">Loading…</p>
      ) : byDay.length === 0 ? (
        <div className="border border-dashed border-border px-6 py-14 text-center">
          <p className="text-xl font-light">No visits booked</p>
          <p className="mx-auto mt-2 max-w-sm text-sm text-muted-foreground">
            Buyers can book a visit on any listing, and you can set one on a lead. Booked visits show here by day.
          </p>
        </div>
      ) : (
        byDay.map(([day, list]) => (
          <section key={day}>
            <PanelLabel>{formatCalendarDate(day, { weekday: true })}</PanelLabel>
            <ul>
              {list.map((l) => (
                <li key={l.id}>
                  <Link href={`/sales/leads/${l.id}`} className="flex flex-wrap items-center gap-4 border-b border-border py-4 hover:bg-card">
                    <span className="w-24 shrink-0 text-[10.5px] font-semibold uppercase tracking-[0.2em] text-gold">
                      {l.visitSlot ? SLOT_LABEL[l.visitSlot] ?? l.visitSlot : "Any time"}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="text-[15px]">{l.buyerName ?? "Buyer"} · <span className="text-muted-foreground">{l.buyerPhone}</span></div>
                      <div className="truncate text-xs text-muted-foreground">{l.propertyTitle}</div>
                    </div>
                    <StageBadge stage={l.stage} />
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ))
      )}
    </div>
  );
}
