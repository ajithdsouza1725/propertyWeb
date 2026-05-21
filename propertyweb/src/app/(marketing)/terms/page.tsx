import { Breadcrumb, BreadcrumbItem, BreadcrumbLink, BreadcrumbList, BreadcrumbPage, BreadcrumbSeparator } from "@/components/ui/breadcrumb";
import { apiFetch } from "@/lib/api";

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
  return "Our terms of use are being finalized. Please check back soon or contact us at support@mangalorehomes.in for any questions.";
}

export default async function TermsPage() {
  const content = await getTermsBody();

  return (
    <div className="mx-auto max-w-4xl px-4 py-10">
      <Breadcrumb>
        <BreadcrumbList>
          <BreadcrumbItem>
            <BreadcrumbLink href="/">Home</BreadcrumbLink>
          </BreadcrumbItem>
          <BreadcrumbSeparator />
          <BreadcrumbItem>
            <BreadcrumbPage>Terms</BreadcrumbPage>
          </BreadcrumbItem>
        </BreadcrumbList>
      </Breadcrumb>

      <h1 className="mt-6 text-3xl font-semibold tracking-tight">Terms &amp; Conditions</h1>
      <div className="prose prose-zinc mt-4 max-w-none whitespace-pre-wrap dark:prose-invert">{content}</div>
    </div>
  );
}
