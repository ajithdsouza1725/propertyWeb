"use client";

import Link from "next/link";
import { AuthShell } from "@/components/site/auth-shell";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { apiFetch } from "@/lib/api";
import { Lock, Eye, EyeOff, ArrowRight } from "lucide-react";

function StrengthBar({ password }: { password: string }) {
  const len = password.length;
  const hasUpper = /[A-Z]/.test(password);
  const hasNum = /[0-9]/.test(password);
  const score = (len >= 8 ? 1 : 0) + (len >= 12 ? 1 : 0) + (hasUpper ? 1 : 0) + (hasNum ? 1 : 0);
  const labels = ["", "Weak", "Fair", "Good", "Strong"];
  const colors = ["", "bg-destructive", "bg-gold", "bg-primary", "bg-ink"];
  if (!password) return null;
  return (
    <div className="mt-2 space-y-1">
      <div className="flex gap-1">
        {[1, 2, 3, 4].map((i) => (
          <div
            key={i}
            className={`h-px flex-1 transition-all ${i <= score ? colors[score] : "bg-muted"}`}
          />
        ))}
      </div>
      <p className="text-xs text-muted-foreground">{labels[score]}</p>
    </div>
  );
}

export function ResetPasswordForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const token = searchParams.get("token") ?? "";
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const mismatch = confirm.length > 0 && password !== confirm;
  const canSubmit = !!token && password.length >= 8 && password === confirm;

  async function handleReset() {
    if (!canSubmit) return;
    setLoading(true);
    setError(null);
    try {
      await apiFetch<{ ok: boolean }>("/api/auth/reset-password", {
        body: { token, newPassword: password },
      });
      setDone(true);
      setTimeout(() => router.push("/login"), 2500);
    } catch (e: unknown) {
      const err = e as { message?: string };
      setError(err?.message ?? "Reset failed. The link may have expired.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthShell
      eyebrow="Account"
      title="Set a new"
      accent="password"
      lead="Choose a strong password for your account."
      panelTitle="Choose a new"
      panelAccent="password"
      panelNote="Use at least ten characters. A phrase is easier to remember than a code."
      footer={<Link href="/login" className="link-lux">Back to sign in</Link>}
    >
      <div className="border border-border bg-card p-7 md:p-8">
          {/* No token */}
          {!token && (
            <div className="mb-5 border border-gold/40 bg-accent-soft px-4 py-3 text-sm text-foreground">
              Reset link is missing or invalid. Please{" "}
              <Link href="/forgot-password" className="font-semibold underline underline-offset-2">
                request a new one
              </Link>
              .
            </div>
          )}

          {done ? (
            <div className="flex flex-col items-center gap-4 py-4 text-center">
              <div>
                <h2 className="font-display text-3xl font-normal">Password updated.</h2>
                <p className="mt-1.5 text-sm text-muted-foreground">
                  Redirecting you to sign in…
                </p>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              {error && (
                <div className="border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive">
                  {error}
                </div>
              )}

              {/* New password */}
              <div>
                <label className="mb-1.5 block text-[10px] font-semibold uppercase tracking-[0.28em] text-muted-foreground">
                  New password
                </label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground/50" />
                  <input
                    type={showPw ? "text" : "password"}
                    placeholder="Min 8 characters"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    disabled={!token}
                    autoComplete="new-password"
                    className="h-11 w-full rounded-sm border bg-card pl-10 pr-11 text-sm outline-none transition placeholder:text-muted-foreground/40 focus:border-gold disabled:opacity-50"
                  />
                  <button
                    type="button"
                    tabIndex={-1}
                    onClick={() => setShowPw(!showPw)}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-muted-foreground/50 hover:text-foreground transition-colors"
                  >
                    {showPw ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                  </button>
                </div>
                <StrengthBar password={password} />
              </div>

              {/* Confirm */}
              <div>
                <label className="mb-1.5 block text-[10px] font-semibold uppercase tracking-[0.28em] text-muted-foreground">
                  Confirm password
                </label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground/50" />
                  <input
                    type={showConfirm ? "text" : "password"}
                    placeholder="Repeat your password"
                    value={confirm}
                    onChange={(e) => setConfirm(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && handleReset()}
                    disabled={!token}
                    autoComplete="new-password"
                    className={`h-11 w-full rounded-sm border bg-card pl-10 pr-11 text-sm outline-none transition placeholder:text-muted-foreground/40 disabled:opacity-50 ${mismatch ? "border-destructive/50 focus:border-destructive/50 focus:ring-destructive/15" : "focus:border-gold"}`}
                  />
                  <button
                    type="button"
                    tabIndex={-1}
                    onClick={() => setShowConfirm(!showConfirm)}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-muted-foreground/50 hover:text-foreground transition-colors"
                  >
                    {showConfirm ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                  </button>
                </div>
                {mismatch && (
                  <p className="mt-1 text-xs text-destructive">Passwords don&apos;t match</p>
                )}
              </div>

              <button
                onClick={handleReset}
                disabled={loading || !canSubmit}
                className="mt-1 btn-lux w-full disabled:pointer-events-none disabled:opacity-40"
              >
                {loading ? (
                  <>
                    <span className="size-4 animate-spin rounded-full border border-ivory/30 border-t-ivory" />
                    Updating…
                  </>
                ) : (
                  <>Update password <ArrowRight className="size-4" /></>
                )}
              </button>
            </div>
          )}
        </div>

    </AuthShell>
  );
}
