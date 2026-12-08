"use client";

import { useEffect, useState } from "react";
import { fetchPublicLocalities, fetchPublicPropertyTypes, type PublicLocality, type PublicPropertyType } from "@/lib/catalog";

const FALLBACK_TYPES: PublicPropertyType[] = [
  { id: 0, name: "Residential", slug: "residential" },
  { id: 0, name: "Commercial", slug: "commercial" },
  { id: 0, name: "Land", slug: "land" },
  { id: 0, name: "Agricultural Land", slug: "agricultural-land" },
];

/** Live property types and localities for lead forms, with a static fallback for types. */
export function useCatalog() {
  const [types, setTypes] = useState<PublicPropertyType[]>(FALLBACK_TYPES);
  const [localities, setLocalities] = useState<PublicLocality[]>([]);
  useEffect(() => {
    let live = true;
    fetchPublicPropertyTypes()
      .then((t) => { if (live && Array.isArray(t) && t.length) setTypes(t); })
      .catch(() => {});
    fetchPublicLocalities()
      .then((l) => { if (live && Array.isArray(l)) setLocalities(l); })
      .catch(() => {});
    return () => { live = false; };
  }, []);
  return { types, localities };
}

export const selectClass =
  "h-11 w-full rounded-sm border border-border bg-card px-3 text-sm outline-none transition-colors focus-visible:border-gold";

export function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block space-y-2.5">
      <span className="block text-[10px] font-semibold uppercase tracking-[0.28em] text-muted-foreground">{label}</span>
      {children}
    </label>
  );
}

export const PHONE_RE = /^[+]?[0-9 ()-]{7,20}$/;

/** Builds the tagged message body; trims to the API's 3000-char limit. */
export function taggedMessage(tag: string, lines: [string, string | number | null | undefined][], notes?: string) {
  const body = [
    tag,
    ...lines.filter(([, v]) => v !== null && v !== undefined && String(v).trim() !== "").map(([k, v]) => `${k}: ${v}`),
    notes?.trim() ? `Notes: ${notes.trim()}` : "",
  ].filter(Boolean).join("\n");
  return body.slice(0, 2990);
}
