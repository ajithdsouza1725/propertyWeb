"use client";

import { useEffect, useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useConfirm } from "@/components/ui/confirm-dialog";
import { apiFetch } from "@/lib/api";

import { adminDashboardApiEnabled } from "@/lib/admin-dev";
import { useAccessToken } from "@/lib/use-access-token";

type AdminLocality = {
  id: number;
  city: string;
  name: string;
  slug: string;
  imageUrl?: string | null;
  description?: string | null;
  isFeatured: boolean;
  isActive: boolean;
  guideIntro?: string | null;
  schools?: string | null;
  hospitals?: string | null;
  commute?: string | null;
  upcoming?: string | null;
};

type GuideKey = "guideIntro" | "schools" | "hospitals" | "commute" | "upcoming";

/** Area guide fields shown on the public locality page; each section appears only when filled. */
const GUIDE_FIELDS: { key: GuideKey; label: string; hint: string; rows: number }[] = [
  { key: "guideIntro", label: "Intro", hint: "A sentence or two about the area.", rows: 3 },
  { key: "schools", label: "Schools & colleges", hint: "One per line.", rows: 3 },
  { key: "hospitals", label: "Hospitals", hint: "One per line.", rows: 3 },
  { key: "commute", label: "Getting around", hint: "One per line: bus stands, stations, main roads.", rows: 3 },
  { key: "upcoming", label: "What's being built", hint: "One per line: new projects, roads, public works.", rows: 3 },
];

const EMPTY_GUIDE: Record<GuideKey, string> = { guideIntro: "", schools: "", hospitals: "", commute: "", upcoming: "" };

const NO_ROWS: AdminLocality[] = [];

export default function AdminLocationsPage() {
  const token = useAccessToken();
  const apiOk = adminDashboardApiEnabled(token);
  const [fetchedRows, setRows] = useState<AdminLocality[]>([]);
  const rows = apiOk ? fetchedRows : NO_ROWS;
  const [q, setQ] = useState("");
  const [active, setActive] = useState<string>("any");

  const confirm = useConfirm();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [mode, setMode] = useState<"create" | "edit">("create");
  const [editing, setEditing] = useState<AdminLocality | null>(null);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<number | null>(null);

  const [form, setForm] = useState({
    city: "Mangalore",
    name: "",
    slug: "",
    imageUrl: "",
    description: "",
    isFeatured: "no" as "yes" | "no",
    isActive: "yes" as "yes" | "no",
    ...EMPTY_GUIDE,
  });

  const canSave = useMemo(() => {
    if (!apiOk) return false;
    if (!form.city.trim()) return false;
    if (!form.name.trim()) return false;
    return true;
  }, [apiOk, form.city, form.name]);

  // Loading is derived from the filters of the last finished request.
  const loadKey = `${token}|${q}|${active}`;
  const [loadedKey, setLoadedKey] = useState<string | null>(null);
  const loading = apiOk && loadedKey !== loadKey;

  useEffect(() => {
    let mounted = true;
    if (!apiOk) return;
    const params = new URLSearchParams();
    if (q.trim()) params.set("q", q.trim());
    if (active !== "any") params.set("active", active);
    apiFetch<AdminLocality[]>(`/api/admin/locations${params.toString() ? `?${params.toString()}` : ""}`, {
      token: token ?? undefined,
    })
      .then((r) => {
        if (!mounted) return;
        setRows(r);
      })
      .catch(() => {
        if (!mounted) return;
        setRows([]);
      })
      .finally(() => {
        if (!mounted) return;
        setLoadedKey(loadKey);
      });
    return () => {
      mounted = false;
    };
  }, [token, q, active, apiOk, loadKey]);

  async function refresh() {
    if (!apiOk) return;
    const params = new URLSearchParams();
    if (q.trim()) params.set("q", q.trim());
    if (active !== "any") params.set("active", active);
    const r = await apiFetch<AdminLocality[]>(`/api/admin/locations${params.toString() ? `?${params.toString()}` : ""}`, {
      token: token ?? undefined,
    });
    setRows(r);
  }

  return (
    <div className="space-y-6">
      {confirm.dialog}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-black tracking-tight md:text-3xl">Manage locations</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Add/edit localities, slugs, featured localities and each area&apos;s guide.
          </p>
        </div>
        <Button
          onClick={() => {
            setMode("create");
            setEditing(null);
            setForm({
              city: "Mangalore",
              name: "",
              slug: "",
              imageUrl: "",
              description: "",
              isFeatured: "no",
              isActive: "yes",
              ...EMPTY_GUIDE,
            });
            setDialogOpen(true);
          }}
        >
          Add locality
        </Button>
      </div>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>{mode === "create" ? "Add locality" : "Edit locality"}</DialogTitle>
          </DialogHeader>
          <div className="grid gap-3">
            <Input
              placeholder="City"
              value={form.city}
              onChange={(e) => setForm((p) => ({ ...p, city: e.target.value }))}
            />
            <Input
              placeholder="Locality name"
              value={form.name}
              onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
            />
            <Input
              placeholder="Slug (optional, auto-generated if empty)"
              value={form.slug}
              onChange={(e) => setForm((p) => ({ ...p, slug: e.target.value }))}
            />
            <Input
              placeholder="Image URL (optional)"
              value={form.imageUrl}
              onChange={(e) => setForm((p) => ({ ...p, imageUrl: e.target.value }))}
            />
            <Input
              placeholder="Description (optional)"
              value={form.description}
              onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
            />
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Select value={form.isFeatured} onValueChange={(v) => setForm((p) => ({ ...p, isFeatured: v as "yes" | "no" }))}>
                <SelectTrigger className="h-11">
                  <SelectValue placeholder="Featured" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="no">Not featured</SelectItem>
                  <SelectItem value="yes">Featured</SelectItem>
                </SelectContent>
              </Select>
              <Select value={form.isActive} onValueChange={(v) => setForm((p) => ({ ...p, isActive: v as "yes" | "no" }))}>
                <SelectTrigger className="h-11">
                  <SelectValue placeholder="Active" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="yes">Active</SelectItem>
                  <SelectItem value="no">Disabled</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <fieldset className="mt-2 grid gap-3 border-t pt-4">
              <legend className="text-sm font-semibold">Area guide</legend>
              <p className="rounded-md border border-gold/40 bg-gold/10 px-3 py-2 text-xs text-foreground">
                Check facts before publishing. Only add schools, hospitals, transport and projects you have verified;
                leave a field empty and its section stays hidden on the locality page.
              </p>
              {GUIDE_FIELDS.map((f) => (
                <label key={f.key} className="grid gap-1 text-sm font-medium">
                  {f.label}
                  <Textarea
                    rows={f.rows}
                    value={form[f.key]}
                    onChange={(e) => setForm((p) => ({ ...p, [f.key]: e.target.value }))}
                  />
                  <span className="text-xs font-normal text-muted-foreground">{f.hint}</span>
                </label>
              ))}
            </fieldset>

            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setDialogOpen(false)} disabled={saving}>
                Cancel
              </Button>
              <Button
                disabled={!canSave || saving}
                onClick={async () => {
                  if (!apiOk) return;
                  setSaving(true);
                  try {
                    const body = {
                      city: form.city,
                      name: form.name,
                      slug: form.slug || null,
                      imageUrl: form.imageUrl || null,
                      description: form.description || null,
                      isFeatured: form.isFeatured === "yes",
                      isActive: form.isActive === "yes",
                      // Empty strings clear a field; the API trims and drops blank lines.
                      guideIntro: form.guideIntro,
                      schools: form.schools,
                      hospitals: form.hospitals,
                      commute: form.commute,
                      upcoming: form.upcoming,
                    };
                    if (mode === "create") {
                      await apiFetch("/api/admin/locations", {
                        token: token ?? undefined,
                        method: "POST",
                        body,
                      });
                    } else if (editing) {
                      await apiFetch(`/api/admin/locations/${editing.id}`, {
                        token: token ?? undefined,
                        method: "PUT",
                        body,
                      });
                    }
                    setDialogOpen(false);
                    await refresh();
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

      <Card className="border-muted/60">
        <CardContent className="p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="max-w-sm flex-1">
              <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search name, slug, city…" />
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <div className="w-[180px]">
                <Select value={active} onValueChange={setActive}>
                  <SelectTrigger className="h-11">
                    <SelectValue placeholder="Active" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="any">All</SelectItem>
                    <SelectItem value="true">Active</SelectItem>
                    <SelectItem value="false">Disabled</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="text-sm text-muted-foreground">{loading ? "Loading…" : `${rows.length} results`}</div>
            </div>
          </div>

          <div className="overflow-hidden rounded-xl border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Slug</TableHead>
                  <TableHead>City</TableHead>
                  <TableHead>Featured</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {!apiOk ? (
                  <TableRow>
                    <TableCell colSpan={6} className="py-10 text-center text-sm text-muted-foreground">
                      Please login as admin.
                    </TableCell>
                  </TableRow>
                ) : loading ? (
                  <TableRow>
                    <TableCell colSpan={6} className="py-10 text-center text-sm text-muted-foreground">
                      Loading…
                    </TableCell>
                  </TableRow>
                ) : rows.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={6} className="py-10 text-center text-sm text-muted-foreground">
                      No locations yet.
                    </TableCell>
                  </TableRow>
                ) : (
                  rows.map((l) => (
                    <TableRow key={l.id}>
                      <TableCell className="font-medium">{l.name}</TableCell>
                      <TableCell className="text-muted-foreground">{l.slug}</TableCell>
                      <TableCell className="text-muted-foreground">{l.city}</TableCell>
                      <TableCell className="text-muted-foreground">{l.isFeatured ? "Yes" : "No"}</TableCell>
                      <TableCell className="text-muted-foreground">{l.isActive ? "Active" : "Disabled"}</TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-2">
                          <Button
                            size="sm"
                            variant="secondary"
                            onClick={() => {
                              setMode("edit");
                              setEditing(l);
                              setForm({
                                city: l.city ?? "Mangalore",
                                name: l.name ?? "",
                                slug: l.slug ?? "",
                                imageUrl: l.imageUrl ?? "",
                                description: l.description ?? "",
                                isFeatured: l.isFeatured ? "yes" : "no",
                                isActive: l.isActive ? "yes" : "no",
                                guideIntro: l.guideIntro ?? "",
                                schools: l.schools ?? "",
                                hospitals: l.hospitals ?? "",
                                commute: l.commute ?? "",
                                upcoming: l.upcoming ?? "",
                              });
                              setDialogOpen(true);
                            }}
                          >
                            Edit
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            disabled={deletingId === l.id || !l.isActive}
                            onClick={async () => {
                              if (!apiOk) return;
                              const ok = await confirm.ask({
                                title: `Disable ${l.name}?`,
                                body: "New listings won't be able to pick this locality. Existing listings stay visible. You can re-enable later by editing the row.",
                                confirmText: "Disable locality",
                                tone: "danger",
                              });
                              if (!ok) return;
                              setDeletingId(l.id);
                              try {
                                await apiFetch(`/api/admin/locations/${l.id}`, {
                                  token: token ?? undefined,
                                  method: "DELETE",
                                });
                                setRows((prev) => prev.map((x) => (x.id === l.id ? { ...x, isActive: false } : x)));
                              } finally {
                                setDeletingId(null);
                              }
                            }}
                          >
                            {deletingId === l.id ? "Disabling…" : l.isActive ? "Disable" : "Disabled"}
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

