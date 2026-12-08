"use client";

import { useState } from "react";
import { ArrowDown, ArrowUp, ImageUp, Plus, Trash2, UserRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { apiFetch, apiUploadSellerFile, getApiErrorMessage, mediaAbsoluteUrl } from "@/lib/api";
import { adminDashboardApiEnabled } from "@/lib/admin-dev";
import { BIO_MAX, EMPTY_MEMBER, parseTeam, type TeamMember } from "@/lib/team";
import { useAccessToken } from "@/lib/use-access-token";

const labelCls = "grid gap-1 text-xs font-medium text-muted-foreground";

function previewSrc(url: string): string | null {
  const u = url.trim();
  if (!u) return null;
  if (u.startsWith("/uploads/")) return mediaAbsoluteUrl(u);
  return /^https:\/\//i.test(u) ? u : null;
}

/**
 * Admin editor for the "Meet the team" section of the public About page (CMS section "team",
 * saved as { members: [...] }). Only real people the admin enters are shown; an empty list
 * hides the section.
 */
export default function AdminTeamProfilesPage() {
  const token = useAccessToken();
  const apiOk = adminDashboardApiEnabled(token);
  const [members, setMembers] = useState<TeamMember[] | null>(null);
  const [loadedFor, setLoadedFor] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState<number | null>(null);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  // Load once per signed-in token (started during render, not in an effect).
  const key = apiOk ? token ?? "" : null;
  if (key !== null && loadedFor !== key) {
    setLoadedFor(key);
    apiFetch<Record<string, unknown>>("/api/admin/cms/team", { token: token ?? undefined })
      .then((p) => setMembers(parseTeam(p)))
      .catch((e) => setMsg({ ok: false, text: getApiErrorMessage(e, "Could not load team profiles.") }));
  }

  function update(i: number, patch: Partial<TeamMember>) {
    setMembers((list) => (list ? list.map((m, k) => (k === i ? { ...m, ...patch } : m)) : list));
  }

  function move(i: number, dir: -1 | 1) {
    setMembers((list) => {
      if (!list) return list;
      const j = i + dir;
      if (j < 0 || j >= list.length) return list;
      const next = [...list];
      [next[i], next[j]] = [next[j]!, next[i]!];
      return next;
    });
  }

  function remove(i: number) {
    const name = members?.[i]?.name.trim();
    if (name && !window.confirm(`Remove ${name} from the team?`)) return;
    setMembers((list) => (list ? list.filter((_, k) => k !== i) : list));
  }

  async function upload(i: number, file: File | undefined) {
    if (!file) return;
    setUploading(i);
    setMsg(null);
    try {
      const { url } = await apiUploadSellerFile(token, file);
      update(i, { photoUrl: url });
    } catch (e) {
      setMsg({ ok: false, text: getApiErrorMessage(e, "Photo upload failed.") });
    } finally {
      setUploading(null);
    }
  }

  async function save() {
    if (!members) return;
    const unnamed = members.findIndex((m) => !m.name.trim());
    if (unnamed >= 0) {
      setMsg({ ok: false, text: `Profile ${unnamed + 1} has no name. Add one or remove the profile.` });
      return;
    }
    setSaving(true);
    setMsg(null);
    try {
      const body = {
        members: members.map((m) => ({
          name: m.name.trim(),
          role: m.role.trim(),
          photoUrl: m.photoUrl.trim(),
          phone: m.phone.trim(),
          reraId: m.reraId.trim(),
          bio: m.bio.trim().slice(0, BIO_MAX),
        })),
      };
      const saved = await apiFetch<Record<string, unknown>>("/api/admin/cms/team", {
        token: token ?? undefined,
        method: "PUT",
        body,
      });
      setMembers(parseTeam(saved));
      setMsg({
        ok: true,
        text: body.members.length
          ? "Saved. The About page updates within a minute."
          : "Saved. The team section is hidden on the About page while the list is empty.",
      });
    } catch (e) {
      setMsg({ ok: false, text: getApiErrorMessage(e, "Save failed.") });
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Team profiles</h1>
          <p className="mt-1 max-w-2xl text-sm text-muted-foreground">
            The people shown under &ldquo;Meet the team&rdquo; on the public{" "}
            <a href="/about" className="underline" target="_blank" rel="noreferrer">
              About
            </a>{" "}
            page, in this order. Add only real team members with their consent; the section is hidden while the
            list is empty. Phone numbers stay internal: they are never shown or sent to the public site.
          </p>
        </div>
        <Button
          variant="outline"
          disabled={!members || !apiOk}
          onClick={() => setMembers((list) => [...(list ?? []), { ...EMPTY_MEMBER }])}
        >
          <Plus className="mr-1.5 size-4" /> Add person
        </Button>
      </div>

      {!apiOk && <p className="text-sm text-muted-foreground">Please sign in as admin.</p>}
      {apiOk && !members && !msg && <p className="text-sm text-muted-foreground">Loading…</p>}

      {members && members.length === 0 && (
        <Card className="border-dashed">
          <CardContent className="py-10 text-center text-sm text-muted-foreground">
            No team profiles yet. Use &ldquo;Add person&rdquo; to add the first one.
          </CardContent>
        </Card>
      )}

      {members?.map((m, i) => {
        const src = previewSrc(m.photoUrl);
        return (
          <Card key={i} className="border-muted/60">
            <CardContent className="grid gap-5 pt-6 md:grid-cols-[140px_minmax(0,1fr)]">
              <div className="space-y-2">
                <div className="flex aspect-[4/5] w-full items-center justify-center overflow-hidden rounded-md border bg-muted">
                  {src ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={src} alt={m.name || "Team member photo"} className="size-full object-cover" />
                  ) : (
                    <UserRound className="size-10 text-muted-foreground/50" aria-hidden />
                  )}
                </div>
                <label className="flex cursor-pointer items-center justify-center gap-1.5 rounded-md border px-2 py-1.5 text-xs hover:bg-muted">
                  <ImageUp className="size-3.5" />
                  {uploading === i ? "Uploading…" : "Upload photo"}
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    className="sr-only"
                    disabled={uploading !== null}
                    onChange={(e) => {
                      void upload(i, e.target.files?.[0]);
                      e.target.value = "";
                    }}
                  />
                </label>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <label className={labelCls}>
                  Name *
                  <Input value={m.name} maxLength={80} onChange={(e) => update(i, { name: e.target.value })} />
                </label>
                <label className={labelCls}>
                  Role
                  <Input
                    value={m.role}
                    maxLength={80}
                    placeholder="Founder, Sales manager, Property advisor…"
                    onChange={(e) => update(i, { role: e.target.value })}
                  />
                </label>
                <label className={labelCls}>
                  Karnataka RERA agent ID (optional)
                  <Input value={m.reraId} maxLength={60} onChange={(e) => update(i, { reraId: e.target.value })} />
                </label>
                <label className={labelCls}>
                  Phone (optional, internal only)
                  <Input
                    type="tel"
                    value={m.phone}
                    maxLength={20}
                    onChange={(e) => update(i, { phone: e.target.value })}
                  />
                </label>
                <label className={`${labelCls} sm:col-span-2`}>
                  Photo URL (or upload)
                  <Input
                    value={m.photoUrl}
                    maxLength={500}
                    placeholder="https://… or /uploads/…"
                    onChange={(e) => update(i, { photoUrl: e.target.value })}
                  />
                  {m.photoUrl.trim() && !src && (
                    <span className="text-destructive">Use an https:// link or upload a photo; this link will not be shown.</span>
                  )}
                </label>
                <label className={`${labelCls} sm:col-span-2`}>
                  Short bio (optional)
                  <Textarea
                    rows={2}
                    value={m.bio}
                    maxLength={BIO_MAX}
                    onChange={(e) => update(i, { bio: e.target.value })}
                  />
                  <span className="text-right">
                    {m.bio.length}/{BIO_MAX}
                  </span>
                </label>
                <div className="flex flex-wrap gap-2 sm:col-span-2">
                  <Button type="button" variant="outline" size="sm" disabled={i === 0} onClick={() => move(i, -1)}>
                    <ArrowUp className="mr-1 size-3.5" /> Up
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={i === members.length - 1}
                    onClick={() => move(i, 1)}
                  >
                    <ArrowDown className="mr-1 size-3.5" /> Down
                  </Button>
                  <Button type="button" variant="outline" size="sm" className="ml-auto text-destructive" onClick={() => remove(i)}>
                    <Trash2 className="mr-1 size-3.5" /> Remove
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        );
      })}

      {msg && (
        <p className={`text-sm ${msg.ok ? "text-foreground" : "text-destructive"}`} role="status">
          {msg.text}
        </p>
      )}
      {members && (
        <div className="flex justify-end">
          <Button onClick={save} disabled={saving || !apiOk || uploading !== null}>
            {saving ? "Saving…" : "Save team profiles"}
          </Button>
        </div>
      )}
    </div>
  );
}
