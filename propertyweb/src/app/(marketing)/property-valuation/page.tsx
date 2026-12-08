"use client";

import { useState } from "react";
import Link from "next/link";
import { Input } from "@/components/ui/input";
import { PageIntro } from "@/components/site/page-intro";
import { apiFetch } from "@/lib/api";
import { track } from "@/lib/track";
import { formatINR } from "@/lib/format";
import { HoneypotField } from "@/components/site/honeypot-field";
import { Field, PHONE_RE, selectClass, taggedMessage, useCatalog } from "@/components/leads/lead-form-bits";

type Comp = { price: number; areaSqft: number | null; locality?: string | null };
type Estimate = { low: number; high: number; perSqft: number; comps: number } | { comps: number; manual: true };

const MIN_COMPS = 3;

function median(xs: number[]) {
  const s = [...xs].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
}

export default function PropertyValuationPage() {
  const { types, localities } = useCatalog();
  const [purpose, setPurpose] = useState<"sell" | "rent">("sell");
  const [localitySlug, setLocalitySlug] = useState("");
  const [typeSlug, setTypeSlug] = useState("");
  const [area, setArea] = useState("");
  const [bedrooms, setBedrooms] = useState("");
  const [age, setAge] = useState("");
  const [estimate, setEstimate] = useState<Estimate | null>(null);
  const [estimating, setEstimating] = useState(false);

  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [website, setWebsite] = useState("");
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const areaNum = Number(area);
  const localityName = localities.find((l) => l.slug === localitySlug)?.name ?? "";
  const typeName = types.find((t) => t.slug === typeSlug)?.name ?? "";
  const canEstimate = !!localitySlug && areaNum > 0 && !estimating;
  const phoneOk = PHONE_RE.test(phone.trim());

  async function runEstimate() {
    setEstimating(true);
    setError(null);
    try {
      const qs = new URLSearchParams({ purpose, locality: localitySlug, size: "50" });
      if (typeSlug) qs.set("type", typeSlug);
      const data = await apiFetch<{ content?: Comp[] }>(`/api/public/properties?${qs}`);
      const rates = (data?.content ?? [])
        .filter((p) => Number(p.price) > 0 && Number(p.areaSqft) > 0)
        .map((p) => Number(p.price) / Number(p.areaSqft));
      if (rates.length >= MIN_COMPS) {
        const perSqft = median(rates);
        const mid = perSqft * areaNum;
        setEstimate({ low: Math.round(mid * 0.9), high: Math.round(mid * 1.1), perSqft: Math.round(perSqft), comps: rates.length });
      } else {
        setEstimate({ comps: rates.length, manual: true });
      }
    } catch {
      setEstimate({ comps: 0, manual: true });
    } finally {
      setEstimating(false);
    }
  }

  async function submitLead() {
    setLoading(true);
    setError(null);
    const est =
      estimate && "low" in estimate
        ? `${formatINR(estimate.low)} – ${formatINR(estimate.high)}${purpose === "rent" ? " /month" : ""} (₹${estimate.perSqft}/sqft, ${estimate.comps} comps)`
        : "Manual estimate needed (not enough comparable listings)";
    try {
      await apiFetch<{ ok: boolean }>("/api/public/contact", {
        body: {
          name: name.trim(),
          phone: phone.trim(),
          email: email.trim() || null,
          website,
          message: taggedMessage("[VALUATION]", [
            ["Wants to", purpose],
            ["Locality", localityName],
            ["Property type", typeName || "Not specified"],
            ["Area", `${areaNum} sqft`],
            ["Bedrooms", bedrooms],
            ["Age", age],
            ["Instant estimate", est],
          ]),
        },
      });
      track("generate_lead", { lead_source: "valuation" });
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
        watermark={"Valuation"}
        eyebrow="Valuation"
        title="What is your property"
        accent="worth today?"
        breadcrumb={[{ label: "Home", href: "/" }, { label: "Valuation" }]}
        lead="An instant indication drawn from verified listings in your neighbourhood, followed — if you wish — by a detailed report from our team."
      />
      <div className="mx-auto grid max-w-7xl gap-16 px-6 py-16 lg:grid-cols-12 lg:px-10 lg:py-24">
        <section className="lg:col-span-4">
          <p className="eyebrow">Method</p>
          <p className="mt-6 font-display text-[1.6rem] font-light leading-snug">
            We take the median price per square foot of comparable, admin-verified listings in your locality, then
            apply a ten percent band either side.
          </p>
          <div className="gold-rule-left mt-8 w-24" />
          <p className="mt-8 text-sm leading-7 text-muted-foreground">
            Floor, facing, condition and amenities move the real value. For an exact figure, request the detailed report.
          </p>
          <div className="mt-10 border-t border-border pt-8">
            <p className="eyebrow">Ready to sell or let?</p>
            <p className="mt-3 text-sm leading-7 text-muted-foreground">List free and reach verified buyers and tenants.</p>
            <Link href="/list-your-property" className="link-lux mt-6 inline-block">List your property</Link>
          </div>
        </section>

        <section className="space-y-8 lg:col-span-8">
          <div className="border border-border bg-card p-8 md:p-10 ">
            <h2 className="mb-8 flex items-center gap-3 text-[1.9rem] font-normal leading-tight">About your property</h2>
            <div className="space-y-4">
              <div className="flex gap-8 border-b border-border">
                {(["sell", "rent"] as const).map((p) => (
                  <button key={p} type="button" aria-pressed={purpose === p}
                    onClick={() => { setPurpose(p); setEstimate(null); }}
                    className={`-mb-px border-b pb-3 text-[11px] font-semibold uppercase tracking-[0.24em] transition-colors ${purpose === p ? "border-gold text-foreground" : "border-transparent text-muted-foreground hover:text-foreground"}`}>
                    {p === "sell" ? "To sell" : "To let"}
                  </button>
                ))}
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <Field label="Locality *">
                  <select className={selectClass} value={localitySlug}
                    onChange={(e) => { setLocalitySlug(e.target.value); setEstimate(null); }}>
                    <option value="">Select locality</option>
                    {localities.map((l) => (
                      <option key={l.slug} value={l.slug}>{l.name}</option>
                    ))}
                  </select>
                </Field>
                <Field label="Property type">
                  <select className={selectClass} value={typeSlug}
                    onChange={(e) => { setTypeSlug(e.target.value); setEstimate(null); }}>
                    <option value="">Any</option>
                    {types.map((t) => (
                      <option key={t.slug} value={t.slug}>{t.name}</option>
                    ))}
                  </select>
                </Field>
                <Field label="Built-up / plot area (sqft) *">
                  <Input inputMode="numeric" placeholder="e.g. 1100" value={area}
                    onChange={(e) => { setArea(e.target.value.replace(/[^0-9]/g, "").slice(0, 7)); setEstimate(null); }} />
                </Field>
                <Field label="Bedrooms">
                  <select className={selectClass} value={bedrooms} onChange={(e) => setBedrooms(e.target.value)}>
                    <option value="">Not applicable</option>
                    {["1", "2", "3", "4", "5+"].map((b) => (
                      <option key={b} value={`${b} BHK`}>{b} BHK</option>
                    ))}
                  </select>
                </Field>
                <Field label="Age of property">
                  <select className={selectClass} value={age} onChange={(e) => setAge(e.target.value)}>
                    <option value="">Not specified</option>
                    <option>Under construction</option>
                    <option>0–5 years</option>
                    <option>5–10 years</option>
                    <option>10–20 years</option>
                    <option>20+ years</option>
                  </select>
                </Field>
              </div>
              <button type="button" className="btn-lux disabled:pointer-events-none disabled:opacity-40" disabled={!canEstimate} onClick={runEstimate}>
                {estimating ? "Calculating…" : "Get instant estimate"}
              </button>

              {estimate ? (
                <div className="border border-gold/50 bg-accent-soft p-4 text-sm">
                  {"low" in estimate ? (
                    <>
                      <div className="text-[10px] font-semibold uppercase tracking-[0.28em] text-primary">
                        Estimated {purpose === "rent" ? "monthly rent" : "price"}
                      </div>
                      <div className="mt-3 font-display text-[2.4rem] leading-none">
                        {formatINR(estimate.low)} – {formatINR(estimate.high)}
                        {purpose === "rent" ? <span className="text-sm font-normal"> /month</span> : null}
                      </div>
                      <p className="mt-1 text-xs text-muted-foreground">
                        Based on a median of ₹{estimate.perSqft.toLocaleString("en-IN")}/sqft across {estimate.comps} live
                        listings in {localityName}. Indicative only; floor, facing, condition and amenities change the
                        real value.
                      </p>
                    </>
                  ) : (
                    <p>
                      Not enough comparable listings in {localityName} yet for an automatic estimate. Leave your number
                      and we&apos;ll call with a manual estimate.
                    </p>
                  )}
                </div>
              ) : null}
            </div>
          </div>

          {estimate ? (
            <div className="border border-border bg-card p-8 md:p-10 ">
              <h2 className="mb-8 flex items-center gap-3 text-[1.9rem] font-normal leading-tight">Get a detailed valuation report</h2>
              <div className="space-y-4">
                {error ? (
                  <div className="border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive">{error}</div>
                ) : null}
                {done ? (
                  <div className="flex flex-col items-center gap-3 border border-gold/50 bg-accent-soft p-6 text-center text-sm">
                    <div className="font-semibold">Request received</div>
                    <p className="text-muted-foreground">
                      Our team will call you on <span className="font-medium text-foreground">{phone}</span>.
                    </p>
                  </div>
                ) : (
                  <>
                    <HoneypotField value={website} onChange={setWebsite} />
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
                    <button type="button" className="btn-lux disabled:pointer-events-none disabled:opacity-40" disabled={!name.trim() || !phoneOk || loading} onClick={submitLead}>
                      {loading ? "Submitting…" : "Request free report"}
                    </button>
                  </>
                )}
              </div>
            </div>
          ) : null}
        </section>
      </div>
    </div>
  );
}
