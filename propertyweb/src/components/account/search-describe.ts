const PURPOSE: Record<string, string> = { buy: "For sale", rent: "To let", plots: "Plots" };

function titleCase(s: string) {
  return s.replace(/[-_]+/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
}

/** "For sale · Kadri · Apartment · 2+ BHK · under 60L" from a listings query string. */
export function describeSearch(query: string): string {
  const p = new URLSearchParams(query);
  const parts: string[] = [];
  const purpose = p.get("purpose");
  if (purpose) parts.push(PURPOSE[purpose] ?? titleCase(purpose));
  const locality = p.get("locality");
  if (locality) parts.push(titleCase(locality));
  const type = p.get("type");
  if (type) parts.push(titleCase(type));
  const bhk = p.get("minBedrooms");
  if (bhk) parts.push(`${bhk}+ BHK`);
  const budget = p.get("budget");
  if (budget) parts.push(titleCase(budget));
  const area = p.get("minAreaSqft");
  if (area) parts.push(`${area}+ sq.ft`);
  const q = p.get("q");
  if (q) parts.push(`“${q}”`);
  return parts.length ? parts.join(" · ") : "All listings";
}

/** Short default name for a new saved search. */
export function defaultSearchName(query: string): string {
  const d = describeSearch(query);
  return d.length > 60 ? `${d.slice(0, 57)}…` : d;
}
