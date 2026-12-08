import type { Metadata } from "next";
import Link from "next/link";
import { PageIntro } from "@/components/site/page-intro";
import { getSiteSettings, type SiteSettings } from "@/lib/site-settings";
import { buildWhatsAppURL } from "@/lib/whatsapp";

export const metadata: Metadata = {
  title: "Frequently Asked Questions",
  description:
    "How RohanReality verifies listings, what it costs to list, how enquiries and site visits work, and which documents to check when buying or renting property in Mangalore.",
  alternates: { canonical: "/faq" },
};

type QA = { q: string; a: string[] };
type Group = { title: string; accent: string; items: QA[] };

/** Answers are plain text so the same words go into the page and the FAQPage JSON-LD. */
function buildGroups(s: SiteSettings): Group[] {
  const contactWays = [
    s.supportPhone && `call us on ${s.supportPhone}`,
    s.whatsapp && "message us on WhatsApp",
    s.supportEmail && `email ${s.supportEmail}`,
  ].filter(Boolean) as string[];
  const contactLine = contactWays.length
    ? `You can ${contactWays.join(", ")}, or write to us through the contact page.`
    : "Write to us through the contact page and a member of the team will reply personally.";

  return [
    {
      title: "Listings &",
      accent: "verification",
      items: [
        {
          q: "How are listings verified?",
          a: [
            "Every listing is reviewed by our team before it is published. A property is not visible to the public until it has been approved, and listings can be taken down if they turn out to be wrong or no longer available.",
            "Our review is a check of the listing, not a legal opinion on the property. Before you pay any money, have the documents checked by a lawyer you trust.",
          ],
        },
        {
          q: "What does it cost to list a property?",
          a: [
            "Listing a property on RohanReality is free. If you would like us to represent you in a sale or rental, a brokerage fee applies only when the deal completes; see our Fees page (/fees).",
          ],
        },
        {
          q: "Who can list a property?",
          a: [
            "Owners and agents can both list. Create a seller account, add your property with photos, and it goes to our team for review before it appears on the site.",
          ],
        },
        {
          q: "How do I report a listing that looks wrong?",
          a: [
            "Open the listing and use \"Report this listing\" below the photographs. Reports come straight to our team, not to the seller.",
          ],
        },
      ],
    },
    {
      title: "Enquiries &",
      accent: "site visits",
      items: [
        {
          q: "Is the owner's phone number shown on the site?",
          a: [
            "No. Owner and agent phone numbers are not published. When you send an enquiry it comes to our team first, and we connect you with the verified owner or agent. Your details are shared only with them.",
          ],
        },
        {
          q: "How do site visits work?",
          a: [
            "On any listing, tick \"Book a free site visit\" in the enquiry form and choose a date and a morning, afternoon or evening slot. We call you to confirm the time before the visit.",
          ],
        },
        {
          q: "Do I need an account to enquire?",
          a: [
            "No. You can send an enquiry with just your name and phone number. An account lets you save properties to come back to later.",
          ],
        },
        {
          q: "What if I cannot find the right property?",
          a: [
            "Post your requirement with your budget, preferred areas and property type. We use it to look for matching homes and tell you when something suitable comes up.",
          ],
        },
      ],
    },
    {
      title: "Buying in",
      accent: "Karnataka",
      items: [
        {
          q: "Which documents should I check before buying?",
          a: [
            "This is general guidance only, not legal advice. A property lawyer should check the documents for the specific property you are buying.",
            "Title deed (sale deed) and the earlier deeds showing how ownership passed to the seller.",
            "Khata certificate and khata extract from the local authority, showing the property is recorded in the seller's name for tax.",
            "Encumbrance certificate (EC) from the sub-registrar's office, to check for mortgages or other claims on the property.",
            "Latest property tax paid receipts.",
            "Approvals: sanctioned building plan or layout approval, and for flats the completion or occupancy certificate. For land, the RTC (pahani) and, where farmland has been converted, the conversion order.",
            "For new projects, the project's Karnataka RERA registration.",
          ],
        },
        {
          q: "Can you help with a home loan?",
          a: [
            "Yes. Our home-loan page has an EMI and eligibility calculator, and you can leave your details for us to help you with the loan process.",
          ],
        },
        {
          q: "What is my property worth?",
          a: [
            "Use our free property valuation. It gives an estimate based on live listings in your area, and our team can follow up with you if you are thinking of selling.",
          ],
        },
      ],
    },
    {
      title: "Renting",
      accent: "basics",
      items: [
        {
          q: "What should I know before renting?",
          a: [
            "Agree the rent, security deposit, notice period, maintenance charges and who pays for repairs before you move in, and put them in a written rental agreement signed by both sides.",
            "Where a listing shows a security deposit, that is the amount the owner has asked for. Visit the property, check the condition of fittings, and keep receipts for every payment.",
            "Rules on stamp duty and registration of rental agreements depend on the length of the lease. Ask our team or a lawyer which applies to you.",
          ],
        },
        {
          q: "Do you charge tenants or buyers a fee?",
          a: [
            "Brokerage is charged only when a sale or rental we introduced actually completes, plus GST, and only on terms agreed in writing before any visit. Enquiries and site visits are free. The rates and what they include are on our Fees page (/fees).",
          ],
        },
      ],
    },
    {
      title: "Getting in",
      accent: "touch",
      items: [
        {
          q: "How do I contact RohanReality?",
          a: [contactLine, ...(s.operatingHours ? [`Office hours: ${s.operatingHours}.`] : [])],
        },
      ],
    },
  ];
}

export default async function FaqPage() {
  const settings = await getSiteSettings();
  const groups = buildGroups(settings);

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: groups.flatMap((g) =>
      g.items.map((it) => ({
        "@type": "Question",
        name: it.q,
        acceptedAnswer: { "@type": "Answer", text: it.a.join(" ") },
      })),
    ),
  };

  // Running question numbers across groups (01, 02, …).
  const starts = groups.map((_, gi) => groups.slice(0, gi).reduce((sum, g) => sum + g.items.length, 0));

  return (
    <div className="bg-background">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <PageIntro
        watermark="FAQ"
        eyebrow="Questions"
        title="Questions,"
        accent="answered"
        breadcrumb={[{ label: "Home", href: "/" }, { label: "FAQ" }]}
        lead="How verification works, what listing costs, how enquiries and site visits are handled, and what to check before you buy or rent in Mangalore."
      />

      <section className="mx-auto grid max-w-7xl gap-16 px-6 py-20 lg:grid-cols-12 lg:px-10 lg:py-28">
        <div className="space-y-20 lg:col-span-8">
          {groups.map((g, gi) => (
            <div key={g.accent}>
              <div className="relative border-b border-border pb-6">
                <h2 className="text-[clamp(2rem,3vw,2.6rem)] font-light leading-none tracking-[-0.025em]">
                  {g.title} <em className="text-primary">{g.accent}</em>
                </h2>
                <span aria-hidden className="absolute -bottom-px left-0 h-px w-16 bg-gold" />
              </div>
              <div>
                {g.items.map((it, ii) => {
                  const n = starts[gi] + ii + 1;
                  const [first, ...rest] = it.a;
                  const isList = rest.length > 1 && it.q.startsWith("Which documents");
                  return (
                    <details key={it.q} className="group border-b border-border">
                      <summary className="grid cursor-pointer list-none grid-cols-[3rem_1fr_auto] items-baseline gap-4 py-6 [&::-webkit-details-marker]:hidden">
                        <span className="numeral text-xl">{String(n).padStart(2, "0")}</span>
                        <h3 className="text-[1.3rem] font-normal leading-snug transition-colors group-hover:text-primary">{it.q}</h3>
                        <span aria-hidden className="font-display text-xl leading-none text-primary group-open:hidden">+</span>
                        <span aria-hidden className="hidden font-display text-xl leading-none text-primary group-open:inline">−</span>
                      </summary>
                      <div className="space-y-4 pb-8 pl-16 pr-6 text-[15px] leading-8 text-muted-foreground">
                        <p>{first}</p>
                        {isList ? (
                          <ul className="space-y-3">
                            {rest.map((line) => (
                              <li key={line} className="flex gap-4">
                                <span className="mt-4 h-px w-5 shrink-0 bg-gold" />
                                <span>{line}</span>
                              </li>
                            ))}
                          </ul>
                        ) : (
                          rest.map((line) => <p key={line}>{line}</p>)
                        )}
                      </div>
                    </details>
                  );
                })}
              </div>
            </div>
          ))}
        </div>

        <aside className="lg:col-span-4">
          <div className="lg:sticky lg:top-28">
            <p className="eyebrow">Still have a question?</p>
            <p className="mt-6 font-display text-[1.6rem] font-light leading-[1.35]">
              Speak with a person who knows <em className="text-primary">the neighbourhood.</em>
            </p>
            <dl className="mt-8 divide-y divide-border border-y border-border text-sm">
              {settings.supportPhone && (
                <div className="flex items-baseline justify-between gap-6 py-4">
                  <dt className="text-[10px] font-semibold uppercase tracking-[0.28em] text-muted-foreground">Telephone</dt>
                  <dd>
                    <a href={`tel:${settings.supportPhone.replace(/\s/g, "")}`} className="hover:text-primary">{settings.supportPhone}</a>
                  </dd>
                </div>
              )}
              {settings.whatsapp && (
                <div className="flex items-baseline justify-between gap-6 py-4">
                  <dt className="text-[10px] font-semibold uppercase tracking-[0.28em] text-muted-foreground">WhatsApp</dt>
                  <dd>
                    <a
                      href={buildWhatsAppURL(settings.whatsapp, "Hi, I have a question about RohanReality.")}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="hover:text-primary"
                    >
                      Message us
                    </a>
                  </dd>
                </div>
              )}
              {settings.supportEmail && (
                <div className="flex items-baseline justify-between gap-6 py-4">
                  <dt className="text-[10px] font-semibold uppercase tracking-[0.28em] text-muted-foreground">Email</dt>
                  <dd>
                    <a href={`mailto:${settings.supportEmail}`} className="hover:text-primary">{settings.supportEmail}</a>
                  </dd>
                </div>
              )}
              {settings.operatingHours && (
                <div className="flex items-baseline justify-between gap-6 py-4">
                  <dt className="text-[10px] font-semibold uppercase tracking-[0.28em] text-muted-foreground">Hours</dt>
                  <dd className="text-right">{settings.operatingHours}</dd>
                </div>
              )}
            </dl>
            <div className="mt-10 flex flex-wrap items-center gap-8">
              <Link href="/contact" className="btn-lux">Contact us</Link>
              <Link href="/post-requirement" className="link-lux">Post a requirement</Link>
              <Link href="/fees" className="link-lux">Our fees</Link>
            </div>
          </div>
        </aside>
      </section>
    </div>
  );
}
