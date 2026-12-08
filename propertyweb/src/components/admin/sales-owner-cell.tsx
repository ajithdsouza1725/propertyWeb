"use client";

import { useEffect, useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { ACTIVITY_LABEL, type LeadActivity } from "@/components/sales/lead-types";
import { apiFetch, getApiErrorMessage } from "@/lib/api";
import { formatDateTime } from "@/lib/format";
import { History, UserRound } from "lucide-react";

type Member = { id: number; fullName: string };

// One request per page load for the "assign to" picker, shared by every row.
let membersPromise: Promise<Member[]> | null = null;
function loadMembers(token?: string) {
  membersPromise ??= apiFetch<Member[]>("/api/admin/sales-team/members", { token }).catch(() => {
    membersPromise = null;
    return [];
  });
  return membersPromise;
}

/**
 * Admin enquiries table: which sales person works this lead, plus the lead's history
 * (calls, WhatsApp, notes, stage moves) in a dialog.
 */
export function SalesOwnerCell({
  token,
  enquiryId,
  assignedSalesId,
  assignedSalesName,
  firstContactedAt,
  onChanged,
}: {
  token?: string;
  enquiryId: number;
  assignedSalesId?: number | null;
  assignedSalesName?: string | null;
  firstContactedAt?: string | null;
  onChanged?: () => void;
}) {
  const [members, setMembers] = useState<Member[]>([]);
  const [value, setValue] = useState(assignedSalesId ? String(assignedSalesId) : "");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    void loadMembers(token).then(setMembers);
  }, [token]);
  // Follow the prop when the row's owner changes (adjusting state during render).
  const [prevAssignedSalesId, setPrevAssignedSalesId] = useState(assignedSalesId);
  if (prevAssignedSalesId !== assignedSalesId) {
    setPrevAssignedSalesId(assignedSalesId);
    setValue(assignedSalesId ? String(assignedSalesId) : "");
  }

  async function assign(next: string) {
    setValue(next);
    setBusy(true);
    setErr(null);
    try {
      await apiFetch(`/api/admin/enquiries/${enquiryId}/assign-sales`, {
        token,
        method: "POST",
        body: { salesId: next ? Number(next) : null },
      });
      onChanged?.();
    } catch (e) {
      setErr(getApiErrorMessage(e, "Could not assign."));
      setValue(assignedSalesId ? String(assignedSalesId) : "");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mt-2 space-y-1">
      <div className="flex items-center gap-1.5">
        <UserRound className="size-3 text-muted-foreground" aria-hidden />
        <select
          aria-label={`Sales owner for enquiry ${enquiryId}`}
          value={value}
          disabled={busy}
          onChange={(e) => void assign(e.target.value)}
          className="h-7 max-w-44 rounded border border-border bg-background px-1.5 text-[11px]"
        >
          <option value="">{members.length ? "No sales owner" : "No sales team yet"}</option>
          {members.map((m) => (
            <option key={m.id} value={m.id}>
              {m.fullName}
            </option>
          ))}
          {assignedSalesId && !members.some((m) => m.id === assignedSalesId) && (
            <option value={assignedSalesId}>{assignedSalesName ?? `#${assignedSalesId}`}</option>
          )}
        </select>
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="flex items-center gap-1 text-[11px] font-medium text-primary hover:underline"
        >
          <History className="size-3" /> History
        </button>
      </div>
      {!firstContactedAt && <div className="text-[11px] font-semibold text-rose-600">Not contacted yet</div>}
      {err && <div className="text-[11px] text-destructive">{err}</div>}
      {open && <HistoryDialog token={token} enquiryId={enquiryId} onClose={() => setOpen(false)} onChanged={onChanged} />}
    </div>
  );
}

function HistoryDialog({
  token,
  enquiryId,
  onClose,
  onChanged,
}: {
  token?: string;
  enquiryId: number;
  onClose: () => void;
  onChanged?: () => void;
}) {
  const [items, setItems] = useState<LeadActivity[] | null>(null);
  const [kind, setKind] = useState<LeadActivity["kind"]>("NOTE");
  const [body, setBody] = useState("");
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    apiFetch<LeadActivity[]>(`/api/admin/enquiries/${enquiryId}/history`, { token })
      .then(setItems)
      .catch((e) => setErr(getApiErrorMessage(e, "Could not load history.")));
  }, [token, enquiryId]);

  async function add(e: React.FormEvent) {
    e.preventDefault();
    setErr(null);
    try {
      const next = await apiFetch<LeadActivity[]>(`/api/admin/enquiries/${enquiryId}/activities`, {
        token,
        method: "POST",
        body: { kind, body },
      });
      setItems(next);
      setBody("");
      onChanged?.();
    } catch (e2) {
      setErr(getApiErrorMessage(e2, "Could not save."));
    }
  }

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-h-[85dvh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Lead #{enquiryId} · history</DialogTitle>
        </DialogHeader>
        <form onSubmit={add} className="flex flex-col gap-2 sm:flex-row">
          <select
            aria-label="Type"
            value={kind}
            onChange={(e) => setKind(e.target.value as LeadActivity["kind"])}
            className="h-9 rounded border border-border bg-background px-2 text-sm"
          >
            {(["NOTE", "CALL", "WHATSAPP", "EMAIL", "VISIT"] as const).map((k) => (
              <option key={k} value={k}>
                {ACTIVITY_LABEL[k]}
              </option>
            ))}
          </select>
          <input
            aria-label="Details"
            value={body}
            onChange={(e) => setBody(e.target.value)}
            maxLength={2000}
            placeholder="What happened"
            className="h-9 flex-1 rounded border border-border bg-background px-2 text-sm"
          />
          <button type="submit" className="h-9 rounded bg-primary px-3 text-sm font-medium text-primary-foreground">
            Log
          </button>
        </form>
        {err && <p className="text-sm text-destructive">{err}</p>}
        {items == null ? (
          <p className="py-6 text-center text-sm text-muted-foreground">Loading…</p>
        ) : items.length === 0 ? (
          <p className="py-6 text-center text-sm text-muted-foreground">Nothing logged on this lead yet.</p>
        ) : (
          <ol className="space-y-3">
            {items.map((h) => (
              <li key={h.id} className="border-l-2 border-gold/50 pl-3">
                <div className="text-[11px] text-muted-foreground">
                  <span className="font-semibold text-foreground">{ACTIVITY_LABEL[h.kind] ?? h.kind}</span> ·{" "}
                  {formatDateTime(h.createdAt)} · {h.by ?? "System"}
                </div>
                {h.body && <p className="mt-0.5 whitespace-pre-wrap text-sm">{h.body}</p>}
              </li>
            ))}
          </ol>
        )}
      </DialogContent>
    </Dialog>
  );
}
