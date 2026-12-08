"use client";

import { useEffect, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { apiFetch } from "@/lib/api";
import { adminDashboardApiEnabled } from "@/lib/admin-dev";
import { useAccessToken } from "@/lib/use-access-token";
import { useConfirm } from "@/components/ui/confirm-dialog";
import { Bug, RefreshCw, Trash2, Globe, Server } from "lucide-react";

type ErrorRow = {
  id: number;
  source: "browser" | "server";
  message: string;
  detail: string | null;
  url: string | null;
  userAgent: string | null;
  count: number;
  firstSeen: string;
  lastSeen: string;
};
type ErrorsResponse = { summary: { distinct: number; total: number; last24h: number }; items: ErrorRow[] };

const when = (iso: string) =>
  new Date(iso).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });

export default function AdminErrorsPage() {
  const token = useAccessToken();
  const apiOk = adminDashboardApiEnabled(token);
  const confirm = useConfirm();
  const [data, setData] = useState<ErrorsResponse | null>(null);
  const [failed, setFailed] = useState(false);
  const [open, setOpen] = useState<number | null>(null);
  const [version, setVersion] = useState(0);

  useEffect(() => {
    if (!apiOk) return;
    let cancelled = false;
    apiFetch<ErrorsResponse>("/api/admin/error-reports", { token: token ?? undefined })
      .then((r) => {
        if (cancelled) return;
        setData(r);
        setFailed(false);
      })
      .catch(() => !cancelled && setFailed(true));
    return () => {
      cancelled = true;
    };
  }, [apiOk, token, version]);

  const remove = async (id: number | null) => {
    const ok = await confirm.ask({
      title: id == null ? "Clear all errors?" : "Mark this error as fixed?",
      body: id == null ? "The list starts empty again. New errors will still be recorded." : "It is removed from the list. If it happens again it comes back.",
      confirmText: id == null ? "Clear all" : "Mark fixed",
      tone: id == null ? "danger" : "neutral",
    });
    if (!ok) return;
    await apiFetch(id == null ? "/api/admin/error-reports" : `/api/admin/error-reports/${id}`, {
      token: token ?? undefined,
      method: "DELETE",
    }).catch(() => setFailed(true));
    setVersion((v) => v + 1);
  };

  const items = data?.items ?? [];

  return (
    <div className="space-y-6">
      {confirm.dialog}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-black tracking-tight">Site errors</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Crashes seen in visitors&apos; browsers and unexpected server errors. The same error is counted, not repeated.
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={() => setVersion((v) => v + 1)}>
            <RefreshCw className="mr-1.5 size-4" /> Refresh
          </Button>
          {items.length > 0 && (
            <Button variant="outline" size="sm" onClick={() => void remove(null)}>
              <Trash2 className="mr-1.5 size-4" /> Clear all
            </Button>
          )}
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        {[
          ["Last 24 hours", data?.summary.last24h],
          ["Different errors", data?.summary.distinct],
          ["Total occurrences", data?.summary.total],
        ].map(([label, value]) => (
          <Card key={label as string}>
            <CardContent className="p-4">
              <p className="text-xs uppercase tracking-wide text-muted-foreground">{label}</p>
              <p className="mt-1 text-2xl font-bold tabular-nums">{value ?? "–"}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      {failed && <p className="text-sm text-destructive">Could not load the error list. Try Refresh.</p>}

      {data && items.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center gap-2 py-12 text-center">
            <Bug className="size-8 text-muted-foreground" />
            <p className="font-semibold">No errors recorded</p>
            <p className="text-sm text-muted-foreground">Visitors are not hitting any crashes.</p>
          </CardContent>
        </Card>
      ) : (
        <ul className="space-y-2">
          {items.map((e) => (
            <li key={e.id}>
              <Card>
                <CardContent className="p-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <button
                      type="button"
                      className="min-w-0 flex-1 text-left"
                      onClick={() => setOpen(open === e.id ? null : e.id)}
                      aria-expanded={open === e.id}
                    >
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge variant="outline" className="gap-1">
                          {e.source === "server" ? <Server className="size-3" /> : <Globe className="size-3" />}
                          {e.source === "server" ? "Server" : "Browser"}
                        </Badge>
                        <Badge className="bg-amber-100 text-amber-800 border-amber-200">{e.count}×</Badge>
                        <span className="text-xs text-muted-foreground">last {when(e.lastSeen)} · first {when(e.firstSeen)}</span>
                      </div>
                      <p className="mt-2 break-words font-medium">{e.message}</p>
                      {e.url && <p className="mt-0.5 break-all text-xs text-muted-foreground">{e.url}</p>}
                    </button>
                    <Button variant="ghost" size="sm" onClick={() => void remove(e.id)}>
                      Mark fixed
                    </Button>
                  </div>
                  {open === e.id && (
                    <div className="mt-3 space-y-2">
                      {e.userAgent && <p className="break-all text-xs text-muted-foreground">{e.userAgent}</p>}
                      {e.detail && (
                        <pre className="max-h-80 overflow-auto rounded bg-muted p-3 text-[11px] leading-relaxed">{e.detail}</pre>
                      )}
                    </div>
                  )}
                </CardContent>
              </Card>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
