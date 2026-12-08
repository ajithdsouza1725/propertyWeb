"use client";

import { useEffect, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { apiFetch, getApiErrorMessage } from "@/lib/api";
import { formatCompactINR } from "@/lib/format";

export const STAGES = [
  { key: "NEW", label: "New", cls: "bg-slate-100 text-slate-700 border-slate-200" },
  { key: "CONTACTED", label: "Contacted", cls: "bg-blue-100 text-blue-700 border-blue-200" },
  { key: "VISIT_SCHEDULED", label: "Visit", cls: "bg-violet-100 text-violet-700 border-violet-200" },
  { key: "NEGOTIATION", label: "Negotiation", cls: "bg-amber-100 text-amber-700 border-amber-200" },
  { key: "WON", label: "Won", cls: "bg-emerald-100 text-emerald-700 border-emerald-200" },
  { key: "LOST", label: "Lost", cls: "bg-rose-100 text-rose-700 border-rose-200" },
] as const;

export function StageBadge({ stage }: { stage?: string | null }) {
  const s = STAGES.find((x) => x.key === (stage ?? "NEW")) ?? STAGES[0];
  return <Badge className={`${s.cls} hover:${s.cls.split(" ")[0]}`}>{s.label}</Badge>;
}

function todayIso() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

/** Follow-up line under the stage badge: red when due today or overdue. */
export function FollowUpHint({ followUpOn, stage }: { followUpOn?: string | null; stage?: string | null }) {
  if (!followUpOn || stage === "WON" || stage === "LOST") return null;
  const due = followUpOn <= todayIso();
  const label = new Date(followUpOn + "T00:00:00").toLocaleDateString("en-IN", { day: "2-digit", month: "short" });
  return (
    <div className={`mt-1 text-[11px] ${due ? "font-semibold text-rose-600" : "text-muted-foreground"}`}>
      {due ? "Follow up due · " : "Follow up · "}
      {label}
    </div>
  );
}

type Summary = {
  stages: Record<string, number>;
  wonValue: number;
  followUpsDue: number;
  upcomingVisits: number;
};

export function PipelineSummary({ token, refreshKey }: { token?: string; refreshKey: number }) {
  const [data, setData] = useState<Summary | null>(null);
  useEffect(() => {
    if (!token) return;
    apiFetch<Summary>("/api/admin/enquiries/pipeline-summary", { token })
      .then(setData)
      .catch(() => setData(null));
  }, [token, refreshKey]);
  if (!data) return null;
  const total = Object.values(data.stages).reduce((a, b) => a + b, 0);
  const won = data.stages.WON ?? 0;
  const closed = won + (data.stages.LOST ?? 0);
  return (
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
      <Tile label="Open leads" value={String(total - closed)} hint={`${total} total`} />
      <Tile
        label="Follow-ups due"
        value={String(data.followUpsDue)}
        hint={`${data.upcomingVisits} upcoming site visits`}
        alert={data.followUpsDue > 0}
      />
      <Tile
        label="Deals won"
        value={String(won)}
        hint={closed ? `${Math.round((won / closed) * 100)}% win rate` : "no closed leads yet"}
      />
      <Tile label="Revenue won" value={formatCompactINR(Number(data.wonValue) || 0)} hint="sum of deal values" />
      <div className="flex flex-wrap gap-2 sm:col-span-2 lg:col-span-4">
        {STAGES.map((s) => (
          <span key={s.key} className={`rounded-full border px-3 py-1 text-xs font-medium ${s.cls}`}>
            {s.label}: {data.stages[s.key] ?? 0}
          </span>
        ))}
      </div>
    </div>
  );
}

function Tile({ label, value, hint, alert }: { label: string; value: string; hint: string; alert?: boolean }) {
  return (
    <div className={`rounded-xl border bg-card p-4 ${alert ? "border-rose-300" : ""}`}>
      <div className="text-xs font-medium text-muted-foreground">{label}</div>
      <div className={`mt-1 text-2xl font-black tracking-tight ${alert ? "text-rose-600" : ""}`}>{value}</div>
      <div className="mt-0.5 text-xs text-muted-foreground">{hint}</div>
    </div>
  );
}

type Lead = {
  id: number;
  buyerName?: string;
  stage?: string;
  adminNotes?: string | null;
  followUpOn?: string | null;
  dealValue?: number | null;
};

export function PipelineDialog({
  lead,
  token,
  onClose,
  onSaved,
}: {
  lead: Lead | null;
  token?: string;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [stage, setStage] = useState("NEW");
  const [notes, setNotes] = useState("");
  const [followUp, setFollowUp] = useState("");
  const [deal, setDeal] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Reset the form whenever a different lead is opened (adjusting state during render).
  const [prevLead, setPrevLead] = useState<Lead | null>(null);
  if (lead !== prevLead) {
    setPrevLead(lead);
    if (lead) {
      setStage(lead.stage ?? "NEW");
      setNotes(lead.adminNotes ?? "");
      setFollowUp(lead.followUpOn ?? "");
      setDeal(lead.dealValue != null ? String(lead.dealValue) : "");
      setError(null);
    }
  }

  const closedStage = stage === "WON" || stage === "LOST";

  return (
    <Dialog open={!!lead} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>
            Lead #{lead?.id} · {lead?.buyerName ?? "Buyer"}
          </DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <div>
            <div className="mb-2 text-xs font-semibold text-muted-foreground">Stage</div>
            <div className="flex flex-wrap gap-2">
              {STAGES.map((s) => (
                <button
                  key={s.key}
                  type="button"
                  onClick={() => setStage(s.key)}
                  className={`rounded-full border px-3 py-1 text-xs font-medium transition ${
                    stage === s.key ? `${s.cls} ring-2 ring-offset-1 ring-primary/40` : "bg-background text-muted-foreground"
                  }`}
                >
                  {s.label}
                </button>
              ))}
            </div>
          </div>
          {!closedStage && (
            <label className="block text-xs font-semibold text-muted-foreground">
              Next follow-up
              <Input type="date" className="mt-1" value={followUp} onChange={(e) => setFollowUp(e.target.value)} />
            </label>
          )}
          {stage === "WON" && (
            <label className="block text-xs font-semibold text-muted-foreground">
              Your revenue from this deal (₹ commission / fee)
              <Input
                type="number"
                min={0}
                className="mt-1"
                value={deal}
                placeholder="e.g. 55000"
                onChange={(e) => setDeal(e.target.value)}
              />
            </label>
          )}
          <label className="block text-xs font-semibold text-muted-foreground">
            Notes (call summary, budget, objections)
            <Textarea rows={5} className="mt-1" value={notes} maxLength={4000} onChange={(e) => setNotes(e.target.value)} />
          </label>
          {error && <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{error}</div>}
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button
              disabled={saving}
              onClick={async () => {
                if (!lead) return;
                setSaving(true);
                setError(null);
                try {
                  await apiFetch(`/api/admin/enquiries/${lead.id}/pipeline`, {
                    token,
                    body: {
                      stage,
                      adminNotes: notes,
                      followUpOn: closedStage ? null : followUp || null,
                      dealValue: stage === "WON" && deal ? Number(deal) : null,
                    },
                  });
                  onSaved();
                  onClose();
                } catch (e: unknown) {
                  setError(getApiErrorMessage(e, "Could not save."));
                } finally {
                  setSaving(false);
                }
              }}
            >
              {saving ? "Saving…" : "Save"}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
