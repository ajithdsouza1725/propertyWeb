/** Helpers for the "<type> in <area>" landing pages (e.g. /locality/kadri/apartment). */

/** Plural, sentence-case label for a property type: "Apartment" → "Apartments", "Land" → "Land". */
export function typePlural(name: string): string {
  const n = name.trim();
  if (/land$/i.test(n)) return n;
  if (/^(commercial|residential)$/i.test(n)) return `${n} properties`;
  if (/s$/i.test(n)) return n;
  return `${n}s`;
}

/** Same as typePlural, lower-cased after the first word for use mid-sentence. */
export function typePluralLower(name: string): string {
  return typePlural(name).toLowerCase();
}
