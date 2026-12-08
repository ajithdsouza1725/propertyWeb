/**
 * Team profiles edited under Admin → Team profiles and stored in CMS section "team" as
 * `{ members: TeamMember[] }`. Shown on the public About page; nothing is shown when empty.
 */
export type TeamMember = {
  name: string;
  role: string;
  photoUrl: string;
  phone: string;
  reraId: string;
  bio: string;
};

export const EMPTY_MEMBER: TeamMember = { name: "", role: "", photoUrl: "", phone: "", reraId: "", bio: "" };

export const BIO_MAX = 280;

function str(v: unknown, max = 200): string {
  return typeof v === "string" ? v.trim().slice(0, max) : "";
}

/** Reads the stored payload; drops entries without a name and malformed fields. */
export function parseTeam(raw: unknown): TeamMember[] {
  const list = raw && typeof raw === "object" ? (raw as { members?: unknown }).members : null;
  if (!Array.isArray(list)) return [];
  return list
    .map((m): TeamMember => {
      const o = (m && typeof m === "object" ? m : {}) as Record<string, unknown>;
      return {
        name: str(o.name, 80),
        role: str(o.role, 80),
        photoUrl: str(o.photoUrl, 500),
        phone: str(o.phone, 20),
        reraId: str(o.reraId, 60),
        bio: str(o.bio, BIO_MAX),
      };
    })
    .filter((m) => m.name.length > 0);
}
