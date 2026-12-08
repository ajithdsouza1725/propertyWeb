"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Input } from "@/components/ui/input";
import { PageIntro } from "@/components/site/page-intro";
import { apiFetch } from "@/lib/api";
import { track } from "@/lib/track";
import { formatINR } from "@/lib/format";
import { EmiCalculator } from "@/components/property/emi-calculator";
import { HoneypotField } from "@/components/site/honeypot-field";
import { Field, PHONE_RE, selectClass, taggedMessage } from "@/components/leads/lead-form-bits";

const ELIGIBILITY_RATE = 8.5; // % per year
const ELIGIBILITY_YEARS = 20;
const FOIR = 0.5; // share of monthly income banks typically allow for all EMIs

const digits = (v: string, max = 12) => v.replace(/[^0-9]/g, "").slice(0, max);

export default function HomeLoanPage() {
  const [price, setPrice] = useState("5000000");
  const [income, setIncome] = useState("");
  const [existingEmi, setExistingEmi] = useState("");

  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [loanAmount, setLoanAmount] = useState("");
  const [incomeType, setIncomeType] = useState("Salaried");
  const [city, setCity] = useState("Mangalore");
  const [website, setWebsite] = useState("");
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const priceNum = Number(price) || 0;
  const eligibility = useMemo(() => {
    const capacity = (Number(income) || 0) * FOIR - (Number(existingEmi) || 0);
    if (capacity <= 0) return null;
    const r = ELIGIBILITY_RATE / 100 / 12;
    const n = ELIGIBILITY_YEARS * 12;
    const maxLoan = (capacity * (Math.pow(1 + r, n) - 1)) / (r * Math.pow(1 + r, n));
    return { capacity: Math.round(capacity), maxLoan: Math.round(maxLoan / 10000) * 10000 };
  }, [income, existingEmi]);

  const phoneOk = PHONE_RE.test(phone.trim());

  async function submit() {
    setLoading(true);
    setError(null);
    try {
      await apiFetch<{ ok: boolean }>("/api/public/contact", {
        body: {
          name: name.trim(),
          phone: phone.trim(),
          email: email.trim() || null,
          website,
          message: taggedMessage("[HOME LOAN]", [
            ["Loan amount needed", loanAmount ? formatINR(Number(loanAmount)) : "Not specified"],
            ["Income type", incomeType],
            ["City", city.trim()],
            ["Monthly income", income ? formatINR(Number(income)) : null],
            ["Existing EMIs", existingEmi ? formatINR(Number(existingEmi)) : null],
            ["Indicative eligibility", eligibility ? formatINR(eligibility.maxLoan) : null],
          ]),
        },
      });
      track("generate_lead", { lead_source: "home_loan" });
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
        watermark={"Finance"}
        eyebrow="Finance"
        title="Plan the"
        accent="finance"
        breadcrumb={[{ label: "Home", href: "/" }, { label: "Home loan" }]}
        lead="Work out your monthly EMI, see roughly what lenders may offer, and request an introduction to our lending partners when you are ready."
      />
      <div className="mx-auto max-w-7xl px-6 py-16 lg:px-10 lg:py-24">
      <div className="grid gap-12 lg:grid-cols-12">
        <section className="space-y-8 lg:col-span-7">
          <div className="border border-border bg-card p-8 md:p-10 ">
            <div className="space-y-3">
              <Field label="Property price (₹)">
                <Input inputMode="numeric" value={price} onChange={(e) => setPrice(digits(e.target.value))} />
              </Field>
              <p className="text-xs text-muted-foreground">{priceNum > 0 ? formatINR(priceNum) : "Enter a price"}</p>
            </div>
          </div>
          {priceNum > 0 ? <EmiCalculator key={priceNum} propertyPrice={priceNum} /> : null}

          <div className="border border-border bg-card p-8 md:p-10 ">
            <h2 className="mb-8 flex items-center gap-3 text-[1.9rem] font-normal leading-tight">How much can I borrow?</h2>
            <div className="space-y-3">
              <div className="grid gap-3 sm:grid-cols-2">
                <Field label="Monthly take-home income (₹)">
                  <Input inputMode="numeric" placeholder="e.g. 80000" value={income}
                    onChange={(e) => setIncome(digits(e.target.value, 9))} />
                </Field>
                <Field label="Existing EMIs per month (₹)">
                  <Input inputMode="numeric" placeholder="e.g. 5000" value={existingEmi}
                    onChange={(e) => setExistingEmi(digits(e.target.value, 9))} />
                </Field>
              </div>
              {income ? (
                eligibility ? (
                  <div className="border border-gold/50 bg-accent-soft p-4 text-sm">
                    <div className="text-xs uppercase tracking-wide text-muted-foreground">Indicative loan eligibility</div>
                    <div className="mt-1 text-2xl font-semibold">{formatINR(eligibility.maxLoan)}</div>
                    <p className="mt-1 text-xs text-muted-foreground">
                      EMI capacity about {formatINR(eligibility.capacity)}/month (50% of income minus existing EMIs), at{" "}
                      {ELIGIBILITY_RATE}% for {ELIGIBILITY_YEARS} years.
                    </p>
                  </div>
                ) : (
                  <p className="text-sm text-destructive">Existing EMIs already use up the typical limit for this income.</p>
                )
              ) : null}
            </div>
          </div>
        </section>

        <section className="lg:col-span-5">
          <div className="border border-border bg-card p-8 md:p-10 lg:sticky lg:top-28">
            <h2 className="mb-8 flex items-center gap-3 text-[1.9rem] font-normal leading-tight">Get home loan help</h2>
            <div className="space-y-4">
              {error ? (
                <div className="border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive">{error}</div>
              ) : null}
              {done ? (
                <div className="flex flex-col items-center gap-3 border border-gold/50 bg-accent-soft p-6 text-center text-sm">
                  <div className="font-semibold">Request received</div>
                  <p className="text-muted-foreground">
                    We&apos;ll call you on <span className="font-medium text-foreground">{phone}</span> to discuss loan options.
                  </p>
                  <Link href="/listings?purpose=buy" className="font-medium underline-offset-4 hover:underline">
                    Browse properties for sale →
                  </Link>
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
                  <div className="grid gap-3 sm:grid-cols-2">
                    <Field label="Loan amount needed (₹)">
                      <Input inputMode="numeric" placeholder={eligibility ? String(eligibility.maxLoan) : "e.g. 4000000"}
                        value={loanAmount} onChange={(e) => setLoanAmount(digits(e.target.value))} />
                    </Field>
                    <Field label="Income type">
                      <select className={selectClass} value={incomeType} onChange={(e) => setIncomeType(e.target.value)}>
                        <option>Salaried</option>
                        <option>Self-employed / Business</option>
                        <option>NRI</option>
                      </select>
                    </Field>
                  </div>
                  <Field label="City">
                    <Input maxLength={80} value={city} onChange={(e) => setCity(e.target.value)} />
                  </Field>
                  <button type="button" className="btn-lux disabled:pointer-events-none disabled:opacity-40" disabled={!name.trim() || !phoneOk || loading} onClick={submit}>
                    {loading ? "Submitting…" : "Get a call back"}
                  </button>
                  <p className="text-xs leading-5 text-muted-foreground">
                    Figures on this page are indicative only and are not a loan offer. Actual eligibility, interest
                    rate and amount are decided by the lender after checking your documents and credit history.
                  </p>
                </>
              )}
            </div>
          </div>
        </section>
      </div>
      </div>
    </div>
  );
}
