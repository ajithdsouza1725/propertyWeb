/**
 * Structured data for search engines. Renders one <script type="application/ld+json">.
 * `<` is escaped as < so text from the CMS or listings can never close the script tag.
 * Server-safe: works in server and client components.
 */
export function JsonLd({ data }: { data: Record<string, unknown> | Record<string, unknown>[] }) {
  const json = JSON.stringify(data).replace(/</g, "\\u003c");
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: json }} />;
}

/** Canonical site origin without trailing slash (NEXT_PUBLIC_SITE_URL, localhost in dev). */
export function siteOrigin(): string {
  return (process.env.NEXT_PUBLIC_SITE_URL?.trim() || "http://localhost:3000").replace(/\/$/, "");
}

/** Absolute URL on this site for a path like "/guides". */
export function absoluteUrl(path: string): string {
  if (/^https?:\/\//i.test(path)) return path;
  return `${siteOrigin()}${path.startsWith("/") ? path : `/${path}`}`;
}

export type Crumb = { label: string; href?: string };

/** schema.org BreadcrumbList. The last crumb (current page) may omit its link. */
export function breadcrumbJsonLd(crumbs: Crumb[]): Record<string, unknown> {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: crumbs.map((c, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: c.label,
      ...(c.href ? { item: absoluteUrl(c.href) } : {}),
    })),
  };
}

export function BreadcrumbJsonLd({ crumbs }: { crumbs: Crumb[] }) {
  if (!crumbs.length) return null;
  return <JsonLd data={breadcrumbJsonLd(crumbs)} />;
}
