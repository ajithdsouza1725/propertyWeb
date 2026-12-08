import type { MetadataRoute } from "next";
import { ROHAN_PROJECTS } from "@/lib/rohan-projects";
import { GUIDES } from "@/lib/guides";
import { getBuilders } from "@/lib/builders";

const API = process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:8080";
const SITE = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

type Property = { slug: string; updatedAt?: string; localitySlug?: string | null; propertyTypeSlug?: string | null };
type Locality = { slug: string };

async function fetchJson<T>(path: string): Promise<T> {
  const res = await fetch(`${API}${path}`, { next: { revalidate: 3600 } });
  if (!res.ok) return [] as unknown as T;
  return res.json();
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = SITE.replace(/\/$/, "");

  // Static pages
  const staticPages: MetadataRoute.Sitemap = [
    { url: base, changeFrequency: "daily", priority: 1.0 },
    { url: `${base}/listings`, changeFrequency: "hourly", priority: 0.9 },
    { url: `${base}/listings?purpose=buy`, changeFrequency: "hourly", priority: 0.8 },
    { url: `${base}/listings?purpose=rent`, changeFrequency: "hourly", priority: 0.8 },
    { url: `${base}/localities`, changeFrequency: "weekly", priority: 0.7 },
    { url: `${base}/projects`, changeFrequency: "monthly", priority: 0.8 },
    { url: `${base}/list-your-property`, changeFrequency: "monthly", priority: 0.6 },
    { url: `${base}/post-requirement`, changeFrequency: "monthly", priority: 0.6 },
    { url: `${base}/property-valuation`, changeFrequency: "monthly", priority: 0.6 },
    { url: `${base}/home-loan`, changeFrequency: "monthly", priority: 0.6 },
    { url: `${base}/about`, changeFrequency: "monthly", priority: 0.4 },
    { url: `${base}/contact`, changeFrequency: "monthly", priority: 0.4 },
    { url: `${base}/faq`, changeFrequency: "monthly", priority: 0.5 },
    { url: `${base}/map`, changeFrequency: "daily", priority: 0.7 },
    { url: `${base}/nri`, changeFrequency: "monthly", priority: 0.6 },
    ...ROHAN_PROJECTS.map((p) => ({
      url: `${base}/projects/${p.slug}`,
      changeFrequency: "monthly" as const,
      priority: 0.6,
    })),
    { url: `${base}/guides`, changeFrequency: "monthly", priority: 0.6 },
    ...GUIDES.map((g) => ({
      url: `${base}/guides/${g.slug}`,
      lastModified: new Date(g.updated),
      changeFrequency: "monthly" as const,
      priority: 0.6,
    })),
    { url: `${base}/builders`, changeFrequency: "monthly", priority: 0.5 },
    ...getBuilders().map((b) => ({
      url: `${base}/builders/${b.slug}`,
      changeFrequency: "monthly" as const,
      priority: 0.5,
    })),
    { url: `${base}/fees`, changeFrequency: "monthly", priority: 0.4 },
    { url: `${base}/terms`, changeFrequency: "yearly", priority: 0.2 },
    { url: `${base}/privacy`, changeFrequency: "yearly", priority: 0.2 },
  ];

  // Dynamic property pages
  let propertyPages: MetadataRoute.Sitemap = [];
  let comboPages: MetadataRoute.Sitemap = [];
  try {
    // The API caps page size at 50, so walk every page (bounded to 200 pages = 10k listings).
    const props: Property[] = [];
    for (let page = 0; page < 200; page++) {
      const data = await fetchJson<{ content: Property[]; totalPages?: number }>(
        `/api/public/properties?size=50&page=${page}`
      );
      const rows = Array.isArray(data?.content) ? data.content : [];
      props.push(...rows);
      if (rows.length < 50 || (data.totalPages != null && page + 1 >= data.totalPages)) break;
    }
    propertyPages = props.map((p) => ({
      url: `${base}/property/${p.slug}`,
      lastModified: p.updatedAt ? new Date(p.updatedAt) : undefined,
      changeFrequency: "weekly" as const,
      priority: 0.8,
    }));
    // "<Type> in <Area>" landing pages, only where at least one listing is live.
    const combos = new Set(
      props
        .filter((p) => p.localitySlug && p.propertyTypeSlug)
        .map((p) => `${p.localitySlug}/${p.propertyTypeSlug}`),
    );
    comboPages = [...combos].map((c) => ({
      url: `${base}/locality/${c}`,
      changeFrequency: "daily" as const,
      priority: 0.7,
    }));
  } catch {}

  // Dynamic locality pages
  let localityPages: MetadataRoute.Sitemap = [];
  try {
    const locs = await fetchJson<Locality[]>("/api/public/localities");
    if (Array.isArray(locs)) {
      localityPages = locs.map((l) => ({
        url: `${base}/locality/${l.slug}`,
        changeFrequency: "daily" as const,
        priority: 0.7,
      }));
    }
  } catch {}

  return [...staticPages, ...propertyPages, ...localityPages, ...comboPages];
}
