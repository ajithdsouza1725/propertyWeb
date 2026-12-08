"use client";

import { useState } from "react";
import Link from "next/link";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { PageIntro } from "@/components/site/page-intro";
import { apiFetch } from "@/lib/api";
import { track } from "@/lib/track";
import { HoneypotField } from "@/components/site/honeypot-field";
import { Field, PHONE_RE, selectClass, taggedMessage, useCatalog } from "@/components/leads/lead-form-bits";

export default function PostRequirementPage() {
  const { types, localities } = useCatalog();
  const [purpose, setPurpose] = useState<"buy" | "rent">("buy");
  const [type, setType] = useState("");
  const [areas, setAreas] = useState<string[]>([]);
  const [otherArea, setOtherArea] = useState("");
  const [budgetMin, setBudgetMin] = useState("");
  const [budgetMax, setBudgetMax] = useState("");
  const [bedrooms, setBedrooms] = useState("");
  const [timeline, setTimeline] = useState("");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [notes, setNotes] = useState("");
  const [website, setWebsite] = useState("");
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const phoneOk = PHONE_RE.test(phone.trim());
  const canSubmit = !!name.trim() && phoneOk && !loading;

  function toggleArea(n: string) {
    setAreas((a) => (a.includes(n) ? a.filter((x) => x !== n) : [...a, n]));
  }

  async function submit() {
    setLoading(true);
    setError(null);
    const allAreas = [...areas, otherArea.trim()].filter(Boolean).join(", ");
    const unit = purpose === "rent" ? " /month" : "";
    try {
      await apiFetch<{ ok: boolean }>("/api/public/contact", {
        body: {
          name: name.trim(),
          phone: phone.trim(),
          email: email.trim() || null,
          website,
          message: taggedMessage(
            "[REQUIREMENT]",
            [
              ["Looking to", purpose],
              ["Property type", type || "Any"],
              ["Preferred areas", allAreas || "Any"],
              ["Budget", budgetMin || budgetMax ? `₹${budgetMin || "0"} – ₹${budgetMax || "open"}${unit}` : "Not specified"],
              ["Bedrooms", bedrooms],
              ["Timeline", timeline],
            ],
            notes,
          ),
        },
      });
      track("generate_lead", { lead_source: "requirement" });
      setDone(true);
    } catch (e: unknown) {
      setError((e as { message?: string })?.message ?? "Submit failed. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="bg-background">
      <PageIntro
        watermark={"Wishlist"}
        eyebrow="Private Search"
        title="Tell us what you are"
        accent="looking for"
        breadcrumb={[{ label: "Home", href: "/" }, { label: "Private search" }]}
        lead="Share your budget and preferred neighbourhoods. We review new and off-market properties every day and call you only with what fits — at no charge."
      />
      <div className="mx-auto grid max-w-7xl gap-16 px-6 py-16 lg:grid-cols-12 lg:px-10 lg:py-24">
        <section className="lg:col-span-4">
          <p className="eyebrow">How it works</p>
          <ol className="mt-6 border-t border-border">
            {[
              ["Brief us", "Two minutes: budget, area, type and timeline."],
              ["We shortlist", "Verified matches only, including new arrivals."],
              ["You visit", "A call first, then visits to what genuinely fits."],
            ].map(([t, d], i) => (
              <li key={t} className="grid grid-cols-[2.5rem_1fr] gap-3 border-b border-border py-6">
                <span className="numeral text-xl">{["I", "II", "III"][i]}</span>
                <div>
                  <h3 className="text-[1.35rem] font-normal leading-tight">{t}</h3>
                  <p className="mt-1.5 text-sm leading-6 text-muted-foreground">{d}</p>
                </div>
              </li>
            ))}
          </ol>
          <Link href="/listings" className="link-lux mt-8 inline-block">Browse properties</Link>
        </section>

        <section className="lg:col-span-8">
          <div className="border border-border bg-card p-8 md:p-12">
            <h2 className="text-[2.2rem] font-normal leading-tight">Your <em className="font-light text-primary">brief</em></h2>
            <div className="gold-rule-left mb-10 mt-6 w-24" />
            <div className="space-y-6">
              {error ? (
                <div role="alert" className="border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive">{error}</div>
              ) : null}
              {done ? (
                <div className="flex flex-col items-center gap-3 border border-gold/50 bg-accent-soft p-10 text-center text-sm">
                  <div className="font-display text-3xl">Brief received.</div>
                  <p className="text-muted-foreground">
                    We&apos;ll call you on <span className="font-medium text-foreground">{phone}</span> with matching
                    properties.
                  </p>
                  <Link href="/listings" className="font-medium underline-offset-4 hover:underline">
                    Browse listings meanwhile →
                  </Link>
                </div>
              ) : (
                <>
                  <HoneypotField value={website} onChange={setWebsite} />
                  <div className="flex gap-8 border-b border-border">
                    {(["buy", "rent"] as const).map((p) => (
                      <button
                        key={p}
                        type="button"
                        aria-pressed={purpose === p}
                        onClick={() => setPurpose(p)}
                        className={`-mb-px border-b pb-3 text-[11px] font-semibold uppercase tracking-[0.24em] transition-colors ${
                          purpose === p ? "border-gold text-foreground" : "border-transparent text-muted-foreground hover:text-foreground"
                        }`}
                      >
                        {p === "buy" ? "To buy" : "To rent"}
                      </button>
                    ))}
                  </div>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <Field label="Property type">
                      <select className={selectClass} value={type} onChange={(e) => setType(e.target.value)}>
                        <option value="">Any</option>
                        {types.map((t) => (
                          <option key={t.slug} value={t.name}>{t.name}</option>
                        ))}
                      </select>
                    </Field>
                    <Field label="Bedrooms">
                      <select className={selectClass} value={bedrooms} onChange={(e) => setBedrooms(e.target.value)}>
                        <option value="">Any / not applicable</option>
                        {["1", "2", "3", "4", "5+"].map((b) => (
                          <option key={b} value={`${b} BHK`}>{b} BHK</option>
                        ))}
                      </select>
                    </Field>
                  </div>
                  <Field label="Preferred areas">
                    {localities.length > 0 ? (
                      <div className="flex max-h-36 flex-wrap gap-2 overflow-y-auto">
                        {localities.map((l) => (
                          <button
                            key={l.slug}
                            type="button"
                            onClick={() => toggleArea(l.name)}
                            className={`border px-3 py-1.5 text-[11px] tracking-[0.06em] transition-colors ${
                              areas.includes(l.name)
                                ? "border-ink bg-ink text-ivory"
                                : "border-border hover:border-gold"
                            }`}
                          >
                            {l.name}
                          </button>
                        ))}
                      </div>
                    ) : null}
                  </Field>
                  <Input
                    placeholder="Other areas (optional)"
                    value={otherArea}
                    maxLength={200}
                    onChange={(e) => setOtherArea(e.target.value)}
                  />
                  <div className="grid gap-3 sm:grid-cols-3">
                    <Field label={`Min budget (₹${purpose === "rent" ? "/month" : ""})`}>
                      <Input inputMode="numeric" placeholder="e.g. 3000000" value={budgetMin}
                        onChange={(e) => setBudgetMin(e.target.value.replace(/[^0-9]/g, "").slice(0, 12))} />
                    </Field>
                    <Field label={`Max budget (₹${purpose === "rent" ? "/month" : ""})`}>
                      <Input inputMode="numeric" placeholder="e.g. 6000000" value={budgetMax}
                        onChange={(e) => setBudgetMax(e.target.value.replace(/[^0-9]/g, "").slice(0, 12))} />
                    </Field>
                    <Field label="When do you need it?">
                      <select className={selectClass} value={timeline} onChange={(e) => setTimeline(e.target.value)}>
                        <option value="">Not sure</option>
                        <option>Immediately</option>
                        <option>Within 1 month</option>
                        <option>1–3 months</option>
                        <option>3–6 months</option>
                        <option>Just exploring</option>
                      </select>
                    </Field>
                  </div>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <Input placeholder="Your name *" maxLength={100} value={name} onChange={(e) => setName(e.target.value)} />
                    <div>
                      <Input placeholder="Phone *" maxLength={20} value={phone} onChange={(e) => setPhone(e.target.value)} />
                      {phone.length > 0 && !phoneOk && (
                        <p className="mt-1 text-xs text-destructive">Enter a valid phone number</p>
                      )}
                    </div>
                  </div>
                  <Input placeholder="Email (optional)" type="email" maxLength={160} value={email}
                    onChange={(e) => setEmail(e.target.value)} />
                  <Textarea placeholder="Anything else? (facing, floor, parking, near school…)" rows={3}
                    maxLength={1500} value={notes} onChange={(e) => setNotes(e.target.value)} />
                  <button type="button" className="btn-lux disabled:pointer-events-none disabled:opacity-40" disabled={!canSubmit} onClick={submit}>
                    {loading ? "Sending…" : "Send my brief"}
                  </button>
                  <p className="text-xs text-muted-foreground">
                    By submitting you agree to be contacted about your requirement. See our{" "}
                    <Link href="/privacy" className="underline">Privacy Policy</Link>.
                  </p>
                </>
              )}
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
