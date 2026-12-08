"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { PanelLabel } from "@/components/app/panel-hero";
import { STAGES, StageBadge } from "@/components/admin/lead-pipeline";
import { SLOT_LABEL, type Lead } from "@/components/sales/lead-types";
import { apiFetch, getApiErrorMessage } from "@/lib/api";
import { formatCalendarDate, formatCompactINR, formatDate } from "@/lib/format";
import type { PageResponse } from "@/lib/page-response";
import { buildWhatsAppURL } from "@/lib/whatsapp";
import { useAccessToken } from "@/lib/use-access-token";
import { MessageCircle, Phone } from "lucide-react";

const VIEWS = [
  { key: "open", label: "Open" },
  { key: "new", label: "Not contacted" },
  { key: "due", label: "Follow-ups due" },
  { key: "visits", label: "Visits" },
  { key: "all", label: "All" },
] as const;

export default function SalesLeadsPage() {
  const token = useAccessToken();
  const router = useRouter();
  const pathname = usePathname();
  const sp = useSearchParams();
  const view = sp.get("view") ?? "open";
  const stage = sp.get("stage") ?? "";
  const q = sp.get("q") ?? "";
  const page = Math.max(0, Number(sp.get("page") ?? 0) || 0);

  const [rows, setRows] = useState<Lead[]>([]);
  const [total, setTotal] = useState(0);
  const [pages, setPages] = useState(0);
  const key = `${view}|${stage}|${q}|${page}`;
  const [loadedKey, setLoadedKey] = useState<string | null>(null);
  const loading = loadedKey !== key;
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!token) return;
    let alive = true;
    const params = new URLSearchParams({ view, page: String(page), size: "20" });
    if (stage) params.set("stage", stage);
    if (q) params.set("q", q);
    apiFetch<PageResponse<Lead>>(`/api/sales/leads?${params}`, { token })
      .then((r) => {
        if (!alive) return;
        setRows(r.content ?? []);
        setTotal(r.totalElements ?? 0);
        setPages(r.totalPages ?? 0);
        setError(null);
      })
      .catch((e) => alive && setError(getApiErrorMessage(e, "Could not load leads.")))
      .finally(() => alive && setLoadedKey(key));
    return () => {
      alive = false;
    };
  }, [token, view, stage, q, page, key]);

  function setParam(next: Record<string, string | null>) {
    const p = new URLSearchParams(sp.toString());
    for (const [k, v] of Object.entries(next)) {
      if (v == null || v === "") p.delete(k);
      else p.set(k, v);
    }
    if (!("page" in next)) p.delete("page");
    router.push(`${pathname}?${p}`);
  }

  return (
    <div className="space-y-8">
      <div>
        <p className="text-[10.5px] font-semibold uppercase tracking-[0.3em] text-gold">Sales</p>
        <h1 className="mt-2 text-3xl font-light tracking-tight">My leads</h1>
        <p className="mt-2 max-w-2xl text-sm text-muted-foreground">
          Buyers the admin has passed to you. Open a lead to call or WhatsApp, log what happened and set the next follow-up.
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {VIEWS.map((v) => (
          <button
            key={v.key}
            type="button"
            onClick={() => setParam({ view: v.key })}
            className={`border px-3.5 py-2 text-[11px] font-semibold uppercase tracking-[0.18em] transition-colors ${
              view === v.key ? "border-ink bg-ink text-ivory" : "border-border text-muted-foreground hover:border-gold hover:text-foreground"
            }`}
          >
            {v.label}
          </button>
        ))}
        <label className="ml-auto flex items-center gap-2 text-xs text-muted-foreground">
          Stage
          <select
            value={stage}
            onChange={(e) => setParam({ stage: e.target.value })}
            className="h-9 border border-border bg-background px-2 text-sm text-foreground"
          >
            <option value="">Any</option>
            {STAGES.map((s) => (
              <option key={s.key} value={s.key}>
                {s.label}
              </option>
            ))}
          </select>
        </label>
      </div>

      {q && (
        <p className="text-sm text-muted-foreground">
          Search: <span className="text-foreground">“{q}”</span>{" "}
          <button type="button" className="link-lux ml-2" onClick={() => setParam({ q: null })}>
            Clear
          </button>
        </p>
      )}

      {error && <div className="border border-destructive/40 bg-destructive/5 p-4 text-sm text-destructive">{error}</div>}

      <section>
        <PanelLabel>{loading ? "Loading…" : `${total} ${total === 1 ? "lead" : "leads"}`}</PanelLabel>
        {!loading && rows.length === 0 ? (
          <div className="border border-dashed border-border px-6 py-14 text-center">
            <p className="text-xl font-light">Nothing here</p>
            <p className="mx-auto mt-2 max-w-sm text-sm text-muted-foreground">
              {view === "due"
                ? "No follow-ups are due. Nice work."
                : view === "new"
                  ? "Every lead has had a first reply."
                  : "When the admin assigns a lead to you it appears here, and you get a notification."}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-sm">
              <thead>
                <tr className="border-b border-border text-left text-[10px] uppercase tracking-[0.22em] text-muted-foreground">
                  <th className="py-3 pr-4 font-semibold">Buyer</th>
                  <th className="py-3 pr-4 font-semibold">Property</th>
                  <th className="py-3 pr-4 font-semibold">Stage</th>
                  <th className="py-3 pr-4 font-semibold">Next step</th>
                  <th className="py-3 pr-4 font-semibold">Came in</th>
                  <th className="py-3 font-semibold">
                    <span className="sr-only">Contact</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {rows.map((l) => (
                  <tr key={l.id} className="border-b border-border align-top transition-colors hover:bg-card">
                    <td className="py-4 pr-4">
                      <Link href={`/sales/leads/${l.id}`} className="font-medium hover:text-primary">
                        {l.buyerName ?? "Buyer"}
                      </Link>
                      <div className="text-xs text-muted-foreground">#{l.id} · {l.buyerPhone ?? "no phone"}</div>
                    </td>
                    <td className="max-w-[260px] py-4 pr-4">
                      <div className="truncate">{l.propertyTitle ?? "—"}</div>
                      {l.propertyPrice ? (
                        <div className="text-xs text-muted-foreground">{formatCompactINR(Number(l.propertyPrice))}</div>
                      ) : null}
                    </td>
                    <td className="py-4 pr-4">
                      <StageBadge stage={l.stage} />
                      {!l.firstContactedAt && <div className="mt-1 text-[11px] font-semibold text-rose-600">Not contacted</div>}
                    </td>
                    <td className="py-4 pr-4 text-xs">
                      {l.visitDate && l.stage !== "WON" && l.stage !== "LOST" ? (
                        <div>
                          Visit {formatCalendarDate(l.visitDate, { weekday: true })}
                          {l.visitSlot ? ` · ${SLOT_LABEL[l.visitSlot] ?? l.visitSlot}` : ""}
                        </div>
                      ) : null}
                      {l.followUpOn ? (
                        <div className={l.overdue || l.dueToday ? "font-semibold text-rose-600" : "text-muted-foreground"}>
                          {l.overdue ? "Overdue · " : l.dueToday ? "Due today · " : "Follow up · "}
                          {formatCalendarDate(l.followUpOn)}
                        </div>
                      ) : l.stage !== "WON" && l.stage !== "LOST" ? (
                        <div className="text-muted-foreground">No follow-up set</div>
                      ) : null}
                    </td>
                    <td className="py-4 pr-4 text-xs text-muted-foreground">{formatDate(l.createdAt)}</td>
                    <td className="py-4">
                      <div className="flex justify-end gap-2">
                        {l.buyerPhone && (
                          <>
                            <a
                              href={`tel:${l.buyerPhone}`}
                              className="inline-flex size-9 items-center justify-center border border-border hover:border-gold"
                              aria-label={`Call ${l.buyerName ?? "buyer"}`}
                            >
                              <Phone className="size-4" />
                            </a>
                            <a
                              href={buildWhatsAppURL(l.buyerPhone, "")}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex size-9 items-center justify-center border border-border hover:border-gold"
                              aria-label={`WhatsApp ${l.buyerName ?? "buyer"}`}
                            >
                              <MessageCircle className="size-4" />
                            </a>
                          </>
                        )}
                        <Link href={`/sales/leads/${l.id}`} className="btn-lux-outline px-3 py-2 text-[10px]">
                          Open
                        </Link>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {pages > 1 && (
          <div className="mt-6 flex items-center justify-center gap-3 text-sm">
            <button
              type="button"
              disabled={page === 0}
              onClick={() => setParam({ page: String(page - 1) })}
              className="border border-border px-3 py-1.5 disabled:opacity-40"
            >
              Previous
            </button>
            <span className="text-muted-foreground">
              Page {page + 1} of {pages}
            </span>
            <button
              type="button"
              disabled={page + 1 >= pages}
              onClick={() => setParam({ page: String(page + 1) })}
              className="border border-border px-3 py-1.5 disabled:opacity-40"
            >
              Next
            </button>
          </div>
        )}
      </section>
    </div>
  );
}
