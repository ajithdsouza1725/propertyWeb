"use client";

import Link from "next/link";
import { AuthShell } from "@/components/site/auth-shell";
import { useState } from "react";
import { apiFetch } from "@/lib/api";
import { Mail, Phone, ArrowRight } from "lucide-react";

export default function ForgotPasswordPage() {
  const [identifier, setIdentifier] = useState("");
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit() {
    if (!identifier.trim()) return;
    setLoading(true);
    setError(null);
    try {
      await apiFetch<{ ok: boolean }>("/api/auth/forgot-password", {
        body: { identifier: identifier.trim() },
      });
      setDone(true);
    } catch (e: unknown) {
      const err = e as { message?: string };
      setError(err?.message ?? "Request failed. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthShell
      eyebrow="Account"
      title="Forgotten your"
      accent="password?"
      lead="Enter your registered email or phone and we will send a reset link."
      panelTitle="Reset your"
      panelAccent="password"
      panelNote="For your security, reset links expire and can be used only once."
      footer={<Link href="/login" className="link-lux">Back to sign in</Link>}
    >
      <div className="border border-border bg-card p-7 md:p-8">
          {done ? (
            /* ── Success state ── */
            <div className="flex flex-col items-center gap-4 py-4 text-center">
              <div>
                <h2 className="font-display text-3xl font-normal">Check your inbox.</h2>
                <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
                  If an account exists for{" "}
                  <span className="font-medium text-foreground">{identifier}</span>, a reset link
                  has been sent. Check your email (and spam folder).
                </p>
                <p className="mt-2 text-xs text-muted-foreground">
                  In development, the link is printed in the backend server logs.
                </p>
              </div>
              <button
                onClick={() => { setDone(false); setIdentifier(""); }}
                className="mt-1 text-xs text-muted-foreground underline underline-offset-2 hover:text-foreground"
              >
                Try a different email or phone
              </button>
            </div>
          ) : (
            /* ── Form ── */
            <div className="space-y-4">
              {error && (
                <div className="border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive">
                  {error}
                </div>
              )}

              <div>
                <label className="mb-1.5 block text-[10px] font-semibold uppercase tracking-[0.28em] text-muted-foreground">
                  Email or phone number
                </label>
                <div className="relative">
                  {identifier.includes("@") ? (
                    <Mail className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground/50" />
                  ) : (
                    <Phone className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground/50" />
                  )}
                  <input
                    type="text"
                    placeholder="you@email.com or 9876543210"
                    value={identifier}
                    onChange={(e) => setIdentifier(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && handleSubmit()}
                    autoComplete="username"
                    className="h-11 w-full rounded-sm border bg-card pl-10 pr-4 text-sm outline-none transition placeholder:text-muted-foreground/40 focus:border-gold"
                  />
                </div>
              </div>

              <button
                onClick={handleSubmit}
                disabled={loading || !identifier.trim()}
                className="btn-lux w-full disabled:pointer-events-none disabled:opacity-40"
              >
                {loading ? (
                  <>
                    <span className="size-4 animate-spin rounded-full border border-ivory/30 border-t-ivory" />
                    Sending…
                  </>
                ) : (
                  <>Send reset link <ArrowRight className="size-4" /></>
                )}
              </button>
            </div>
          )}
        </div>

    </AuthShell>
  );
}
