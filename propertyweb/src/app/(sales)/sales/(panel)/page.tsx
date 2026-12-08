"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { PanelHero, PanelLabel, greeting } from "@/components/app/panel-hero";
import { PushToggle } from "@/components/pwa/push-toggle";
import { StageBadge } from "@/components/admin/lead-pipeline";
import { formatHours, SLOT_LABEL, type Lead, type SalesSummary } from "@/components/sales/lead-types";
import { apiFetch, getApiErrorMessage } from "@/lib/api";
import { formatCalendarDate, formatCompactINR, formatDate } from "@/lib/format";
import type { PageResponse } from "@/lib/page-response";
import { useAccessToken, useAuth } from "@/lib/use-access-token";

function LeadRow({ lead, meta }: { lead: Lead; meta: React.ReactNode }) {
  return (
    <li>
      <Link
        href={`/sales/leads/${lead.id}`}
        className="group flex items-start gap-4 border-b border-border py-4 transition-colors hover:bg-card"
      >
        <span className="mt-1 text-[11px] tabular-nums text-gold">#{lead.id}</span>
        <div className="min-w-0 flex-1">
          <div className="truncate text-[15px]">{lead.buyerName ?? "Buyer"}</div>
          <div className="mt-0.5 truncate text-xs text-muted-foreground">{lead.propertyTitle ?? "Property enquiry"}</div>
          <div className="mt-1.5 flex flex-wrap items-center gap-2">
            <StageBadge stage={lead.stage} />
            {meta}
          </div>
        </div>
        <span className="shrink-0 text-[10.5px] uppercase tracking-[0.18em] text-muted-foreground group-hover:text-primary">
          Open
        </span>
      </Link>
    </li>
  );
}

export default function SalesTodayPage() {
  const token = useAccessToken();
  const { user: me } = useAuth();
  const [summary, setSummary] = useState<SalesSummary | null>(null);
  const [due, setDue] = useState<Lead[]>([]);
  const [visits, setVisits] = useState<Lead[]>([]);
  const [fresh, setFresh] = useState<Lead[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!token) return;
    let alive = true;
    Promise.all([
      apiFetch<SalesSummary>("/api/sales/summary", { token }),
      apiFetch<PageResponse<Lead>>("/api/sales/leads?view=due&size=8", { token }),
      apiFetch<PageResponse<Lead>>("/api/sales/leads?view=visits&size=8", { token }),
      apiFetch<PageResponse<Lead>>("/api/sales/leads?view=new&size=8", { token }),
    ])
      .then(([s, d, v, n]) => {
        if (!alive) return;
        setSummary(s);
        setDue(d.content ?? []);
        setVisits(v.content ?? []);
        setFresh(n.content ?? []);
        setError(null);
      })
      .catch((e) => alive && setError(getApiErrorMessage(e, "Could not load your leads.")))
      .finally(() => alive && setLoading(false));
    return () => {
      alive = false;
    };
  }, [token]);

  const pad = (v: number | undefined) => (loading || v == null ? "—" : String(v).padStart(2, "0"));
  const team = summary?.scope === "team";

  return (
    <div className="space-y-10">
      <PanelHero
        eyebrow={greeting(typeof me?.fullName === "string" ? me.fullName : null)}
        title={team ? "Team" : "Your"}
        accent="day"
        lead={
          team
            ? "You are viewing the whole team as an admin. Sales staff see only the leads assigned to them."
            : "Call new leads first, then the follow-ups due, then confirm today's visits. The fastest reply usually wins the visit."
        }
        loading={loading}
        actions={
          <>
            <Link href="/sales/leads?view=new" className="btn-lux border-ivory bg-ivory text-ink hover:border-gold hover:bg-gold hover:text-ink">
              Call new leads
            </Link>
            <Link href="/sales/visits" className="btn-lux-outline text-ivory">Site visits</Link>
          </>
        }
        kpis={[
          { label: "Open leads", value: pad(summary?.open), note: "Not won or lost yet", href: "/sales/leads" },
          {
            label: "Follow-ups due",
            value: pad(summary?.due),
            note: summary?.due ? "Today or overdue" : "All caught up",
            href: "/sales/leads?view=due",
          },
          {
            label: "Visits",
            value: pad(summary?.visitsToday),
            note: `today · ${summary?.visitsWeek ?? 0} this week`,
            href: "/sales/visits",
          },
          {
            label: "First reply",
            value: loading ? "—" : formatHours(summary?.replyHours30d),
            note: "Average, last 30 days",
          },
        ]}
      />

      <div className="flex flex-wrap items-center justify-between gap-3 border border-border bg-card px-5 py-4">
        <p className="text-sm text-muted-foreground">Get an alert on this device for new leads, visits and follow-up reminders.</p>
        <PushToggle />
      </div>

      {error && <div className="border border-destructive/40 bg-destructive/5 p-4 text-sm text-destructive">{error}</div>}

      <div className="grid gap-10 lg:grid-cols-3">
        <section>
          <PanelLabel action={<Link href="/sales/leads?view=new" className="link-lux">All</Link>}>Not contacted yet</PanelLabel>
          {loading ? (
            <p className="py-10 text-center text-sm text-muted-foreground">Loading…</p>
          ) : fresh.length === 0 ? (
            <p className="border border-dashed border-border px-6 py-10 text-center text-sm text-muted-foreground">
              Every lead has had a first reply.
            </p>
          ) : (
            <ul>
              {fresh.map((l) => (
                <LeadRow
                  key={l.id}
                  lead={l}
                  meta={<span className="text-[11px] text-muted-foreground">came in {formatDate(l.createdAt)}</span>}
                />
              ))}
            </ul>
          )}
        </section>

        <section>
          <PanelLabel action={<Link href="/sales/leads?view=due" className="link-lux">All</Link>}>Follow-ups due</PanelLabel>
          {loading ? (
            <p className="py-10 text-center text-sm text-muted-foreground">Loading…</p>
          ) : due.length === 0 ? (
            <p className="border border-dashed border-border px-6 py-10 text-center text-sm text-muted-foreground">
              No follow-ups due. Set a follow-up date on every open lead.
            </p>
          ) : (
            <ul>
              {due.map((l) => (
                <LeadRow
                  key={l.id}
                  lead={l}
                  meta={
                    <span className={`text-[11px] ${l.overdue ? "font-semibold text-rose-600" : "text-muted-foreground"}`}>
                      {l.overdue ? "Overdue · " : "Today · "}
                      {formatCalendarDate(l.followUpOn)}
                    </span>
                  }
                />
              ))}
            </ul>
          )}
        </section>

        <section>
          <PanelLabel action={<Link href="/sales/visits" className="link-lux">All</Link>}>Upcoming visits</PanelLabel>
          {loading ? (
            <p className="py-10 text-center text-sm text-muted-foreground">Loading…</p>
          ) : visits.length === 0 ? (
            <p className="border border-dashed border-border px-6 py-10 text-center text-sm text-muted-foreground">
              No site visits booked. Offer one on every serious lead.
            </p>
          ) : (
            <ul>
              {visits.map((l) => (
                <LeadRow
                  key={l.id}
                  lead={l}
                  meta={
                    <span className="text-[11px] text-muted-foreground">
                      {formatCalendarDate(l.visitDate, { weekday: true })}
                      {l.visitSlot ? ` · ${SLOT_LABEL[l.visitSlot] ?? l.visitSlot}` : ""}
                    </span>
                  }
                />
              ))}
            </ul>
          )}
        </section>
      </div>

      {summary && (
        <section>
          <PanelLabel>Pipeline</PanelLabel>
          <div className="grid grid-cols-2 gap-px border border-border bg-border sm:grid-cols-3 lg:grid-cols-6">
            {Object.entries(summary.stages).map(([k, v]) => (
              <Link key={k} href={`/sales/leads?view=all&stage=${k}`} className="bg-background p-5 transition-colors hover:bg-card">
                <StageBadge stage={k} />
                <div className="mt-3 text-3xl font-light tabular-nums">{v}</div>
              </Link>
            ))}
          </div>
          <p className="mt-4 text-sm text-muted-foreground">
            Won {summary.won} {summary.won === 1 ? "deal" : "deals"}
            {summary.winRate != null ? ` · ${summary.winRate}% win rate` : ""}
            {Number(summary.wonValue) > 0 ? ` · ${formatCompactINR(Number(summary.wonValue))} earned` : ""}
          </p>
        </section>
      )}
    </div>
  );
}
