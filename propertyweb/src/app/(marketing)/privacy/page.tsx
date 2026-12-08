import type { Metadata } from "next";
import { PageIntro } from "@/components/site/page-intro";
import { apiFetch } from "@/lib/api";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description: "How RohanReality collects, uses and protects your personal data.",
  alternates: { canonical: "/privacy" },
};


const PLACEHOLDER_RE = /starter privacy|sign in as admin|not configured yet/i;

async function getPrivacyBody(): Promise<string> {
  try {
    const m = await apiFetch<Record<string, unknown>>("/api/public/cms/privacy");
    if (typeof m.content === "string" && m.content.trim() && !PLACEHOLDER_RE.test(m.content)) {
      return m.content.trim();
    }
  } catch {
    // ignore
  }
  return "Our privacy policy is being finalized. Please check back soon or reach us through the Contact page.";
}

export default async function PrivacyPage() {
  const content = await getPrivacyBody();

  return (
    <div className="bg-background">
      <PageIntro
        eyebrow="Legal"
        title="Privacy"
        accent="policy"
        breadcrumb={[{ label: "Home", href: "/" }, { label: "Privacy" }]}
      />
      <article className="mx-auto max-w-3xl px-6 py-16 lg:py-24">
        <div className="whitespace-pre-wrap text-[15px] leading-8 text-foreground/85">
          {content}
        </div>
      </article>
    </div>
  );
}
