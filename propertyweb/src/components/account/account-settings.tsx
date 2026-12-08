"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { apiFetch, getApiErrorMessage } from "@/lib/api";
import { AUTH_CHANGED_EVENT } from "@/lib/auth";
import { PushToggle } from "@/components/pwa/push-toggle";

type Profile = { fullName: string; email: string | null; phone: string | null };

/** Buyer profile: name and phone, plus password change (which signs out other devices). */
export function AccountSettings() {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [saving, setSaving] = useState(false);
  const [profileMsg, setProfileMsg] = useState<{ ok: boolean; text: string } | null>(null);

  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");
  const [pwBusy, setPwBusy] = useState(false);
  const [pwMsg, setPwMsg] = useState<{ ok: boolean; text: string } | null>(null);

  useEffect(() => {
    let alive = true;
    apiFetch<Profile>("/api/account/profile")
      .then((p) => {
        if (!alive) return;
        setProfile(p);
        setFullName(p.fullName ?? "");
        setPhone(p.phone ?? "");
      })
      .catch((e) => alive && setProfileMsg({ ok: false, text: getApiErrorMessage(e, "Could not load your profile.") }));
    return () => {
      alive = false;
    };
  }, []);

  async function saveProfile(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setProfileMsg(null);
    try {
      const p = await apiFetch<Profile>("/api/account/profile", {
        method: "PUT",
        body: { fullName: fullName.trim(), phone: phone.trim() },
      });
      setProfile(p);
      setProfileMsg({ ok: true, text: "Saved." });
    } catch (err) {
      setProfileMsg({ ok: false, text: getApiErrorMessage(err, "Could not save.") });
    } finally {
      setSaving(false);
    }
  }

  async function changePassword(e: React.FormEvent) {
    e.preventDefault();
    if (next !== confirm) {
      setPwMsg({ ok: false, text: "The new passwords do not match." });
      return;
    }
    setPwBusy(true);
    setPwMsg(null);
    try {
      await apiFetch("/api/account/profile/change-password", {
        method: "POST",
        body: { currentPassword: current, newPassword: next },
      });
      // Changing the password signs out every session, this one included: sign straight back in.
      await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ identifier: profile?.email || profile?.phone, password: next }),
      });
      window.dispatchEvent(new Event(AUTH_CHANGED_EVENT));
      setCurrent("");
      setNext("");
      setConfirm("");
      setPwMsg({ ok: true, text: "Password updated. Any other devices have been signed out." });
    } catch (err) {
      setPwMsg({ ok: false, text: getApiErrorMessage(err, "Could not change the password.") });
    } finally {
      setPwBusy(false);
    }
  }

  const msg = (m: { ok: boolean; text: string } | null) =>
    m ? <p className={`text-sm ${m.ok ? "text-foreground" : "text-destructive"}`}>{m.text}</p> : null;

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <Card className="border-muted/60">
        <CardHeader>
          <CardTitle className="text-base">Your details</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={saveProfile} className="grid gap-4">
            <label className="grid gap-1.5 text-sm">
              Full name
              <Input value={fullName} onChange={(e) => setFullName(e.target.value)} required minLength={2} />
            </label>
            <label className="grid gap-1.5 text-sm">
              Mobile
              <Input inputMode="tel" value={phone} onChange={(e) => setPhone(e.target.value.replace(/\D/g, ""))} placeholder="10-digit mobile" />
            </label>
            <p className="text-xs text-muted-foreground">Email: {profile?.email ?? "—"}</p>
            {msg(profileMsg)}
            <Button type="submit" disabled={saving || !profile || fullName.trim().length < 2}>
              {saving ? "Saving…" : "Save"}
            </Button>
          </form>
        </CardContent>
      </Card>

      <Card className="border-muted/60">
        <CardHeader>
          <CardTitle className="text-base">Change password</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={changePassword} className="grid gap-4">
            <Input type="password" autoComplete="current-password" placeholder="Current password" value={current} onChange={(e) => setCurrent(e.target.value)} required />
            <Input type="password" autoComplete="new-password" placeholder="New password (8+ characters)" value={next} onChange={(e) => setNext(e.target.value)} minLength={8} required />
            <Input type="password" autoComplete="new-password" placeholder="Confirm new password" value={confirm} onChange={(e) => setConfirm(e.target.value)} minLength={8} required />
            {msg(pwMsg)}
            <Button type="submit" variant="secondary" disabled={pwBusy || !current || next.length < 8}>
              {pwBusy ? "Updating…" : "Update password"}
            </Button>
          </form>
        </CardContent>
      </Card>

      <Card className="border-muted/60 lg:col-span-2">
        <CardHeader>
          <CardTitle className="text-base">Alerts on this device</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-3">
          <p className="text-sm text-muted-foreground">
            Get a notification on this phone or computer when a seller replies, a saved search has new matches or
            your enquiry moves forward — even when the site is closed.
          </p>
          <PushToggle />
        </CardContent>
      </Card>
    </div>
  );
}
