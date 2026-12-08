import type { Metadata } from "next";
import Link from "next/link";
import { PageIntro } from "@/components/site/page-intro";
import { apiFetch } from "@/lib/api";
import { mergeFees, type FeeRate } from "@/lib/fees";

export const metadata: Metadata = {
  title: "Our Fees",
  description:
    "How RohanReality charges: free listing for owners, brokerage only on a successful sale or rental, GST, when fees are due and what is included.",
  alternates: { canonical: "/fees" },
};

const INCLUDED = [
  { t: "Listing verification", d: "Every listing is reviewed by our team before it goes live, and taken down if it turns out to be wrong." },
  { t: "Site visits", d: "We arrange and accompany visits at times that suit you, and follow up afterwards." },
  { t: "Document checklist", d: "We tell you which documents to collect and help you get them from the other side for your lawyer." },
  { t: "Negotiation", d: "We relay offers and help both sides agree price, payment schedule and handover date." },
  { t: "Paperwork help", d: "We coordinate the agreement, the bank (if there is a loan) and the registration appointment." },
];

function RateTable({ title, accent, rows, confirmed }: { title: string; accent: string; rows: FeeRate[]; confirmed: boolean }) {
  return (
    <div>
      <div className="relative border-b border-border pb-5">
        <h3 className="text-[1.7rem] font-light leading-none">
          {title} <em className="text-primary">{accent}</em>
        </h3>
        <span aria-hidden className="absolute -bottom-px left-0 h-px w-16 bg-gold" />
      </div>
      <dl className="divide-y divide-border border-b border-border">
        {rows.map((r) => (
          <div key={r.who} className="grid gap-2 py-6 sm:grid-cols-[1fr_auto] sm:items-baseline">
            <dt>
              <span className="text-[10.5px] font-semibold uppercase tracking-[0.26em] text-muted-foreground">{r.who}</span>
              {r.note && <span className="mt-2 block text-sm leading-6 text-muted-foreground">{r.note}</span>}
            </dt>
            <dd className="font-display text-2xl font-light sm:text-right">
              {r.rate}
              <span className="mt-1 block text-[10px] font-sans font-semibold uppercase tracking-[0.22em] text-muted-foreground">
                + GST{!confirmed && " · to be confirmed"}
              </span>
            </dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

// Re-read the admin-edited fees at most once a minute.
export const revalidate = 60;

export default async function FeesPage() {
  let fees = mergeFees(null);
  try {
    fees = mergeFees(await apiFetch<Record<string, unknown>>("/api/public/cms/fees"));
  } catch {
    // API down: show the built-in defaults.
  }
  return (
    <div className="bg-background">
      <PageIntro
        watermark="Fees"
        eyebrow="Transparent pricing"
        title="Our"
        accent="fees"
        breadcrumb={[{ label: "Home", href: "/" }, { label: "Fees" }]}
        lead="Listing is free. We charge a brokerage fee only when a sale or rental we introduced actually completes, and only on terms agreed in writing first."
      />

      {!fees.confirmed && (
        <div className="border-b border-gold/40 bg-card">
          <p className="mx-auto max-w-7xl px-6 py-4 text-sm text-muted-foreground lg:px-10">
            Our published rates are being finalised. Until then, the fee written in your agreement with us is the one that
            applies, and we will always tell you the amount before any visit.
          </p>
        </div>
      )}

      <section className="mx-auto grid max-w-7xl gap-16 px-6 py-20 lg:grid-cols-12 lg:px-10 lg:py-28">
        <div className="space-y-16 lg:col-span-8">
          <div>
            <p className="eyebrow">Owners</p>
            <h2 className="mt-4 text-[clamp(2rem,3vw,2.6rem)] font-light leading-tight">
              Listing your property is <em className="text-primary">free</em>
            </h2>
            <p className="mt-5 max-w-2xl text-[15px] leading-8 text-muted-foreground">
              Owners and agents can list a property on RohanReality at no cost. There is no fee to publish, edit or remove a
              listing. A fee applies only if you separately ask us, in writing, to represent you in a sale or to find a tenant.
            </p>
          </div>

          <RateTable title="Sale" accent="brokerage" rows={fees.sale} confirmed={fees.confirmed} />
          <RateTable title="Rental" accent="brokerage" rows={fees.rent} confirmed={fees.confirmed} />

          <div className="grid gap-10 md:grid-cols-2">
            <div>
              <h3 className="text-xl font-normal">GST</h3>
              <p className="mt-3 text-[15px] leading-8 text-muted-foreground">
                Brokerage is a taxable service. GST at the applicable rate (currently {fees.gstRate}) is added to the fee and shown
                separately on our invoice.
              </p>
            </div>
            <div>
              <h3 className="text-xl font-normal">When it is due</h3>
              <p className="mt-3 text-[15px] leading-8 text-muted-foreground">
                For a sale: on registration of the sale deed. For a rental: when the rental agreement is signed. Nothing is
                payable for enquiries, visits or a deal that does not go ahead.
              </p>
            </div>
            <div>
              <h3 className="text-xl font-normal">How to pay</h3>
              <p className="mt-3 text-[15px] leading-8 text-muted-foreground">
                By bank transfer or cheque to RohanReality&apos;s account, against a GST invoice. Our team will never ask for cash or
                for payment to a personal account.
              </p>
            </div>
            <div>
              <h3 className="text-xl font-normal">What you do not pay us</h3>
              <p className="mt-3 text-[15px] leading-8 text-muted-foreground">
                Stamp duty, registration charges, bank fees and your lawyer&apos;s fees are paid directly to the government, bank
                or lawyer. See our <Link href="/guides/stamp-duty-registration-charges-karnataka" className="link-lux">stamp duty guide</Link>.
              </p>
            </div>
            {fees.minimumFee && (
              <div>
                <h3 className="text-xl font-normal">Minimum fee</h3>
                <p className="mt-3 text-[15px] leading-8 text-muted-foreground">{fees.minimumFee}</p>
              </div>
            )}
          </div>

          <div>
            <p className="eyebrow">What the fee includes</p>
            <ol className="mt-8 grid gap-px border border-border bg-border md:grid-cols-2">
              {INCLUDED.map((x, i) => (
                <li key={x.t} className="bg-background p-7">
                  <span className="numeral text-xl">{String(i + 1).padStart(2, "0")}</span>
                  <h3 className="mt-4 text-lg font-normal">{x.t}</h3>
                  <p className="mt-2 text-sm leading-7 text-muted-foreground">{x.d}</p>
                </li>
              ))}
            </ol>
            <p className="mt-6 text-sm leading-7 text-muted-foreground">
              Our checks are not a legal opinion on the property. Please have the documents reviewed by a lawyer of your choice
              before you pay any advance.
            </p>
          </div>
        </div>

        <aside className="lg:col-span-4">
          <div className="border border-gold/50 bg-ink p-8 text-ivory lg:sticky lg:top-28">
            <p className="eyebrow text-gold">Our promise</p>
            <p className="mt-5 font-display text-[1.6rem] font-light leading-[1.35]">
              A written agreement <em className="text-gold">before any visit.</em>
            </p>
            <p className="mt-5 text-sm leading-7 text-ivory/65">
              Before we take you to see a property, or start marketing yours, we put the fee, GST and when it is due in a short
              written agreement. No surprises at registration.
            </p>
            <div className="mt-8 flex flex-col gap-3">
              <Link href="/contact" className="btn-lux border-ivory bg-ivory text-ink hover:border-gold hover:bg-gold hover:text-ink">
                Ask about fees
              </Link>
              <Link href="/faq" className="link-lux self-start text-ivory">Read the FAQ</Link>
            </div>
          </div>
        </aside>
      </section>
    </div>
  );
}
