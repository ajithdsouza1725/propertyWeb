import { ROHAN_PROJECTS, type RohanProject } from "@/lib/rohan-projects";
import { PROJECT_SAMPLES, builderSlug, projectBuilder } from "@/lib/project-samples";

export type Builder = {
  slug: string;
  name: string;
  projects: RohanProject[];
  counts: Record<RohanProject["status"], number>;
  localities: string[];
  /** First available image across the builder's projects (official render or sample photo). */
  cover: string | null;
};

/** Builders derived from the project list, grouped by each project's developer. */
export function getBuilders(): Builder[] {
  const map = new Map<string, Builder>();
  for (const p of ROHAN_PROJECTS) {
    const name = projectBuilder(p.slug);
    const slug = builderSlug(name);
    let b = map.get(slug);
    if (!b) {
      b = { slug, name, projects: [], counts: { Ongoing: 0, Upcoming: 0, Completed: 0 }, localities: [], cover: null };
      map.set(slug, b);
    }
    b.projects.push(p);
    b.counts[p.status] += 1;
    const area = p.location.split(",")[0].trim();
    if (!b.localities.includes(area)) b.localities.push(area);
    b.cover ??= p.images[0] ?? PROJECT_SAMPLES[p.slug]?.photos[0] ?? null;
  }
  return [...map.values()].sort((a, b) => b.projects.length - a.projects.length || a.name.localeCompare(b.name));
}

export function getBuilder(slug: string): Builder | null {
  return getBuilders().find((b) => b.slug === slug) ?? null;
}
