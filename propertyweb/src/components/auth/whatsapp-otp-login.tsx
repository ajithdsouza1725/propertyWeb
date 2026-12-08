"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, MessageCircle, Phone, User } from "lucide-react";
import { apiFetch, getApiErrorMessage } from "@/lib/api";
import { trackEvent } from "@/lib/track";

type Step = "phone" | "code" | "name";

type RequestResponse = {
  sent: boolean;
  channel?: "whatsapp" | "dev";
  expiresInSeconds?: number;
  resendInSeconds?: number;
  devCode?: string;
};

const inputClass =
  "h-11 w-full rounded-sm border bg-card pl-10 pr-4 text-sm outline-none transition placeholder:text-muted-foreground/40 focus:border-gold";
const labelClass = "mb-1.5 block text-[10px] font-semibold uppercase tracking-[0.28em] text-muted-foreground";

/** 10-digit Indian mobile from whatever was typed (+91, spaces, leading 0). */
function cleanPhone(raw: string): string {
  let d = raw.replace(/\D/g, "");
  if (d.length === 12 && d.startsWith("91")) d = d.slice(2);
  if (d.length === 11 && d.startsWith("0")) d = d.slice(1);
  return d;
}

/**
 * Sign in with a 6-digit code sent on WhatsApp: phone → code → (first time only) name.
 * On success the /api/auth/otp/verify route has set the session cookie; the parent decides
 * where to go next via onSuccess(role).
 */
export function WhatsAppOtpLogin({
  onSuccess,
  onCancel,
}: {
  onSuccess: (role: string) => void;
  onCancel?: () => void;
}) {
  const [step, setStep] = useState<Step>("phone");
  const [phone, setPhone] = useState("");
  const [code, setCode] = useState("");
  const [fullName, setFullName] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [devCode, setDevCode] = useState<string | null>(null);
  const [resendAt, setResendAt] = useState(0);
  const [sentTo, setSentTo] = useState("");
  const [now, setNow] = useState(() => Date.now());
  const codeRef = useRef<HTMLInputElement>(null);

  // Tick once a second while a resend countdown is running.
  useEffect(() => {
    if (resendAt === 0) return;
    const t = window.setInterval(() => {
      const n = Date.now();
      setNow(n);
      if (n >= resendAt) window.clearInterval(t);
    }, 1000);
    return () => window.clearInterval(t);
  }, [resendAt]);

  const secondsLeft = Math.max(0, Math.ceil((resendAt - now) / 1000));
  const digits = cleanPhone(phone);
  const phoneValid = /^[6-9]\d{9}$/.test(digits);
  // The one-minute wait applies to the number the last code went to.
  const waitForThis = digits === sentTo ? secondsLeft : 0;

  async function requestCode() {
    if (!phoneValid || busy) return;
    setBusy(true);
    setError(null);
    setInfo(null);
    try {
      const res = await apiFetch<RequestResponse>("/api/auth/otp/request", {
        method: "POST",
        body: { phone: digits },
      });
      setDevCode(res.devCode ?? null);
      const wait = (res.resendInSeconds ?? 60) * 1000;
      const t = Date.now();
      setNow(t);
      setResendAt(t + wait);
      setSentTo(digits);
      setCode("");
      setStep("code");
      setInfo(
        res.channel === "dev"
          ? "Development mode: WhatsApp is not connected, so the code is shown below."
          : `We sent a 6-digit code to +91 ${digits.slice(0, 5)} ${digits.slice(5)} on WhatsApp.`,
      );
      window.setTimeout(() => codeRef.current?.focus(), 50);
    } catch (e) {
      setError(getApiErrorMessage(e, "Could not send the code. Please try again."));
    } finally {
      setBusy(false);
    }
  }

  async function verify(withName: boolean) {
    if (code.length !== 6 || busy) return;
    if (withName && fullName.trim().length < 2) return;
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/auth/otp/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone: digits, code, fullName: withName ? fullName.trim() : undefined }),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string; needsName?: boolean; role?: string };
      if (res.status === 404 && data.needsName) {
        setStep("name");
        setInfo("Code confirmed. No account uses this number yet — tell us your name to create one.");
        return;
      }
      if (!res.ok || data.error) {
        setError(data.error ?? "Could not verify the code.");
        return;
      }
      trackEvent("login", { method: "whatsapp_otp" });
      onSuccess(data.role ?? "buyer");
    } catch (e) {
      setError(getApiErrorMessage(e, "Could not verify the code."));
    } finally {
      setBusy(false);
    }
  }

  function changeNumber() {
    setStep("phone");
    setCode("");
    setDevCode(null);
    setError(null);
    setInfo(null);
  }

  return (
    <div className="space-y-4">
      {error && (
        <div role="alert" className="border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive">
          {error}
        </div>
      )}
      {info && !error && (
        <div className="border border-gold/40 bg-gold/5 px-4 py-3 text-sm text-foreground">{info}</div>
      )}

      {step === "phone" && (
        <>
          <div>
            <label htmlFor="otp-phone" className={labelClass}>
              WhatsApp number
            </label>
            <div className="relative">
              <Phone className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground/50" />
              <input
                id="otp-phone"
                type="tel"
                inputMode="tel"
                autoComplete="tel-national"
                placeholder="98765 43210"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && waitForThis === 0 && requestCode()}
                className={inputClass}
              />
            </div>
            <p className="mt-1.5 text-xs text-muted-foreground">Indian mobile numbers only. We never share your number.</p>
          </div>
          <button
            type="button"
            onClick={requestCode}
            disabled={busy || !phoneValid || waitForThis > 0}
            className="btn-lux w-full disabled:pointer-events-none disabled:opacity-40"
          >
            {busy ? "Sending…" : waitForThis > 0 ? `Send again in ${waitForThis}s` : (
              <>
                <MessageCircle className="size-4" /> Send code on WhatsApp
              </>
            )}
          </button>
        </>
      )}

      {step === "code" && (
        <>
          <div>
            <label htmlFor="otp-code" className={labelClass}>
              6-digit code
            </label>
            <input
              id="otp-code"
              ref={codeRef}
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={6}
              placeholder="••••••"
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
              onKeyDown={(e) => e.key === "Enter" && verify(false)}
              className="h-12 w-full rounded-sm border bg-card px-4 text-center font-mono text-xl tracking-[0.5em] outline-none transition placeholder:text-muted-foreground/40 focus:border-gold"
            />
            {devCode && (
              <p className="mt-1.5 text-xs text-muted-foreground">
                Dev code: <span className="font-mono font-semibold text-foreground">{devCode}</span>
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={() => verify(false)}
            disabled={busy || code.length !== 6}
            className="btn-lux w-full disabled:pointer-events-none disabled:opacity-40"
          >
            {busy ? "Checking…" : (
              <>
                Verify and sign in <ArrowRight className="size-4" />
              </>
            )}
          </button>
          <div className="flex items-center justify-between text-xs">
            <button type="button" onClick={changeNumber} className="text-muted-foreground hover:text-primary">
              Change number
            </button>
            <button
              type="button"
              onClick={requestCode}
              disabled={busy || secondsLeft > 0}
              className="text-muted-foreground hover:text-primary disabled:opacity-50"
            >
              {secondsLeft > 0 ? `Resend code in ${secondsLeft}s` : "Resend code"}
            </button>
          </div>
        </>
      )}

      {step === "name" && (
        <>
          <div>
            <label htmlFor="otp-name" className={labelClass}>
              Your full name
            </label>
            <div className="relative">
              <User className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground/50" />
              <input
                id="otp-name"
                autoComplete="name"
                placeholder="e.g. Asha Shetty"
                maxLength={120}
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && verify(true)}
                className={inputClass}
              />
            </div>
          </div>
          <button
            type="button"
            onClick={() => verify(true)}
            disabled={busy || fullName.trim().length < 2}
            className="btn-lux w-full disabled:pointer-events-none disabled:opacity-40"
          >
            {busy ? "Creating account…" : (
              <>
                Create account and sign in <ArrowRight className="size-4" />
              </>
            )}
          </button>
          <p className="text-xs text-muted-foreground">
            This creates a buyer account. Owners and agents can sign up from the Create an account page.
          </p>
        </>
      )}

      {onCancel && (
        <button
          type="button"
          onClick={onCancel}
          className="inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-primary"
        >
          <ArrowLeft className="size-3.5" /> Sign in with password instead
        </button>
      )}
    </div>
  );
}
