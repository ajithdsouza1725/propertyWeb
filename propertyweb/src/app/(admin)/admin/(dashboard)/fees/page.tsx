"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { apiFetch, getApiErrorMessage } from "@/lib/api";
import { adminDashboardApiEnabled } from "@/lib/admin-dev";
import { mergeFees, type FeeRate, type FeeSchedule } from "@/lib/fees";
import { useAccessToken } from "@/lib/use-access-token";

/** Admin editor for the public /fees page (CMS section "fees"). */
export default function AdminFeesPage() {
  const token = useAccessToken();
  const apiOk = adminDashboardApiEnabled(token);
  const [fees, setFees] = useState<FeeSchedule | null>(null);
  const [loadedFor, setLoadedFor] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  // Load once per signed-in token (set during render, not in an effect).
  const key = apiOk ? token ?? "" : null;
  if (key !== null && loadedFor !== key) {
    setLoadedFor(key);
    apiFetch<Record<string, unknown>>("/api/admin/cms/fees", { token: token ?? undefined })
      .then((p) => setFees(mergeFees(p)))
      .catch((e) => {
        setFees(mergeFees(null));
        setMsg({ ok: false, text: getApiErrorMessage(e, "Could not load the saved fees; showing defaults.") });
      });
  }

  function setRate(group: "sale" | "rent", i: number, patch: Partial<FeeRate>) {
    setFees((f) => (f ? { ...f, [group]: f[group].map((r, k) => (k === i ? { ...r, ...patch } : r)) } : f));
  }

  async function save() {
    if (!fees) return;
    setSaving(true);
    setMsg(null);
    try {
      const body = { ...fees, updated: new Date().toISOString().slice(0, 10) };
      await apiFetch("/api/admin/cms/fees", { token: token ?? undefined, method: "PUT", body });
      setFees(body);
      setMsg({ ok: true, text: "Saved. The public /fees page updates within a minute." });
    } catch (e) {
      setMsg({ ok: false, text: getApiErrorMessage(e, "Save failed.") });
    } finally {
      setSaving(false);
    }
  }

  const group = (g: "sale" | "rent", title: string) => (
    <Card className="border-muted/60">
      <CardHeader>
        <CardTitle className="text-base">{title}</CardTitle>
      </CardHeader>
      <CardContent className="grid gap-5">
        {fees?.[g].map((r, i) => (
          <div key={i} className="grid gap-2 border-b border-border pb-4 last:border-0 last:pb-0">
            <label className="grid gap-1 text-xs font-medium text-muted-foreground">
              Who pays
              <Input value={r.who} onChange={(e) => setRate(g, i, { who: e.target.value })} />
            </label>
            <label className="grid gap-1 text-xs font-medium text-muted-foreground">
              Fee
              <Input value={r.rate} onChange={(e) => setRate(g, i, { rate: e.target.value })} placeholder="e.g. 1% of the final sale price" />
            </label>
            <label className="grid gap-1 text-xs font-medium text-muted-foreground">
              Note (optional)
              <Input value={r.note ?? ""} onChange={(e) => setRate(g, i, { note: e.target.value })} />
            </label>
          </div>
        ))}
      </CardContent>
    </Card>
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Fees</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          What buyers, tenants and owners pay. Shown on the public <a href="/fees" className="underline" target="_blank" rel="noreferrer">/fees</a> page.
        </p>
      </div>
      {!apiOk && <p className="text-sm text-muted-foreground">Please sign in as admin.</p>}
      {fees && (
        <>
          <div className="grid gap-6 lg:grid-cols-2">
            {group("sale", "Sale brokerage")}
            {group("rent", "Rental brokerage")}
          </div>
          <Card className="border-muted/60">
            <CardContent className="grid gap-4 pt-6 sm:grid-cols-2">
              <label className="grid gap-1 text-xs font-medium text-muted-foreground">
                GST rate
                <Input value={fees.gstRate} onChange={(e) => setFees({ ...fees, gstRate: e.target.value })} />
              </label>
              <label className="grid gap-1 text-xs font-medium text-muted-foreground">
                Minimum fee (optional)
                <Input value={fees.minimumFee} onChange={(e) => setFees({ ...fees, minimumFee: e.target.value })} placeholder="e.g. ₹25,000 + GST" />
              </label>
              <label className="flex items-center gap-3 text-sm sm:col-span-2">
                <input type="checkbox" className="size-4 accent-[var(--gold,#b08d57)]" checked={fees.confirmed} onChange={(e) => setFees({ ...fees, confirmed: e.target.checked })} />
                These fees are final (removes the &ldquo;to be confirmed&rdquo; notes on the public page)
              </label>
            </CardContent>
          </Card>
          {msg && <p className={`text-sm ${msg.ok ? "text-foreground" : "text-destructive"}`} role="status">{msg.text}</p>}
          <div className="flex justify-end">
            <Button onClick={save} disabled={saving || !apiOk}>
              {saving ? "Saving…" : "Save fees"}
            </Button>
          </div>
        </>
      )}
    </div>
  );
}
