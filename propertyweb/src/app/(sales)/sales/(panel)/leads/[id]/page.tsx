"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { PanelLabel } from "@/components/app/panel-hero";
import { STAGES, StageBadge } from "@/components/admin/lead-pipeline";
import { ACTIVITY_LABEL, SLOT_LABEL, type Lead, type LeadActivity } from "@/components/sales/lead-types";
import { QuickWhatsAppReplies } from "@/components/sales/quick-whatsapp-replies";
import { apiFetch, getApiErrorMessage } from "@/lib/api";
import { formatCalendarDate, formatCompactINR, formatDateTime } from "@/lib/format";
import { useAuth } from "@/lib/use-access-token";
import { ArrowLeft, Mail, Phone } from "lucide-react";

const LOG_KINDS: { key: LeadActivity["kind"]; label: string }[] = [
  { key: "CALL", label: "Call" },
  { key: "WHATSAPP", label: "WhatsApp" },
  { key: "EMAIL", label: "Email" },
  { key: "VISIT", label: "Visit done" },
  { key: "NOTE", label: "Note" },
];

const fieldCls = "h-10 w-full border border-border bg-background px-3 text-sm focus:border-gold focus:outline-none";

export default function SalesLeadPage() {
  const params = useParams<{ id: string }>();
  const id = Number(params.id);
  const { user: me } = useAuth();
  const token = me ? "cookie" : null;
  const salesName = typeof me?.fullName === "string" && me.fullName.trim() ? me.fullName.trim() : null;
  const [lead, setLead] = useState<Lead | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  // Pipeline form
  const [stage, setStage] = useState("NEW");
  const [followUpOn, setFollowUpOn] = useState("");
  const [visitDate, setVisitDate] = useState("");
  const [visitSlot, setVisitSlot] = useState("");
  const [dealValue, setDealValue] = useState("");
  const [notes, setNotes] = useState("");

  // Activity form
  const [kind, setKind] = useState<LeadActivity["kind"]>("CALL");
  const [body, setBody] = useState("");

  const fill = useCallback((l: Lead) => {
    setLead(l);
    setStage(l.stage ?? "NEW");
    setFollowUpOn(l.followUpOn ?? "");
    setVisitDate(l.visitDate ?? "");
    setVisitSlot(l.visitSlot ?? "");
    setDealValue(l.dealValue != null ? String(l.dealValue) : "");
    setNotes(l.notes ?? "");
  }, []);

  // Loading is derived from the token + lead id of the last finished request.
  const loadKey = `${token}|${id}`;
  const [loadedKey, setLoadedKey] = useState<string | null>(null);
  const loading = loadedKey !== loadKey;

  useEffect(() => {
    if (!token || !Number.isFinite(id)) return;
    apiFetch<Lead>(`/api/sales/leads/${id}`, { token })
      .then((l) => {
        fill(l);
        setError(null);
      })
      .catch((e) => setError(getApiErrorMessage(e, "Could not open this lead.")))
      .finally(() => setLoadedKey(loadKey));
  }, [token, id, fill, loadKey]);

  async function savePipeline(e: React.FormEvent) {
    e.preventDefault();
    if (!token) return;
    setSaving(true);
    setMsg(null);
    setError(null);
    try {
      const l = await apiFetch<Lead>(`/api/sales/leads/${id}/pipeline`, {
        token,
        method: "POST",
        body: {
          stage,
          notes,
          followUpOn: followUpOn || null,
          visitDate: visitDate || null,
          visitSlot: visitSlot || null,
          dealValue: stage === "WON" && dealValue ? Number(dealValue) : null,
        },
      });
      fill(l);
      setMsg("Saved.");
    } catch (err) {
      setError(getApiErrorMessage(err, "Could not save."));
    } finally {
      setSaving(false);
    }
  }

  async function logActivity(k: LeadActivity["kind"], text: string) {
    if (!token) return;
    setError(null);
    try {
      const l = await apiFetch<Lead>(`/api/sales/leads/${id}/activities`, {
        token,
        method: "POST",
        body: { kind: k, body: text },
      });
      // Keep any unsaved edits in the "Next step" form: only refresh history.
      setLead((prev) => (prev ? { ...prev, history: l.history, firstContactedAt: l.firstContactedAt } : l));
      return true;
    } catch (err) {
      setError(getApiErrorMessage(err, "Could not log that."));
      return false;
    }
  }

  async function submitActivity(e: React.FormEvent) {
    e.preventDefault();
    if (await logActivity(kind, body)) {
      setBody("");
      setMsg("Logged.");
    }
  }

  if (loading) return <p className="py-20 text-center text-sm text-muted-foreground">Loading lead…</p>;
  if (!lead) {
    return (
      <div className="space-y-4 py-16 text-center">
        <p className="text-xl font-light">{error ?? "Lead not found"}</p>
        <Link href="/sales/leads" className="link-lux">Back to my leads</Link>
      </div>
    );
  }

  const visitLabel = lead.visitDate
    ? `${formatCalendarDate(lead.visitDate, { weekday: true })}${lead.visitSlot ? `, ${SLOT_LABEL[lead.visitSlot]?.toLowerCase() ?? lead.visitSlot}` : ""}`
    : "";
  const closed = lead.stage === "WON" || lead.stage === "LOST";

  return (
    <div className="space-y-10">
      <div>
        <Link href="/sales/leads" className="inline-flex items-center gap-2 text-[10.5px] font-semibold uppercase tracking-[0.24em] text-muted-foreground hover:text-primary">
          <ArrowLeft className="size-3.5" /> My leads
        </Link>
        <div className="mt-4 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-[10.5px] font-semibold uppercase tracking-[0.3em] text-gold">Lead #{lead.id}</p>
            <h1 className="mt-2 text-3xl font-light tracking-tight">{lead.buyerName ?? "Buyer"}</h1>
            <div className="mt-2 flex flex-wrap items-center gap-3 text-sm text-muted-foreground">
              <StageBadge stage={lead.stage} />
              <span>Came in {formatDateTime(lead.createdAt)}</span>
              <span>· {lead.source === "site-visit" ? "Site visit request" : `From ${lead.source ?? "website"}`}</span>
              {lead.firstContactedAt ? (
                <span>· First reply {formatDateTime(lead.firstContactedAt)}</span>
              ) : (
                <span className="font-semibold text-rose-600">· Not contacted yet</span>
              )}
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            {lead.buyerPhone && (
              <>
                <a
                  href={`tel:${lead.buyerPhone}`}
                  onClick={() => void logActivity("CALL", "Called from the sales panel")}
                  className="btn-lux inline-flex items-center gap-2"
                >
                  <Phone className="size-4" /> Call {lead.buyerPhone}
                </a>
                <QuickWhatsAppReplies
                  lead={lead}
                  visitLabel={visitLabel}
                  salesName={salesName ?? lead.assignedSalesName ?? null}
                  onSent={(label) => void logActivity("WHATSAPP", `Sent: ${label}`)}
                />
              </>
            )}
            {lead.buyerEmail && (
              <a href={`mailto:${lead.buyerEmail}`} className="btn-lux-outline inline-flex items-center gap-2">
                <Mail className="size-4" /> Email
              </a>
            )}
          </div>
        </div>
      </div>

      {error && <div className="border border-destructive/40 bg-destructive/5 p-4 text-sm text-destructive">{error}</div>}
      {msg && !error && <div className="border border-gold/40 bg-card p-3 text-sm">{msg}</div>}

      <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_380px]">
        <div className="space-y-10">
          <section>
            <PanelLabel>Enquiry</PanelLabel>
            <dl className="grid gap-x-8 gap-y-4 text-sm sm:grid-cols-2">
              <div>
                <dt className="text-[10px] uppercase tracking-[0.22em] text-muted-foreground">Property</dt>
                <dd className="mt-1">
                  {lead.propertySlug ? (
                    <Link href={`/property/${lead.propertySlug}`} target="_blank" className="link-lux">
                      {lead.propertyTitle}
                    </Link>
                  ) : (
                    lead.propertyTitle ?? "—"
                  )}
                </dd>
              </div>
              <div>
                <dt className="text-[10px] uppercase tracking-[0.22em] text-muted-foreground">Price · Area</dt>
                <dd className="mt-1">
                  {lead.propertyPrice ? formatCompactINR(Number(lead.propertyPrice)) : "—"}
                  {lead.propertyLocality ? ` · ${lead.propertyLocality}` : ""}
                </dd>
              </div>
              <div>
                <dt className="text-[10px] uppercase tracking-[0.22em] text-muted-foreground">Phone</dt>
                <dd className="mt-1">{lead.buyerPhone ?? "—"}</dd>
              </div>
              <div>
                <dt className="text-[10px] uppercase tracking-[0.22em] text-muted-foreground">Email</dt>
                <dd className="mt-1 break-all">{lead.buyerEmail ?? "—"}</dd>
              </div>
              <div className="sm:col-span-2">
                <dt className="text-[10px] uppercase tracking-[0.22em] text-muted-foreground">Their message</dt>
                <dd className="mt-1 whitespace-pre-wrap leading-7">{lead.message || "—"}</dd>
              </div>
            </dl>
          </section>

          <section>
            <PanelLabel>History</PanelLabel>
            <form onSubmit={submitActivity} className="mb-6 flex flex-col gap-3 border border-border bg-card p-4 sm:flex-row sm:items-start">
              <select
                aria-label="What happened"
                value={kind}
                onChange={(e) => setKind(e.target.value as LeadActivity["kind"])}
                className={`${fieldCls} sm:w-36`}
              >
                {LOG_KINDS.map((k) => (
                  <option key={k.key} value={k.key}>
                    {k.label}
                  </option>
                ))}
              </select>
              <textarea
                aria-label="Details"
                value={body}
                onChange={(e) => setBody(e.target.value)}
                rows={2}
                maxLength={2000}
                placeholder="What was said, what they want, next step…"
                className="min-h-10 flex-1 border border-border bg-background px-3 py-2 text-sm focus:border-gold focus:outline-none"
              />
              <button type="submit" className="btn-lux shrink-0">Log</button>
            </form>
            {(lead.history ?? []).length === 0 ? (
              <p className="text-sm text-muted-foreground">Nothing logged yet.</p>
            ) : (
              <ol className="relative border-l border-gold/40 pl-6">
                {(lead.history ?? []).map((h) => (
                  <li key={h.id} className="mb-6 last:mb-0">
                    <span aria-hidden className="absolute -left-[5px] mt-1.5 size-2.5 rounded-full bg-gold" />
                    <div className="flex flex-wrap items-baseline gap-x-3 text-[10.5px] uppercase tracking-[0.2em] text-muted-foreground">
                      <span className="font-semibold text-foreground">{ACTIVITY_LABEL[h.kind] ?? h.kind}</span>
                      <span>{formatDateTime(h.createdAt)}</span>
                      <span>· {h.by ?? "System"}</span>
                    </div>
                    {h.body && <p className="mt-1 whitespace-pre-wrap text-sm leading-6">{h.body}</p>}
                  </li>
                ))}
              </ol>
            )}
          </section>
        </div>

        <aside>
          <form onSubmit={savePipeline} className="sticky top-24 space-y-5 border border-border bg-card p-6">
            <PanelLabel>Next step</PanelLabel>
            <label className="block text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground">
              Stage
              <select value={stage} onChange={(e) => setStage(e.target.value)} className={`${fieldCls} mt-2 normal-case tracking-normal text-foreground`}>
                {STAGES.map((s) => (
                  <option key={s.key} value={s.key}>
                    {s.label}
                  </option>
                ))}
              </select>
            </label>
            {stage !== "WON" && stage !== "LOST" && (
              <label className="block text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground">
                Follow up on
                <input type="date" value={followUpOn} onChange={(e) => setFollowUpOn(e.target.value)} className={`${fieldCls} mt-2 text-foreground`} />
              </label>
            )}
            <div className="grid grid-cols-2 gap-3">
              <label className="block text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground">
                Site visit
                <input type="date" value={visitDate} onChange={(e) => setVisitDate(e.target.value)} className={`${fieldCls} mt-2 text-foreground`} />
              </label>
              <label className="block text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground">
                Time
                <select value={visitSlot} onChange={(e) => setVisitSlot(e.target.value)} className={`${fieldCls} mt-2 normal-case tracking-normal text-foreground`}>
                  <option value="">Any</option>
                  {Object.entries(SLOT_LABEL).map(([k, v]) => (
                    <option key={k} value={k}>
                      {v}
                    </option>
                  ))}
                </select>
              </label>
            </div>
            {stage === "WON" && (
              <label className="block text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground">
                Commission earned (₹)
                <input
                  type="number"
                  min={0}
                  step={1000}
                  value={dealValue}
                  onChange={(e) => setDealValue(e.target.value)}
                  className={`${fieldCls} mt-2 text-foreground`}
                />
              </label>
            )}
            <label className="block text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground">
              Lead notes
              <textarea
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                rows={4}
                maxLength={4000}
                placeholder="Budget, timing, must-haves…"
                className="mt-2 w-full border border-border bg-background px-3 py-2 text-sm normal-case tracking-normal text-foreground focus:border-gold focus:outline-none"
              />
            </label>
            <button type="submit" disabled={saving} className="btn-lux w-full disabled:opacity-60">
              {saving ? "Saving…" : "Save"}
            </button>
            {!closed && !followUpOn && (
              <p className="text-xs text-rose-600">Set a follow-up date so this lead does not go cold.</p>
            )}
          </form>
        </aside>
      </div>
    </div>
  );
}
