import type { Metadata } from "next";
import { PageIntro } from "@/components/site/page-intro";
import { apiFetch } from "@/lib/api";

export const metadata: Metadata = {
  title: "Terms of Use",
  description: "The rules for buyers, owners and agents using RohanReality.",
  alternates: { canonical: "/terms" },
};


const PLACEHOLDER_RE = /starter terms|sign in as admin|not configured yet/i;

async function getTermsBody(): Promise<string> {
  try {
    const m = await apiFetch<Record<string, unknown>>("/api/public/cms/terms");
    if (typeof m.content === "string" && m.content.trim() && !PLACEHOLDER_RE.test(m.content)) {
      return m.content.trim();
    }
  } catch {
    // ignore
  }
  return "Our terms of use are being finalized. Please check back soon or reach us through the Contact page.";
}

export default async function TermsPage() {
  const content = await getTermsBody();

  return (
    <div className="bg-background">
      <PageIntro
        eyebrow="Legal"
        title="Terms"
        accent="of use"
        breadcrumb={[{ label: "Home", href: "/" }, { label: "Terms" }]}
      />
      <article className="mx-auto max-w-3xl px-6 py-16 lg:py-24">
        <div className="whitespace-pre-wrap text-[15px] leading-8 text-foreground/85">
          {content}
        </div>
      </article>
    </div>
  );
}
