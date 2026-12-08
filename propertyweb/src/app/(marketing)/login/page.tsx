"use client";

import Link from "next/link";
import { AuthShell } from "@/components/site/auth-shell";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { getApiErrorMessage } from "@/lib/api";
import { notifyAuthChanged } from "@/lib/auth";
import { redirectPathForRole } from "@/components/auth/role-login-form";
import { WhatsAppOtpLogin } from "@/components/auth/whatsapp-otp-login";
import { User, Lock, Eye, EyeOff, ArrowRight, MessageCircle } from "lucide-react";


/**
 * Where to go after login: the page that sent the user here (?redirect= from the
 * middleware, ?next= from Save/Enquire buttons). Only same-site paths are accepted, so the
 * parameter cannot be used to bounce users to another website.
 */
function safeReturnPath(): string | null {
  if (typeof window === "undefined") return null;
  const params = new URLSearchParams(window.location.search);
  const target = params.get("redirect") ?? params.get("next");
  if (!target || !target.startsWith("/") || target.startsWith("//") || target.startsWith("/\\")) return null;
  if (target.startsWith("/login") || target.startsWith("/signup")) return null;
  return target;
}

export default function MainLoginPage() {
  const router = useRouter();
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [mode, setMode] = useState<"password" | "whatsapp">("password");

  function afterSignIn(role: string) {
    notifyAuthChanged();
    router.refresh();
    router.push(safeReturnPath() ?? redirectPathForRole(role));
  }

  async function handleLogin() {
    if (!identifier.trim() || !password.trim()) return;
    setLoading(true);
    setError(null);
    try {
      // Call Next.js auth proxy — sets httpOnly cookie.
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          identifier: identifier.trim(),
          password: password.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok || data.error) {
        setError(data.error ?? "Login failed. Check your email/phone and password.");
        return;
      }
      afterSignIn(data.role ?? "");
    } catch (e: unknown) {
      setError(getApiErrorMessage(e, "Login failed. Check your email/phone and password."));
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthShell
      eyebrow="Sign in"
      title="Welcome"
      accent="back"
      lead="One sign-in for buyers, owners, agents and our team."
      panelTitle="Sign in to"
      panelAccent="RohanReality"
      panelNote="Save properties, track your enquiries and get alerts when a matching home is listed."
    >
      <div>
            {mode === "whatsapp" ? (
              <WhatsAppOtpLogin onSuccess={afterSignIn} onCancel={() => setMode("password")} />
            ) : (
            <>
            {error && (
              <div className="mb-5 border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive">
                {error}
              </div>
            )}

            <div className="space-y-4">
              {/* Identifier */}
              <div>
                <label className="mb-1.5 block text-[10px] font-semibold uppercase tracking-[0.28em] text-muted-foreground">
                  Email or phone
                </label>
                <div className="relative">
                  <User className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground/50" />
                  <input
                    type="text"
                    placeholder="you@email.com or 9876543210"
                    value={identifier}
                    onChange={(e) => setIdentifier(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && handleLogin()}
                    autoComplete="username"
                    className="h-11 w-full rounded-sm border bg-card pl-10 pr-4 text-sm outline-none transition placeholder:text-muted-foreground/40 focus:border-gold"
                  />
                </div>
              </div>

              {/* Password */}
              <div>
                <div className="mb-1.5 flex items-center justify-between">
                  <label className="text-[10px] font-semibold uppercase tracking-[0.28em] text-muted-foreground">Password</label>
                  <Link href="/forgot-password" className="text-xs text-muted-foreground hover:text-primary transition-colors">
                    Forgot password?
                  </Link>
                </div>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground/50" />
                  <input
                    type={showPw ? "text" : "password"}
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && handleLogin()}
                    autoComplete="current-password"
                    className="h-11 w-full rounded-sm border bg-card pl-10 pr-11 text-sm outline-none transition placeholder:text-muted-foreground/40 focus:border-gold"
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
              </div>

              {/* Submit */}
              <button
                onClick={handleLogin}
                disabled={loading || !identifier.trim() || !password.trim()}
                className="mt-1 btn-lux w-full disabled:pointer-events-none disabled:opacity-40"
              >
                {loading ? (
                  <>
                    <span className="size-4 animate-spin rounded-full border border-ivory/30 border-t-ivory" />
                    Signing in…
                  </>
                ) : (
                  <>Sign in <ArrowRight className="size-4" /></>
                )}
              </button>

              <div className="flex items-center gap-3 py-1 text-[10px] uppercase tracking-[0.28em] text-muted-foreground">
                <span className="h-px flex-1 bg-border" />
                or
                <span className="h-px flex-1 bg-border" />
              </div>
              <button
                type="button"
                onClick={() => {
                  setError(null);
                  setMode("whatsapp");
                }}
                className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-sm border border-ink/25 text-[11px] font-semibold uppercase tracking-[0.18em] transition hover:border-gold hover:text-primary"
              >
                <MessageCircle className="size-4" /> Login with WhatsApp OTP
              </button>
            </div>
            </>
            )}

            <p className="mt-8 border-t border-border pt-6 text-sm text-muted-foreground">
              New to RohanReality?{" "}
              <Link href="/signup" className="link-lux ml-2">
                Create an account
              </Link>
            </p>
          </div>
    </AuthShell>
  );
}
