"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { PanelLabel } from "@/components/app/panel-hero";
import { formatHours } from "@/components/sales/lead-types";
import { apiFetch, getApiErrorMessage } from "@/lib/api";
import { formatCalendarDate, formatCompactINR } from "@/lib/format";
import { useAccessToken } from "@/lib/use-access-token";

type Member = {
  id: number;
  fullName: string;
  email?: string | null;
  phone?: string | null;
  status?: string | null;
  open: number;
  due: number;
  won: number;
  wonValue: number;
  lost: number;
  replyHours30d: number | null;
};

type Week = {
  week: string;
  enquiries: number;
  siteVisits: number;
  replyHours: number | null;
  won: number;
  otherLeads: number;
};

type Weekly = {
  weeks: Week[];
  liveByLocality: { locality: string; count: number }[];
  liveTotal: number;
  replyHours30d: number | null;
};

const fieldCls = "h-10 w-full border border-border bg-background px-3 text-sm focus:border-gold focus:outline-none";

type TeamResult =
  | { ok: true; team: Member[]; weekly: Weekly }
  | { ok: false; error: string };

/** Sales team + weekly numbers. Never throws: failures come back as `error`. */
async function fetchTeam(token: string): Promise<TeamResult> {
  try {
    const [team, weekly] = await Promise.all([
      apiFetch<Member[]>("/api/admin/sales-team", { token }),
      apiFetch<Weekly>("/api/admin/weekly-numbers", { token }),
    ]);
    return { ok: true, team, weekly };
  } catch (e) {
    return { ok: false, error: getApiErrorMessage(e, "Could not load the sales team. Restart the API after updating it.") };
  }
}

export default function AdminTeamPage() {
  const token = useAccessToken();
  const [team, setTeam] = useState<Member[]>([]);
  const [weekly, setWeekly] = useState<Weekly | null>(null);
  const [error, setError] = useState<string | null>(null);
  // Loading = first load for this session not finished yet, or a manual reload is running.
  const loadKey = String(token);
  const [loadedKey, setLoadedKey] = useState<string | null>(null);
  const [reloading, setReloading] = useState(false);
  const loading = loadedKey !== loadKey || reloading;

  const [form, setForm] = useState({ fullName: "", email: "", phone: "", password: "" });
  const [saving, setSaving] = useState(false);
  const [formMsg, setFormMsg] = useState<string | null>(null);
  const [formErr, setFormErr] = useState<string | null>(null);

  const applyResult = useCallback((r: TeamResult) => {
    if (r.ok) {
      setTeam(r.team);
      setWeekly(r.weekly);
      setError(null);
    } else {
      setError(r.error);
    }
  }, []);

  /** Manual reload (after adding a member). */
  const load = useCallback(async () => {
    if (!token) return;
    setReloading(true);
    applyResult(await fetchTeam(token));
    setReloading(false);
  }, [token, applyResult]);

  useEffect(() => {
    if (!token) return;
    void fetchTeam(token).then((r) => {
      applyResult(r);
      setLoadedKey(loadKey);
    });
  }, [token, loadKey, applyResult]);

  async function addMember(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setFormErr(null);
    setFormMsg(null);
    try {
      await apiFetch("/api/admin/users", {
        token,
        method: "POST",
        body: {
          fullName: form.fullName.trim(),
          email: form.email.trim() || null,
          phone: form.phone.trim() || null,
          password: form.password,
          role: "sales",
          status: "active",
        },
      });
      setFormMsg(`${form.fullName.trim()} can now sign in at /login and will land on the Sales panel.`);
      setForm({ fullName: "", email: "", phone: "", password: "" });
      await load();
    } catch (err) {
      setFormErr(getApiErrorMessage(err, "Could not add this person."));
    } finally {
      setSaving(false);
    }
  }

  const weekRows = weekly?.weeks ?? [];

  return (
    <div className="space-y-12">
      <div>
        <p className="text-[10.5px] font-semibold uppercase tracking-[0.3em] text-gold">Overview</p>
        <h1 className="mt-2 text-3xl font-light tracking-tight">Sales team</h1>
        <p className="mt-2 max-w-2xl text-sm text-muted-foreground">
          Give each lead one owner from <Link href="/admin/enquiries" className="link-lux">Enquiries</Link>. Sales staff
          work their leads in the <Link href="/sales" className="link-lux">Sales panel</Link>: calls, WhatsApp, visits and
          follow-ups, all logged on the lead.
        </p>
      </div>

      {error && <div className="border border-destructive/40 bg-destructive/5 p-4 text-sm text-destructive">{error}</div>}

      <section>
        <PanelLabel>Monday numbers</PanelLabel>
        <div className="grid grid-cols-2 gap-px border border-border bg-border md:grid-cols-4">
          <Figure label="Enquiries this week" value={loading ? "—" : String(weekRows[0]?.enquiries ?? 0)} note={weekRows[1] ? `${weekRows[1].enquiries} last week` : "No earlier week yet"} />
          <Figure label="Other leads this week" value={loading ? "—" : String(weekRows[0]?.otherLeads ?? 0)} note="Contact, valuation, requirement, loan" />
          <Figure label="Live listings" value={loading ? "—" : String(weekly?.liveTotal ?? 0)} note={`${weekly?.liveByLocality.length ?? 0} localities`} />
          <Figure label="Time to first reply" value={loading ? "—" : formatHours(weekly?.replyHours30d)} note="Average, last 30 days" />
        </div>
        <p className="mt-3 text-xs text-muted-foreground">
          WhatsApp and call taps are counted in Google Analytics (events whatsapp_click and phone_click) once analytics is set up.
        </p>
      </section>

      <div className="grid gap-12 lg:grid-cols-[minmax(0,1fr)_340px]">
        <section>
          <PanelLabel>Last 8 weeks</PanelLabel>
          {weekRows.length === 0 ? (
            <p className="border border-dashed border-border px-6 py-10 text-center text-sm text-muted-foreground">
              No leads in the last 8 weeks yet. Numbers start filling in with the first enquiry.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[520px] text-sm">
                <thead>
                  <tr className="border-b border-border text-left text-[10px] uppercase tracking-[0.22em] text-muted-foreground">
                    <th className="py-3 pr-4 font-semibold">Week of</th>
                    <th className="py-3 pr-4 text-right font-semibold">Enquiries</th>
                    <th className="py-3 pr-4 text-right font-semibold">Visit requests</th>
                    <th className="py-3 pr-4 text-right font-semibold">Other leads</th>
                    <th className="py-3 pr-4 text-right font-semibold">First reply</th>
                    <th className="py-3 text-right font-semibold">Won</th>
                  </tr>
                </thead>
                <tbody>
                  {weekRows.map((w) => (
                    <tr key={w.week} className="border-b border-border">
                      <td className="py-3 pr-4">{formatCalendarDate(w.week)}</td>
                      <td className="py-3 pr-4 text-right tabular-nums">{w.enquiries}</td>
                      <td className="py-3 pr-4 text-right tabular-nums">{w.siteVisits}</td>
                      <td className="py-3 pr-4 text-right tabular-nums">{w.otherLeads}</td>
                      <td className="py-3 pr-4 text-right tabular-nums">{formatHours(w.replyHours)}</td>
                      <td className="py-3 text-right tabular-nums">{w.won}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <section>
          <PanelLabel>Live listings by locality</PanelLabel>
          {(weekly?.liveByLocality ?? []).length === 0 ? (
            <p className="text-sm text-muted-foreground">No live listings.</p>
          ) : (
            <ul className="text-sm">
              {weekly!.liveByLocality.map((l) => (
                <li key={l.locality} className="flex justify-between border-b border-border py-2">
                  <span>{l.locality}</span>
                  <span className="tabular-nums text-muted-foreground">{l.count}</span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <section>
        <PanelLabel>Team</PanelLabel>
        {team.length === 0 && !loading ? (
          <p className="border border-dashed border-border px-6 py-10 text-center text-sm text-muted-foreground">
            No sales staff yet. Add the first person below.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-sm">
              <thead>
                <tr className="border-b border-border text-left text-[10px] uppercase tracking-[0.22em] text-muted-foreground">
                  <th className="py-3 pr-4 font-semibold">Name</th>
                  <th className="py-3 pr-4 text-right font-semibold">Open</th>
                  <th className="py-3 pr-4 text-right font-semibold">Due</th>
                  <th className="py-3 pr-4 text-right font-semibold">Won</th>
                  <th className="py-3 pr-4 text-right font-semibold">Win rate</th>
                  <th className="py-3 pr-4 text-right font-semibold">Earned</th>
                  <th className="py-3 text-right font-semibold">First reply</th>
                </tr>
              </thead>
              <tbody>
                {team.map((m) => {
                  const closed = m.won + m.lost;
                  return (
                    <tr key={m.id} className="border-b border-border">
                      <td className="py-3 pr-4">
                        <div className="font-medium">{m.fullName}</div>
                        <div className="text-xs text-muted-foreground">
                          {[m.email, m.phone].filter(Boolean).join(" · ")}
                          {m.status && m.status !== "active" ? ` · ${m.status}` : ""}
                        </div>
                      </td>
                      <td className="py-3 pr-4 text-right tabular-nums">{m.open}</td>
                      <td className={`py-3 pr-4 text-right tabular-nums ${m.due > 0 ? "font-semibold text-rose-600" : ""}`}>{m.due}</td>
                      <td className="py-3 pr-4 text-right tabular-nums">{m.won}</td>
                      <td className="py-3 pr-4 text-right tabular-nums">{closed ? `${Math.round((m.won / closed) * 100)}%` : "—"}</td>
                      <td className="py-3 pr-4 text-right tabular-nums">{Number(m.wonValue) > 0 ? formatCompactINR(Number(m.wonValue)) : "—"}</td>
                      <td className="py-3 text-right tabular-nums">{formatHours(m.replyHours30d)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
        <p className="mt-3 text-xs text-muted-foreground">
          To block someone or reset a password, use <Link href="/admin/users" className="link-lux">Users</Link>.
        </p>
      </section>

      <section className="max-w-xl">
        <PanelLabel>Add a sales person</PanelLabel>
        <form onSubmit={addMember} className="grid gap-4 border border-border bg-card p-6 sm:grid-cols-2">
          <label className="text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground sm:col-span-2">
            Full name
            <input required value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} className={`${fieldCls} mt-2 text-foreground`} />
          </label>
          <label className="text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground">
            Email
            <input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className={`${fieldCls} mt-2 text-foreground`} />
          </label>
          <label className="text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground">
            Mobile
            <input inputMode="tel" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className={`${fieldCls} mt-2 text-foreground`} />
          </label>
          <label className="text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground sm:col-span-2">
            Temporary password
            <input
              required
              type="text"
              minLength={10}
              autoComplete="new-password"
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              className={`${fieldCls} mt-2 text-foreground`}
            />
            <span className="mt-1 block normal-case tracking-normal">At least 10 characters. Ask them to change it after the first sign-in.</span>
          </label>
          {formErr && <p className="text-sm text-destructive sm:col-span-2">{formErr}</p>}
          {formMsg && <p className="text-sm sm:col-span-2">{formMsg}</p>}
          <button type="submit" disabled={saving || (!form.email.trim() && !form.phone.trim())} className="btn-lux sm:col-span-2 disabled:opacity-60">
            {saving ? "Adding…" : "Add to sales team"}
          </button>
        </form>
      </section>
    </div>
  );
}

function Figure({ label, value, note }: { label: string; value: string; note?: string }) {
  return (
    <div className="bg-background p-5">
      <div className="text-[10px] font-semibold uppercase tracking-[0.24em] text-muted-foreground">{label}</div>
      <div className="mt-3 text-3xl font-light tabular-nums">{value}</div>
      {note && <div className="mt-1 text-xs text-muted-foreground">{note}</div>}
    </div>
  );
}
