/**
 * Guides for buyers, tenants and owners in Mangalore / Karnataka. Plain data so the same text
 * feeds the page, metadata and Article JSON-LD. General information only, not legal or tax
 * advice: keep claims conservative and send readers to official sources for rates and rules.
 * Update `updated` whenever an article changes.
 */
export type GuideSection = {
  heading: string;
  paragraphs?: string[];
  /** Bulleted points; "Term: explanation" renders the term in bold. */
  list?: string[];
  /** Numbered steps. */
  steps?: string[];
};

export type Guide = {
  slug: string;
  title: string;
  /** Short line for cards and meta description. */
  description: string;
  category: "Buying" | "Renting" | "Finance" | "NRI";
  audience: string;
  /** ISO date of the last review. */
  updated: string;
  intro: string;
  sections: GuideSection[];
  /** Shown in a highlighted box above the article. */
  caution?: string;
  /** Official sources the reader should check. */
  sources?: { label: string; url: string }[];
  related: string[];
  cta: { label: string; href: string };
};

const NOT_ADVICE =
  "This guide is general information, not legal, tax or financial advice. Rules and rates change; check the official source or a qualified professional before you pay or sign.";

export const GUIDES: Guide[] = [
  {
    slug: "documents-to-check-before-buying-property",
    title: "Documents to check before buying property in Mangalore",
    description:
      "Title deed, khata, encumbrance certificate, tax receipts, approved plan, OC/CC and RERA: what each one proves and what to ask the seller for.",
    category: "Buying",
    audience: "Buyers of flats, houses and plots",
    updated: "2026-12-07",
    intro:
      "Most property problems in Karnataka are visible in the paperwork long before the sale deed is signed. This is the set of documents to collect from the seller and hand to your lawyer before you pay an advance, and what each one tells you.",
    caution: NOT_ADVICE,
    sections: [
      {
        heading: "1. Title deed and the chain of ownership",
        paragraphs: [
          "The title deed (usually the registered sale deed) shows how the seller became the owner. On its own it is not enough: your lawyer will want the earlier deeds too, so the chain of ownership can be traced back over many years, commonly 30.",
        ],
        list: [
          "Sale deed in the seller's name, plus earlier sale, gift, partition or settlement deeds.",
          "If the property was inherited: death certificate, legal-heir or succession documents, and the partition deed if there was one. Every legal heir may need to sign or consent.",
          "Check that names, survey numbers, measurements and boundaries match across every document.",
          "If the seller is acting through a power of attorney, see the original and check it is registered and still valid.",
        ],
      },
      {
        heading: "2. Khata (A khata, B khata and e-Khata)",
        paragraphs: [
          "The khata is the municipal record that the property is assessed for property tax in the owner's name. It is a tax record, not proof of title, but banks and registration offices ask for it.",
          "In general, an A khata is issued for properties that comply with the approved layout and building rules. A B khata (or an equivalent register for unauthorised properties) records properties with deviations, such as unapproved layouts or building violations, so tax can still be collected. Many banks are reluctant to lend against B khata properties, and converting to A khata can take time and fees.",
          "Karnataka's urban local bodies, including the Mangaluru City Corporation, now issue khata through the e-Aasthi system as an e-Khata. Ask for the current e-Khata extract in the seller's name and check the property ID and measurements against the sale deed.",
        ],
      },
      {
        heading: "3. Encumbrance certificate (EC)",
        paragraphs: [
          "The EC lists registered transactions on the property, such as sales, mortgages and leases, for the period you ask for. Ask for one covering a long period (often 13 to 30 years) up to the current date.",
          "You can apply for an EC through Kaveri Online Services. Remember it only shows registered transactions: an unregistered agreement or a pending court case will not appear, which is why your lawyer also checks for litigation.",
        ],
      },
      {
        heading: "4. Property tax receipts and utility bills",
        list: [
          "Latest property tax paid receipts, with no arrears.",
          "Recent electricity (MESCOM) and water bills, paid up to date.",
          "For flats: a no-dues letter from the association or builder for maintenance.",
        ],
      },
      {
        heading: "5. Approvals: plan sanction, conversion and land records",
        list: [
          "Sanctioned building plan: from the Mangaluru City Corporation or the planning authority (such as MUDA) for the area. Compare it with what was actually built: extra floors or setback violations are common.",
          "Layout approval: for plots, check the layout was approved by the planning authority.",
          "Land conversion order: if the land was once agricultural, the order converting it to residential or commercial use.",
          "RTC (pahani) and survey sketch: for land and independent houses, these land records show the survey number, extent and recorded holder.",
          "Coastal areas: for property near the sea, backwaters or tidal rivers, ask whether Coastal Regulation Zone rules apply.",
        ],
      },
      {
        heading: "6. Completion and occupancy certificates (CC / OC)",
        paragraphs: [
          "For a completed building, the completion certificate confirms it was built as per the sanctioned plan, and the occupancy certificate confirms it is fit to occupy. Without an OC, getting permanent utility connections, a loan or a clean resale can be harder.",
        ],
      },
      {
        heading: "7. Karnataka RERA for new projects",
        paragraphs: [
          "Most new residential projects above a minimum size have to be registered with the Karnataka Real Estate Regulatory Authority before they are advertised or sold. Search the project on the K-RERA website and read the registered details: approvals, completion date, and the promoter's quarterly updates.",
          "Your agreement for sale with the builder should match the RERA-registered plans and possession date.",
        ],
      },
      {
        heading: "Before you pay an advance",
        steps: [
          "Collect copies of everything above from the seller.",
          "Have a property lawyer of your choice review them and give a written title opinion.",
          "Visit the property and check boundaries and measurements on site.",
          "Pay only by bank transfer or cheque, against a written agreement, and keep every receipt.",
        ],
      },
    ],
    sources: [
      { label: "Kaveri Online Services (EC, registration)", url: "https://kaveri.karnataka.gov.in" },
      { label: "Karnataka RERA", url: "https://rera.karnataka.gov.in" },
      { label: "Bhoomi (RTC / land records)", url: "https://landrecords.karnataka.gov.in" },
    ],
    related: ["property-registration-process-karnataka", "stamp-duty-registration-charges-karnataka", "home-loan-basics-eligibility"],
    cta: { label: "Browse verified homes", href: "/listings?purpose=buy" },
  },
  {
    slug: "property-registration-process-karnataka",
    title: "How property registration works in Karnataka",
    description:
      "From the Kaveri online application to the sub-registrar's office: the steps, who needs to be present, what to bring and what to do after registration.",
    category: "Buying",
    audience: "Buyers and sellers",
    updated: "2026-12-07",
    intro:
      "In Karnataka, sale deeds are registered at the sub-registrar's office that has jurisdiction over the property, with most of the preparation done online through the Kaveri portal. Registration is what makes the transfer legally effective, so it is worth knowing the steps before the day.",
    caution: NOT_ADVICE,
    sections: [
      {
        heading: "Before the registration day",
        list: [
          "Final sale deed: drafted by your lawyer and agreed by both sides.",
          "Market value: stamp duty is calculated on the higher of the government guidance value and the price in the deed. You can look up guidance values on the Kaveri portal.",
          "Payments: balance consideration ready as a bank transfer or demand draft, as agreed in the deed.",
          "PAN: both parties' PAN cards. For purchases of ₹50 lakh or more from a resident seller, the buyer has to deduct TDS (currently 1%) and deposit it; your CA can confirm the current form and rules.",
          "Loan: if a bank is funding the purchase, it will coordinate the payment and usually keeps the original deed.",
        ],
      },
      {
        heading: "Step by step",
        steps: [
          "Create an account on the Kaveri online portal and enter the document details: parties, property, consideration and the deed itself.",
          "The sub-registrar's office checks the data entry. Correct anything it flags.",
          "Pay the stamp duty and registration fee online through the portal.",
          "Book an appointment slot at the sub-registrar's office.",
          "On the day, the seller, the buyer and two witnesses attend with original ID (Aadhaar is commonly used) and the documents. Photographs and thumb impressions are captured at the office.",
          "The sub-registrar registers the document. The registered deed is scanned and returned, and a digital copy can be downloaded from Kaveri.",
        ],
      },
      {
        heading: "What to bring",
        list: [
          "Original ID and PAN for the buyer, the seller and both witnesses.",
          "Passport-size photographs, if the office asks for them.",
          "Original title documents, khata extract, EC and latest tax receipt.",
          "Payment receipts for stamp duty and fees, and proof of the consideration paid.",
          "Power of attorney (original, registered or properly adjudicated) if anyone is represented by an agent.",
        ],
      },
      {
        heading: "After registration",
        list: [
          "Khata transfer: apply to the Mangaluru City Corporation (or the local body) to transfer the khata into your name, with the registered deed.",
          "Utilities: transfer electricity and water connections into your name.",
          "Land records: for land, the mutation in the revenue records follows registration; check the RTC is updated.",
          "Keep the original deed safe, and a scanned copy somewhere else.",
        ],
      },
      {
        heading: "Common reasons for delay",
        list: [
          "Names or survey numbers that differ between documents.",
          "Missing consent from a co-owner or legal heir.",
          "Underpaid stamp duty because the guidance value was higher than expected.",
          "Power of attorney documents that were not stamped or registered properly.",
        ],
      },
    ],
    sources: [
      { label: "Kaveri Online Services", url: "https://kaveri.karnataka.gov.in" },
      { label: "Department of Stamps and Registration, Karnataka", url: "https://igr.karnataka.gov.in" },
    ],
    related: ["stamp-duty-registration-charges-karnataka", "documents-to-check-before-buying-property", "nri-guide-buying-property-mangalore"],
    cta: { label: "Talk to our team", href: "/contact" },
  },
  {
    slug: "stamp-duty-registration-charges-karnataka",
    title: "Stamp duty and registration charges in Karnataka",
    description:
      "How stamp duty and the registration fee are calculated on a sale deed in Karnataka, the commonly cited rates, and a worked example.",
    category: "Finance",
    audience: "Buyers budgeting for a purchase",
    updated: "2026-12-07",
    intro:
      "On top of the price of the property, the buyer usually pays stamp duty and a registration fee when the sale deed is registered. Together they add a noticeable amount to your budget, so plan for them from the start.",
    caution:
      "Rates change; verify on the Karnataka IGR / Kaveri site before you pay. The figures below are the commonly cited rates at the time of writing, for guidance only. Your sub-registrar's calculation on the Kaveri portal is what you will actually pay.",
    sections: [
      {
        heading: "What it is calculated on",
        paragraphs: [
          "Stamp duty and the registration fee are calculated on the market value of the property: the higher of the government guidance value for that location and the price stated in the sale deed. If you agree a price below the guidance value, you still pay duty on the guidance value.",
          "Guidance values are published by the Department of Stamps and Registration and can be looked up on the Kaveri portal by location.",
        ],
      },
      {
        heading: "Commonly cited rates for a sale deed",
        list: [
          "Stamp duty: 5% of the market value is the commonly cited rate for a sale (conveyance) deed. Lower concessional rates have applied to lower-value properties at times; check whether one applies to you.",
          "Surcharge and cess: small additional levies calculated on the stamp duty, adding roughly half a percent of the property value in urban areas.",
          "Registration fee: 2% of the market value, following the increase from 1% that took effect on 31 August 2025.",
          "Other costs: scanning and document fees, e-stamp charges, and your lawyer's fees.",
        ],
      },
      {
        heading: "A worked example",
        paragraphs: [
          "For a flat with a market value of ₹60 lakh, using the rates above: stamp duty at 5% is ₹3,00,000; surcharge and cess of around 0.5–0.6% add roughly ₹30,000–36,000; and the registration fee at 2% is ₹1,20,000. That is about ₹4.5 lakh, or roughly 7.5% of the value, before lawyer's fees.",
          "Treat this as a planning estimate only. Run your actual numbers on the Kaveri portal.",
        ],
      },
      {
        heading: "Other documents",
        list: [
          "Agreement for sale with a builder: stamp duty is usually payable on the agreement too; your lawyer will advise on the amount.",
          "Gift deeds within the family, settlement deeds and partition deeds have their own rates, often lower than a sale deed.",
          "Rental agreements: stamp duty depends on the rent, deposit and term. See our renting checklist.",
        ],
      },
      {
        heading: "Tips",
        list: [
          "Budget stamp duty and fees separately from your down payment: home loans normally do not cover them.",
          "Pay only through the official portal or authorised channels, and keep the receipts.",
          "If the guidance value looks wrong for the property, ask your lawyer before you register.",
        ],
      },
    ],
    sources: [
      { label: "Department of Stamps and Registration, Karnataka (IGR)", url: "https://igr.karnataka.gov.in" },
      { label: "Kaveri Online Services (guidance value, fee calculation)", url: "https://kaveri.karnataka.gov.in" },
    ],
    related: ["property-registration-process-karnataka", "home-loan-basics-eligibility", "documents-to-check-before-buying-property"],
    cta: { label: "Estimate your EMI", href: "/home-loan" },
  },
  {
    slug: "home-loan-basics-eligibility",
    title: "Home loan basics: eligibility, documents and costs",
    description:
      "How much a bank may lend, how eligibility is worked out, the documents you need, and the costs beyond EMI.",
    category: "Finance",
    audience: "First-time buyers",
    updated: "2026-12-07",
    intro:
      "Most buyers in Mangalore use a home loan for part of the price. Knowing how lenders decide how much to lend helps you set a realistic budget before you start looking.",
    caution: NOT_ADVICE,
    sections: [
      {
        heading: "How much can you borrow?",
        paragraphs: [
          "Two limits apply. First, the loan-to-value ratio set by the RBI: banks can lend up to 90% of the property value for loans up to ₹30 lakh, up to 80% for loans above ₹30 lakh and up to ₹75 lakh, and up to 75% above ₹75 lakh. The rest is your down payment.",
          "Second, your repayment capacity. Lenders look at how much of your monthly income goes to EMIs, including the new loan and any existing ones. Many keep total EMIs within roughly 40–60% of net monthly income, depending on income level and the lender's policy.",
        ],
      },
      {
        heading: "What lenders look at",
        list: [
          "Income and its stability: salary slips and employment history, or business income and tax returns for self-employed applicants.",
          "Credit score and history: a good repayment record helps with approval and rates.",
          "Age: the loan normally has to end before retirement or a maximum age, which can limit the tenure.",
          "Existing loans and credit card dues.",
          "The property: clear title, approvals and a khata the bank accepts. Banks run their own legal and technical checks.",
          "Co-applicant: adding an earning spouse or parent can increase eligibility.",
        ],
      },
      {
        heading: "Documents usually needed",
        list: [
          "KYC: PAN, Aadhaar, address proof and photographs.",
          "Income: recent salary slips, Form 16 and bank statements; or income tax returns, financial statements and business proof if self-employed.",
          "Property: sale agreement, title documents, approved plan, khata, EC and, for new projects, the builder's approvals and RERA registration.",
        ],
      },
      {
        heading: "Costs beyond the EMI",
        list: [
          "Down payment: at least the share the bank will not fund, plus stamp duty and registration charges, which loans normally do not cover.",
          "Processing fee and charges for legal and technical checks.",
          "Insurance: lenders often suggest property and loan cover insurance; ask what is mandatory and what is optional.",
          "Interest rate type: most new loans are floating rate, linked to an external benchmark such as the RBI repo rate, so your EMI or tenure moves when rates change.",
        ],
      },
      {
        heading: "Good to know",
        list: [
          "Prepayment: under RBI rules, banks do not charge a prepayment or foreclosure penalty on floating-rate home loans to individual borrowers.",
          "Tax: interest and principal repayments can be eligible for deductions under the older tax regime, within limits. Rules differ between tax regimes, so ask a chartered accountant.",
          "Compare offers on the total cost over the full tenure, not just the headline rate.",
        ],
      },
    ],
    sources: [{ label: "Reserve Bank of India", url: "https://www.rbi.org.in" }],
    related: ["stamp-duty-registration-charges-karnataka", "documents-to-check-before-buying-property", "nri-guide-buying-property-mangalore"],
    cta: { label: "Use the EMI calculator", href: "/home-loan" },
  },
  {
    slug: "renting-checklist-mangalore",
    title: "Renting in Mangalore: a checklist for tenants",
    description:
      "Rental agreement, security deposit, police verification and move-in checks: what to settle before you take the keys.",
    category: "Renting",
    audience: "Tenants and landlords",
    updated: "2026-12-07",
    intro:
      "Most rental disputes come from things that were never written down: the deposit, repairs, notice period or what was in the flat on day one. Use this checklist before you pay anything.",
    caution: NOT_ADVICE,
    sections: [
      {
        heading: "Before you agree",
        list: [
          "See the property in person, at the time of day you would usually be home.",
          "Check water supply (municipal, borewell or tanker), power backup, parking and mobile signal.",
          "Ask who the owner is and check their ID against the property tax receipt or khata. If an agent or caretaker is renting it out, confirm they are authorised.",
          "Ask for the association's rules if it is a flat: pets, visitors, moving times, maintenance charges.",
        ],
      },
      {
        heading: "The rental agreement",
        paragraphs: [
          "Always sign a written rental agreement, on stamp paper of the right value, signed by both sides and two witnesses. Many residential agreements are for 11 months because a lease of one year or more has to be registered; a longer, registered lease gives both sides more certainty.",
        ],
        list: [
          "Rent, due date and how it is paid (bank transfer gives you a record).",
          "Security deposit amount and when and how it will be returned.",
          "Annual increase, if any.",
          "Who pays maintenance, electricity, water and property tax.",
          "Notice period for both sides and the lock-in period, if any.",
          "Repairs: what the owner handles and what you handle.",
          "List of fittings and furniture, with their condition.",
        ],
      },
      {
        heading: "Security deposit",
        paragraphs: [
          "Deposits in Mangalore are agreed between owner and tenant and vary widely by owner and property; several months' rent is common. Where a listing shows a deposit, that is the amount the owner has asked for, and it can be negotiated.",
          "The central Model Tenancy Act suggests a cap of two months' rent for residential deposits, but it applies only where a state has adopted it. Check the current position in Karnataka, and put whatever you agree in the agreement.",
          "Pay the deposit by bank transfer, get a receipt, and agree in writing what can be deducted at the end (unpaid dues, damage beyond normal wear).",
        ],
      },
      {
        heading: "Police verification",
        paragraphs: [
          "Owners are expected to share tenant details with the local police for verification. Mangaluru City Police accepts tenant information; ask the owner or the local police station for the current form or online process. Keep a copy of the acknowledgement.",
        ],
      },
      {
        heading: "Moving in and moving out",
        steps: [
          "On the day you move in, photograph every room, meter readings and any damage, and share them with the owner by message so there is a dated record.",
          "Keep rent receipts or bank statements for every payment.",
          "Give notice in writing, as the agreement says.",
          "Hand over keys, settle dues and record the final meter readings with the owner.",
          "Ask for the deposit back within the period in the agreement.",
        ],
      },
    ],
    sources: [{ label: "Department of Stamps and Registration, Karnataka", url: "https://igr.karnataka.gov.in" }],
    related: ["documents-to-check-before-buying-property", "stamp-duty-registration-charges-karnataka", "home-loan-basics-eligibility"],
    cta: { label: "See homes for rent", href: "/listings?purpose=rent" },
  },
  {
    slug: "nri-guide-buying-property-mangalore",
    title: "NRI guide to buying property in Mangalore",
    description:
      "What NRIs and OCI cardholders can buy, how to pay through NRE/NRO accounts, using a power of attorney, and the basics of taking money back out.",
    category: "NRI",
    audience: "NRIs and OCI cardholders",
    updated: "2026-12-07",
    intro:
      "Many buyers in Mangalore live in the Gulf, Europe or elsewhere. You can buy without travelling for every step, as long as the payments and paperwork follow the rules under FEMA. This is a plain summary to discuss with your bank, CA and lawyer.",
    caution: NOT_ADVICE,
    sections: [
      {
        heading: "What you can buy",
        list: [
          "Residential and commercial property: NRIs and OCI cardholders can buy these without RBI permission.",
          "Not allowed: agricultural land, plantation property and farmhouses, except by inheritance or with specific approval.",
          "There is no limit on how many residential or commercial properties you can buy, but repatriation limits (below) apply when you sell.",
        ],
      },
      {
        heading: "How to pay",
        list: [
          "Pay through normal banking channels: an inward remittance from abroad, or from your NRE, NRO or FCNR(B) account in India.",
          "Payment in foreign currency cash or traveller's cheques is not allowed.",
          "Keep the bank records (and foreign inward remittance certificates where issued). You will need them to show the source of funds and to repatriate money when you sell.",
          "Home loans: many Indian banks lend to NRIs. Repayment is from your NRE/NRO account or by remittance from abroad.",
        ],
      },
      {
        heading: "Power of attorney (POA)",
        paragraphs: [
          "If you cannot be in Mangalore for registration, you can give a specific power of attorney to a trusted person in India to sign on your behalf.",
        ],
        steps: [
          "Have your lawyer draft a specific POA for this purchase (a general POA is riskier and may not be accepted).",
          "Sign it abroad before an Indian embassy or consulate officer, or have it notarised and apostilled in the country where you sign, as accepted in India.",
          "Once it reaches India, have it adjudicated and stamped at the sub-registrar's office within the time allowed (commonly three months).",
          "Your attorney can then sign and register the deed. Revoke the POA formally once the job is done.",
        ],
      },
      {
        heading: "Repatriation basics",
        list: [
          "Sale proceeds of up to two residential properties can generally be repatriated, up to the amount originally paid in foreign exchange (from abroad or your NRE/FCNR account).",
          "Money paid from an NRO account, rental income and gains above that amount sit in your NRO account. NRO balances can be remitted abroad up to a yearly limit (currently USD 1 million per financial year) after tax, with the required CA certificate and forms.",
          "Tax: when an NRI sells, the buyer must deduct tax at source on the sale, so plan ahead and ask your CA about a lower-deduction certificate if your actual gain is small.",
        ],
      },
      {
        heading: "Practical tips",
        list: [
          "Keep your PAN active and linked, and your Indian mobile number working for OTPs.",
          "Ask for video walk-throughs and a relative's visit before you commit.",
          "Use a local lawyer for the title check; see our documents checklist.",
          "Plan for property tax, maintenance and someone to look after the property if it stays empty.",
        ],
      },
    ],
    sources: [
      { label: "Reserve Bank of India – FEMA FAQs", url: "https://www.rbi.org.in" },
      { label: "Income Tax Department", url: "https://www.incometax.gov.in" },
    ],
    related: ["documents-to-check-before-buying-property", "property-registration-process-karnataka", "home-loan-basics-eligibility"],
    cta: { label: "NRI corner", href: "/nri" },
  },
];

export function getGuide(slug: string): Guide | null {
  return GUIDES.find((g) => g.slug === slug) ?? null;
}

/** Words in the article body, for reading time and Article JSON-LD. */
export function guideWordCount(g: Guide): number {
  const text = [
    g.intro,
    ...g.sections.flatMap((s) => [s.heading, ...(s.paragraphs ?? []), ...(s.list ?? []), ...(s.steps ?? [])]),
  ].join(" ");
  return text.split(/\s+/).filter(Boolean).length;
}

/** Minutes at ~200 words per minute, at least 1. */
export function readingMinutes(g: Guide): number {
  return Math.max(1, Math.round(guideWordCount(g) / 200));
}

export function relatedGuides(g: Guide): Guide[] {
  const picked = g.related.map(getGuide).filter((x): x is Guide => !!x && x.slug !== g.slug);
  return picked.slice(0, 3);
}
