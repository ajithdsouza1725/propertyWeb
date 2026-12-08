/**
 * RohanReality fee schedule shown on /fees.
 *
 * OWNER: fill in the real figures below and set `confirmed: true`.
 * Every value marked PLACEHOLDER is a sensible starting point, not a decided rate. While
 * `confirmed` is false the page shows "to be confirmed" next to each rate and a note that the
 * rate in the written agreement applies.
 *
 * Why a file and not Admin → CMS: the backend only accepts the CMS sections homepage, seo,
 * settings, privacy and terms (AdminCmsController / PublicCmsController ALLOWED sets), and each
 * admin editor overwrites its whole section on save, so fees cannot be stored there without a
 * backend change. Adding "fees" to both Java sets would let an admin page edit these values.
 */
export type FeeRate = {
  /** Who pays and when, e.g. "Buyer". */
  who: string;
  /** Headline rate, e.g. "1% of the sale value". */
  rate: string;
  note?: string;
};

export const FEES = {
  /** Set to true once the owner has approved every figure below. */
  confirmed: false,
  updated: "2026-12-07",
  sale: [
    // PLACEHOLDER: set by admin/owner
    { who: "Buyer", rate: "1% of the final sale price", note: "Payable only if you buy a property we introduced to you." },
    // PLACEHOLDER: set by admin/owner
    { who: "Seller (when we represent you)", rate: "1% of the final sale price", note: "Only if you sign a written mandate for us to market and close the sale." },
  ] satisfies FeeRate[],
  rent: [
    // PLACEHOLDER: set by admin/owner
    { who: "Tenant", rate: "15 days' rent", note: "Payable only if you rent a property we introduced to you." },
    // PLACEHOLDER: set by admin/owner
    { who: "Owner (when we find your tenant)", rate: "15 days' rent", note: "Only if you ask us in writing to find a tenant for you." },
  ] satisfies FeeRate[],
  /** GST on brokerage for real estate agent services. */
  gstRate: "18%",
  /** PLACEHOLDER: minimum fee, or "" for none. */
  minimumFee: "",
};

export type FeeSchedule = {
  confirmed: boolean;
  updated: string;
  sale: FeeRate[];
  rent: FeeRate[];
  gstRate: string;
  minimumFee: string;
};

function rates(v: unknown, fallback: FeeRate[]): FeeRate[] {
  if (!Array.isArray(v)) return fallback;
  const out = v
    .filter((r): r is Record<string, unknown> => !!r && typeof r === "object")
    .map((r) => ({ who: String(r.who ?? "").trim(), rate: String(r.rate ?? "").trim(), note: String(r.note ?? "").trim() || undefined }))
    .filter((r) => r.who && r.rate);
  return out.length ? out : fallback;
}

/** Admin → Fees saves to CMS section "fees"; anything missing falls back to the defaults above. */
export function mergeFees(payload: Record<string, unknown> | null | undefined): FeeSchedule {
  const p = payload ?? {};
  return {
    confirmed: typeof p.confirmed === "boolean" ? p.confirmed : FEES.confirmed,
    updated: typeof p.updated === "string" && p.updated ? p.updated : FEES.updated,
    sale: rates(p.sale, FEES.sale),
    rent: rates(p.rent, FEES.rent),
    gstRate: typeof p.gstRate === "string" && p.gstRate.trim() ? p.gstRate.trim() : FEES.gstRate,
    minimumFee: typeof p.minimumFee === "string" ? p.minimumFee.trim() : FEES.minimumFee,
  };
}
