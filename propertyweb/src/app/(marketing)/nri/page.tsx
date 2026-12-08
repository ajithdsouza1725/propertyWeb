import type { Metadata } from "next";
import Link from "next/link";
import { PageIntro } from "@/components/site/page-intro";
import { getSiteSettings } from "@/lib/site-settings";
import { buildWhatsAppURL } from "@/lib/whatsapp";

export const metadata: Metadata = {
  title: "Buying Property in Mangalore from Abroad (NRI Guide)",
  description:
    "For NRIs and OCI cardholders in the Gulf and beyond: what you can buy in Mangalore, how to pay, documents, power of attorney and how we help you buy without travelling for every step.",
  alternates: { canonical: "/nri" },
};

const STEPS = [
  {
    t: "Tell us what you need",
    d: "Budget, area, size and when you plan to move or rent it out. A WhatsApp message is enough to start.",
  },
  {
    t: "Shortlist on video",
    d: "We share verified options with photos and documents, and walk you through the homes you like on a video call at a time that suits your time zone.",
  },
  {
    t: "A family visit, if you wish",
    d: "Relatives in Mangalore can visit with our team. We share notes and photos from every visit.",
  },
  {
    t: "Checks and paperwork",
    d: "You get the document list to give your lawyer. Registration can be done on a visit home, or by a relative holding your power of attorney.",
  },
];

const RULES: { q: string; a: string }[] = [
  {
    q: "What can NRIs and OCI cardholders buy?",
    a: "Residential and commercial property, without special permission. Agricultural land, plantation property and farmhouses cannot be bought by NRIs or OCI cardholders except by inheritance or with RBI approval.",
  },
  {
    q: "How do I pay?",
    a: "Through normal banking channels: money sent from abroad, or from your NRE, NRO or FCNR account in India. Payment in foreign currency notes or traveller's cheques is not allowed.",
  },
  {
    q: "Can I get a home loan?",
    a: "Yes. Most Indian banks lend to NRIs for buying a home, usually up to 75–80% of the property value. Repayment is from your NRE/NRO account or from abroad.",
  },
  {
    q: "Do I need to be in Mangalore to register?",
    a: "Not always. You can give a registered power of attorney to a trusted person in India. A power of attorney signed abroad has to be attested at the Indian embassy or consulate and stamped after it reaches India.",
  },
  {
    q: "What about tax when I sell later?",
    a: "When an NRI sells, the buyer deducts tax at source on the sale. Rental income in India is taxable in India. Speak to a chartered accountant before you buy so you know the costs on both ends.",
  },
];

export default async function NriPage() {
  const s = await getSiteSettings();
  const wa = s.whatsapp
    ? buildWhatsAppURL(s.whatsapp, "Hello, I live abroad and would like help buying a property in Mangalore.")
    : null;

  return (
    <div className="bg-background">
      <PageIntro
        watermark="NRI"
        eyebrow="For NRIs and OCI cardholders"
        title="A home in Mangalore,"
        accent="from wherever you are"
        breadcrumb={[{ label: "Home", href: "/" }, { label: "NRI" }]}
        lead="Whether you are in Dubai, Doha, Muscat, Kuwait or London, you can choose, check and buy a home in Mangalore without flying back for every step."
      />

      <section className="mx-auto max-w-7xl px-6 py-20 lg:px-10 lg:py-28">
        <p className="eyebrow">How it works</p>
        <ol className="mt-10 grid gap-px border border-border bg-border md:grid-cols-2 lg:grid-cols-4">
          {STEPS.map((st, i) => (
            <li key={st.t} className="bg-background p-7">
              <span className="numeral text-2xl">{String(i + 1).padStart(2, "0")}</span>
              <h2 className="mt-5 text-xl font-normal">{st.t}</h2>
              <p className="mt-3 text-sm leading-7 text-muted-foreground">{st.d}</p>
            </li>
          ))}
        </ol>
        <div className="mt-12 flex flex-wrap gap-4">
          {wa && (
            <a href={wa} target="_blank" rel="noopener noreferrer" className="btn-lux">
              WhatsApp us
            </a>
          )}
          <Link href="/post-requirement" className="btn-lux-outline">
            Post your requirement
          </Link>
          <Link href="/map" className="link-lux self-center">
            See homes on the map
          </Link>
        </div>
      </section>

      <section className="grain bg-ink py-20 text-ivory lg:py-28">
        <div className="mx-auto grid max-w-7xl gap-14 px-6 lg:grid-cols-12 lg:px-10">
          <div className="lg:col-span-4">
            <p className="eyebrow text-gold">The rules, simply</p>
            <h2 className="section-heading mt-4 text-ivory">
              What NRIs <em className="text-gold">should know</em>
            </h2>
            <p className="mt-6 text-sm leading-7 text-ivory/60">
              A plain summary of the main rules under FEMA, for guidance only. Rules change; confirm with your bank, a
              chartered accountant and a lawyer before you pay.
            </p>
          </div>
          <dl className="space-y-8 lg:col-span-8">
            {RULES.map((r) => (
              <div key={r.q} className="border-b border-ivory/10 pb-8">
                <dt className="text-xl font-normal text-ivory">{r.q}</dt>
                <dd className="mt-3 text-[15px] leading-8 text-ivory/65">{r.a}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-6 py-20 lg:px-10">
        <div className="grid gap-8 border border-gold/40 bg-card p-8 md:grid-cols-[1fr_auto] md:items-center md:p-12">
          <div>
            <h2 className="text-3xl font-light">Ready to look?</h2>
            <p className="mt-3 max-w-xl text-muted-foreground">
              Browse verified homes now, or send us your budget and area and we will send a shortlist.
            </p>
          </div>
          <div className="flex flex-wrap gap-4">
            <Link href="/listings" className="btn-lux">
              Browse homes
            </Link>
            <Link href="/home-loan" className="btn-lux-outline">
              Home loans
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
