"use client";

import Link from "next/link";
import { AuthShell } from "@/components/site/auth-shell";
import { useRouter } from "next/navigation";
import { useState, useSyncExternalStore } from "react";
import { apiFetch, getApiErrorMessage } from "@/lib/api";
import { notifyAuthChanged } from "@/lib/auth";
import { trackEvent } from "@/lib/track";
import { Home, Building2, Eye, EyeOff, User, Mail, Phone, Lock, ArrowRight } from "lucide-react";

type Path = "buyer" | "seller";

const PATH_CONFIG: Record<
  Path,
  {
    role: string;
    icon: React.ElementType;
    title: string;
    desc: string;
    perks: string[];
    accent: "primary" | "gold";
  }
> = {
  buyer: {
    role: "buyer",
    icon: Home,
    title: "I'm looking to buy or rent",
    desc: "Browse listings, save favourites, track enquiries.",
    perks: ["Save favourite properties", "Track your enquiries", "New-listing notifications"],
    accent: "primary",
  },
  seller: {
    role: "owner",
    icon: Building2,
    title: "I want to list my property",
    desc: "Post listings, manage leads, grow your business.",
    perks: ["Post unlimited listings", "Verified buyer leads", "Manage enquiries in one place"],
    accent: "gold",
  },
};

function Field({
  icon: Icon,
  label,
  type = "text",
  placeholder,
  value,
  onChange,
  autoComplete,
  hint,
}: {
  icon: React.ElementType;
  label: string;
  type?: string;
  placeholder: string;
  value: string;
  onChange: (v: string) => void;
  autoComplete?: string;
  hint?: React.ReactNode;
}) {
  const [showPw, setShowPw] = useState(false);
  const isPassword = type === "password";
  return (
    <div>
      <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
        {label}
      </label>
      <div className="relative">
        <Icon className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground/60" />
        <input
          type={isPassword && showPw ? "text" : type}
          placeholder={placeholder}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          autoComplete={autoComplete}
          className="h-11 w-full rounded-sm border bg-card pl-10 pr-10 text-sm transition-colors placeholder:text-muted-foreground/50 focus:border-gold focus:outline-none"
        />
        {isPassword && (
          <button
            type="button"
            tabIndex={-1}
            onClick={() => setShowPw(!showPw)}
            className="absolute right-3.5 top-1/2 -translate-y-1/2 text-muted-foreground/60 transition-colors hover:text-foreground"
            aria-label={showPw ? "Hide password" : "Show password"}
          >
            {showPw ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
          </button>
        )}
      </div>
      {hint}
    </div>
  );
}

const noopSubscribe = () => () => {};
function readUrlPath(): Path | null {
  return new URLSearchParams(window.location.search).get("type") === "seller" ? "seller" : null;
}

export default function SignupPage() {
  const router = useRouter();
  // "List your property" links open the form on the seller option (/signup?type=seller).
  // Read on the client only; the user's own choice wins afterwards.
  const urlPath = useSyncExternalStore(noopSubscribe, readUrlPath, () => null);
  const [chosenPath, setPath] = useState<Path | null>(null);
  const path: Path = chosenPath ?? urlPath ?? "buyer";
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const cfg = PATH_CONFIG[path];

  const canSubmit =
    fullName.trim().length > 0 &&
    password.length >= 8 &&
    (email.trim().length > 0 || phone.trim().length > 0);

  async function handleSignup() {
    if (!canSubmit) return;
    setLoading(true);
    setError(null);
    try {
      // Call Spring Boot signup via proxy, then login to get httpOnly cookie
      await apiFetch<unknown>("/api/auth/signup", {
        body: {
          fullName: fullName.trim(),
          email: email.trim() || null,
          phone: phone.trim() || null,
          password,
          role: cfg.role,
        },
      });
      // Auto-login after signup
      const loginRes = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          identifier: (email.trim() || phone.trim()),
          password,
        }),
      });
      const loginData = await loginRes.json();
      if (!loginRes.ok) {
        setError(loginData.error ?? "Signup succeeded but login failed.");
        return;
      }
      notifyAuthChanged();
      trackEvent("sign_up", { method: "email" });
      setSuccess(true);
      router.refresh();
      const role = (loginData.role ?? "").toLowerCase();
      if (role === "admin") router.push("/admin");
      else if (role === "owner" || role === "agent") router.push("/seller");
      else router.push("/");
    } catch (e: unknown) {
      setError(getApiErrorMessage(e, "Sign up failed. Try a different email or phone."));
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthShell
      eyebrow="Create account"
      title="Join the"
      accent="house"
      lead="Choose how you would like to use RohanReality."
      panelTitle="Create your"
      panelAccent="free account"
      panelNote="Buyers save and follow residences. Owners and agents present property to verified, serious enquirers."
      footer={
        <>
          By creating an account you agree to our{" "}
          <Link href="/terms" className="underline underline-offset-4 hover:text-foreground">Terms</Link> and{" "}
          <Link href="/privacy" className="underline underline-offset-4 hover:text-foreground">Privacy Policy</Link>.
        </>
      }
    >
      <div>
        {/* Path selector — two clean option cards, no ad-hoc gradients */}
        <div className="mb-8 grid grid-cols-2 gap-3" role="radiogroup" aria-label="Account type">
          {(Object.entries(PATH_CONFIG) as [Path, typeof PATH_CONFIG.buyer][]).map(([key, c]) => {
            const Ic = c.icon;
            const active = path === key;
            const accentClass = c.accent === "gold" ? "text-accent" : "text-primary";
            return (
              <button
                key={key}
                role="radio"
                aria-checked={active}
                onClick={() => setPath(key)}
                className={[
                  "flex flex-col items-start gap-4 border p-5 text-left transition-colors",
                  active ? "border-ink bg-ink text-ivory" : "border-border bg-card hover:border-gold",
                ].join(" ")}
              >
                <Ic className={`size-4 ${active ? "text-gold" : accentClass}`} strokeWidth={1.25} />
                <div>
                  <div className="font-display text-xl leading-tight">{c.title}</div>
                  <div className={`mt-1 text-xs leading-snug ${active ? "text-ivory/60" : "text-muted-foreground"}`}>{c.desc}</div>
                </div>
              </button>
            );
          })}
        </div>

        {/* Perks — soft row, not heavy cards */}
        <ul className="mb-5 flex flex-wrap gap-x-4 gap-y-1.5">
          {cfg.perks.map((p) => (
            <li key={p} className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <span aria-hidden className="h-px w-3 bg-gold" />
              {p}
            </li>
          ))}
        </ul>

        {/* Form */}
        <div className="border border-border bg-card p-7 md:p-8">
          {error && (
            <div
              role="alert"
              className="mb-5 border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive"
            >
              {error}
            </div>
          )}
          {success && (
            <div
              role="status"
              className="mb-5 border border-gold/40 bg-accent-soft px-4 py-3 text-sm text-primary"
            >
              Account created — signing you in…
            </div>
          )}

          <div className="space-y-4">
            <Field
              icon={User}
              label="Full name"
              placeholder="Rajan Shetty"
              value={fullName}
              onChange={setFullName}
              autoComplete="name"
            />
            <Field
              icon={Mail}
              label="Email"
              type="email"
              placeholder="you@email.com"
              value={email}
              onChange={setEmail}
              autoComplete="email"
            />
            <Field
              icon={Phone}
              label="Phone"
              placeholder="+91 98765 43210"
              value={phone}
              onChange={setPhone}
              autoComplete="tel"
            />
            <Field
              icon={Lock}
              label="Password"
              type="password"
              placeholder="Min 8 characters"
              value={password}
              onChange={setPassword}
              autoComplete="new-password"
              hint={
                password.length > 0 && password.length < 8 ? (
                  <p className="mt-1.5 text-xs text-destructive">
                    Password must be at least 8 characters
                  </p>
                ) : null
              }
            />

            <button
              onClick={handleSignup}
              disabled={loading || !canSubmit}
              className="mt-1 btn-lux w-full disabled:pointer-events-none disabled:opacity-40"
            >
              {loading ? (
                <>
                  <span className="size-4 animate-spin rounded-full border border-ivory/30 border-t-ivory" />
                  Creating account…
                </>
              ) : (
                <>
                  Create account <ArrowRight className="size-4" />
                </>
              )}
            </button>
          </div>

          <p className="mt-8 border-t border-border pt-6 text-sm text-muted-foreground">
            Already registered?{" "}
            <Link href="/login" className="link-lux ml-2">
              Sign in
            </Link>
          </p>
        </div>

      </div>
    </AuthShell>
  );
}
