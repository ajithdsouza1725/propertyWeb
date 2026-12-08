"use client";

import { useEffect, useState } from "react";
import { Bell, BellOff, BellRing } from "lucide-react";
import { Button } from "@/components/ui/button";
import { apiFetch, getApiErrorMessage } from "@/lib/api";

type State = "checking" | "unsupported" | "ios-install" | "blocked" | "off" | "on";

function base64UrlToBytes(s: string): Uint8Array<ArrayBuffer> {
  const padded = (s + "=".repeat((4 - (s.length % 4)) % 4)).replace(/-/g, "+").replace(/_/g, "/");
  const raw = atob(padded);
  const out = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i);
  return out;
}

function isIos(): boolean {
  const ua = navigator.userAgent;
  return /iPad|iPhone|iPod/.test(ua) || (ua.includes("Macintosh") && navigator.maxTouchPoints > 1);
}

function isStandalone(): boolean {
  const nav = navigator as Navigator & { standalone?: boolean };
  return nav.standalone === true || window.matchMedia("(display-mode: standalone)").matches;
}

function pushSupported(): boolean {
  return "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;
}

/**
 * The production build registers /sw.js on page load; in development it does not, so register
 * it here when needed. Resolves once the worker is active.
 */
async function serviceWorker(): Promise<ServiceWorkerRegistration> {
  const existing = await navigator.serviceWorker.getRegistration("/");
  if (!existing) await navigator.serviceWorker.register("/sw.js");
  return navigator.serviceWorker.ready;
}

async function sendToServer(sub: PushSubscription) {
  const json = sub.toJSON();
  await apiFetch("/api/account/push/subscribe", {
    method: "POST",
    body: { endpoint: json.endpoint, keys: { p256dh: json.keys?.p256dh, auth: json.keys?.auth } },
  });
}

/**
 * "Turn on alerts on this device": browser push for the signed-in person. Handles unsupported
 * browsers, blocked permission and iPhone/iPad (push only works from the Home Screen app).
 */
export function PushToggle({ className }: { className?: string }) {
  const [state, setState] = useState<State>("checking");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);

  useEffect(() => {
    let alive = true;
    const check = async (): Promise<State> => {
      if (isIos() && !isStandalone()) return "ios-install";
      if (!pushSupported()) return "unsupported";
      if (Notification.permission === "denied") return "blocked";
      const reg = await navigator.serviceWorker.getRegistration("/");
      const sub = reg ? await reg.pushManager.getSubscription() : null;
      if (!sub || Notification.permission !== "granted") return "off";
      // Keep this device attached to whoever is signed in now.
      await sendToServer(sub).catch(() => {});
      return "on";
    };
    check()
      .then((s) => alive && setState(s))
      .catch(() => alive && setState("off"));
    return () => {
      alive = false;
    };
  }, []);

  async function turnOn() {
    setBusy(true);
    setMessage(null);
    try {
      const permission = await Notification.requestPermission();
      if (permission !== "granted") {
        setState(permission === "denied" ? "blocked" : "off");
        return;
      }
      const reg = await serviceWorker();
      const { publicKey } = await apiFetch<{ publicKey: string }>("/api/public/push/key");
      const key = base64UrlToBytes(publicKey);
      let sub = await reg.pushManager.getSubscription();
      if (sub) {
        // A subscription made with another server key cannot be reused.
        const current = sub.options.applicationServerKey;
        const same =
          current != null &&
          new Uint8Array(current).length === key.length &&
          new Uint8Array(current).every((b, i) => b === key[i]);
        if (!same) {
          await sub.unsubscribe();
          sub = null;
        }
      }
      if (!sub) sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: key });
      await sendToServer(sub);
      setState("on");
      setMessage({ ok: true, text: "Alerts are on for this device." });
    } catch (e) {
      setMessage({ ok: false, text: getApiErrorMessage(e, "Could not turn on alerts on this device.") });
    } finally {
      setBusy(false);
    }
  }

  async function turnOff() {
    setBusy(true);
    setMessage(null);
    try {
      const reg = await navigator.serviceWorker.getRegistration("/");
      const sub = reg ? await reg.pushManager.getSubscription() : null;
      if (sub) {
        const endpoint = sub.endpoint;
        await sub.unsubscribe();
        await apiFetch("/api/account/push/unsubscribe", { method: "POST", body: { endpoint } });
      }
      setState("off");
      setMessage({ ok: true, text: "Alerts are off for this device." });
    } catch (e) {
      setMessage({ ok: false, text: getApiErrorMessage(e, "Could not turn off alerts.") });
    } finally {
      setBusy(false);
    }
  }

  async function sendTest() {
    setBusy(true);
    setMessage(null);
    try {
      const r = await apiFetch<{ delivered: number }>("/api/account/push/test", { method: "POST" });
      setMessage(
        r.delivered > 0
          ? { ok: true, text: "Test alert sent. It should appear in a few seconds." }
          : { ok: false, text: "No device accepted the alert. Try turning alerts off and on again." },
      );
    } catch (e) {
      setMessage({ ok: false, text: getApiErrorMessage(e, "Could not send a test alert.") });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className={className}>
      <div className="flex flex-wrap items-center gap-3">
        {state === "on" ? (
          <>
            <span className="inline-flex items-center gap-2 text-sm font-medium text-foreground">
              <BellRing className="size-4 text-gold" /> Alerts are on
            </span>
            <Button size="sm" variant="outline" disabled={busy} onClick={sendTest}>
              Send a test
            </Button>
            <Button size="sm" variant="ghost" disabled={busy} onClick={turnOff}>
              Turn off
            </Button>
          </>
        ) : state === "off" ? (
          <Button size="sm" disabled={busy} onClick={turnOn}>
            <Bell className="size-3.5" /> {busy ? "Turning on…" : "Turn on alerts on this device"}
          </Button>
        ) : state === "checking" ? (
          <span className="text-sm text-muted-foreground">Checking alerts…</span>
        ) : (
          <span className="inline-flex items-center gap-2 text-sm text-muted-foreground">
            <BellOff className="size-4" />
            {state === "blocked"
              ? "Alerts are blocked for this site"
              : state === "ios-install"
                ? "Alerts need the Home Screen app"
                : "This browser does not support alerts"}
          </span>
        )}
      </div>
      {state === "blocked" && (
        <p className="mt-2 text-xs text-muted-foreground">
          Allow notifications for this site in your browser settings (the icon left of the address bar), then reload.
        </p>
      )}
      {state === "ios-install" && (
        <p className="mt-2 text-xs text-muted-foreground">
          On iPhone or iPad: tap Share, then &ldquo;Add to Home Screen&rdquo;. Open RohanReality from the Home Screen and
          turn alerts on there (iOS 16.4 or later).
        </p>
      )}
      {message && (
        <p className={`mt-2 text-xs ${message.ok ? "text-muted-foreground" : "text-destructive"}`}>{message.text}</p>
      )}
    </div>
  );
}
