import { formatCalendarDate } from "@/lib/format";

export type VideoEmbed = { provider: "youtube" | "vimeo"; id: string; src: string };

const YT_ID = /^[A-Za-z0-9_-]{11}$/;

/**
 * Turns a YouTube or Vimeo link into a privacy-friendly embed URL.
 * Handles youtu.be/<id>, watch?v=<id>, shorts/<id>, embed/<id>, live/<id> and vimeo.com/<id>,
 * player.vimeo.com/video/<id>. Anything else (or non-https) gives null.
 */
export function videoEmbed(url: string | null | undefined): VideoEmbed | null {
  if (!url) return null;
  let u: URL;
  try {
    u = new URL(url.trim());
  } catch {
    return null;
  }
  if (u.protocol !== "https:") return null;
  const host = u.hostname.toLowerCase().replace(/^(www\.|m\.)/, "");
  const parts = u.pathname.split("/").filter(Boolean);

  let yt: string | null = null;
  if (host === "youtu.be") yt = parts[0] ?? null;
  else if (host === "youtube.com" || host === "youtube-nocookie.com") {
    if (parts[0] === "watch") yt = u.searchParams.get("v");
    else if (["shorts", "embed", "live", "v"].includes(parts[0] ?? "")) yt = parts[1] ?? null;
  }
  if (yt && YT_ID.test(yt)) {
    return { provider: "youtube", id: yt, src: `https://www.youtube-nocookie.com/embed/${yt}?rel=0` };
  }

  if (host === "vimeo.com" || host === "player.vimeo.com") {
    const id = [...parts].reverse().find((p) => /^\d{6,12}$/.test(p));
    if (id) return { provider: "vimeo", id, src: `https://player.vimeo.com/video/${id}?dnt=1` };
  }
  return null;
}

/** Today's date in India as yyyy-MM-dd. */
export function todayIST(): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

/** "Available now" when the date is today or past, else "Available from 15 Jan 2027". */
export function availabilityLabel(ymd: string | null | undefined): string | null {
  if (!ymd) return null;
  const d = ymd.slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(d)) return null;
  return d <= todayIST() ? "Available now" : `Available from ${formatCalendarDate(d)}`;
}

export const VERIFICATION_DOCS: { key: string; label: string }[] = [
  { key: "title_deed", label: "Title deed" },
  { key: "khata", label: "Khata" },
  { key: "encumbrance_certificate", label: "Encumbrance certificate" },
  { key: "tax_receipts", label: "Property tax receipts" },
  { key: "building_approval", label: "Building approval" },
  { key: "site_visit_done", label: "Site visit by our team" },
];

export function verificationDocLabel(key: string): string {
  return VERIFICATION_DOCS.find((d) => d.key === key)?.label ?? key.replace(/_/g, " ");
}
