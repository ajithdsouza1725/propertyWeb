import type { Metadata } from "next";
import Link from "next/link";
import { PageIntro } from "@/components/site/page-intro";

export const metadata: Metadata = {
  title: "List Your Property for Free",
  description: "Sell or rent out your Mangalore property. Post a free listing, get it verified, and receive genuine enquiries.",
  alternates: { canonical: "/list-your-property" },
};


export default function ListYourPropertyPage() {
  return (
    <div className="bg-background">
      <PageIntro
        watermark={"List with us"}
        eyebrow="For Owners"
        title="Present your property"
        accent="properly"
        breadcrumb={[{ label: "Home", href: "/" }, { label: "List a property" }]}
        lead="Listing is free. We review every submission, help you present it well, and route serious enquiries to you."
        aside={
          <div className="flex flex-wrap items-center gap-6">
            <Link href="/seller/properties/new" className="btn-lux border-ivory bg-ivory text-ink hover:border-gold hover:bg-gold hover:text-ink">Begin listing</Link>
            <Link href="/property-valuation" className="link-lux text-ivory">Value it first</Link>
          </div>
        }
      />

      <section className="mx-auto max-w-7xl px-6 py-20 lg:px-10 lg:py-28">
        <div className="grid gap-16 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <p className="eyebrow">The Process</p>
            <h2 className="section-heading mt-4">Four <em className="font-light">considered</em> steps</h2>
            <p className="mt-6 text-sm leading-7 text-muted-foreground">
              The listing form is available in English, <span lang="kn">ಕನ್ನಡ</span> and <span lang="tcy">ತುಳು</span>.
            </p>
          </div>
          <ol className="grid gap-px bg-border sm:grid-cols-2 lg:col-span-8">
            {[
              { title: "Describe", desc: "Purpose, category, price and an honest description of the property." },
              { title: "Photograph", desc: "Upload a cover and gallery. Natural light and wide angles serve you best." },
              { title: "Review", desc: "Our team checks every listing for accuracy before it is published." },
              { title: "Receive", desc: "Qualified enquiries arrive in your dashboard, already screened by us." },
            ].map((s, idx) => (
              <li key={s.title} className="bg-background p-8">
                <span className="numeral text-3xl">{["I", "II", "III", "IV"][idx]}</span>
                <h3 className="mt-6 text-[1.6rem] font-normal">{s.title}</h3>
                <p className="mt-3 text-sm leading-7 text-muted-foreground">{s.desc}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="bg-ink py-20 text-ivory lg:py-28">
        <div className="mx-auto grid max-w-7xl gap-12 px-6 md:grid-cols-3 lg:px-10">
          {[
            ["Screened enquiries", "Every lead is read by our team before it reaches you, so your phone rings for serious buyers."],
            ["Verified mark", "Approved listings carry a verified mark, which buyers trust and respond to."],
            ["No listing fee", "Publishing is free. Pay only if you choose our representation services."],
          ].map(([t, d]) => (
            <div key={t}>
              <div className="gold-rule-left w-16" />
              <h3 className="mt-6 text-[1.7rem] font-normal text-ivory">{t}</h3>
              <p className="mt-3 text-sm leading-7 text-ivory/55">{d}</p>
            </div>
          ))}
        </div>
        <div className="mx-auto mt-16 max-w-7xl px-6 lg:px-10">
          <Link href="/contact" className="link-lux text-ivory">Speak with our team</Link>
        </div>
      </section>
    </div>
  );
}
