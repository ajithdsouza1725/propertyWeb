/**
 * Saved WhatsApp replies for the sales panel. Placeholders:
 *   {buyer}    buyer's first name ("there" when unknown)
 *   {property} property title in quotes ("the property" when unknown)
 *   {visit}    site visit date and slot, e.g. "Sat, 12 Dec, morning"
 *   {sales}    the signed-in sales person's name
 */
export type WhatsAppTemplate = {
  key: string;
  label: string;
  text: string;
  /** The template only makes sense once a site visit date is set on the lead. */
  needsVisit?: boolean;
};

export const WHATSAPP_TEMPLATES: WhatsAppTemplate[] = [
  {
    key: "first",
    label: "First reply",
    text:
      "Hello {buyer}, this is {sales} from RohanReality. Thank you for your enquiry about {property}. " +
      "When is a good time to call you? I can also share more photos, the exact location and the documents here.",
  },
  {
    key: "details",
    label: "Share details / brochure",
    text:
      "Hello {buyer}, as promised, here are the details for {property}. I am sending the brochure, photos and " +
      "location pin in this chat. Let me know if you have any questions or would like to see it in person.\n\n– {sales}, RohanReality",
  },
  {
    key: "confirm",
    label: "Confirm site visit",
    needsVisit: true,
    text:
      "Hello {buyer}, your site visit for {property} is confirmed for {visit}. I will send the location pin and " +
      "meet you there. If anything changes, just message or call me on this number.\n\n– {sales}, RohanReality",
  },
  {
    key: "after",
    label: "After-visit follow-up",
    text:
      "Hello {buyer}, thank you for taking the time to visit {property}. What did you think? I am happy to help " +
      "with the price discussion, the documents or a home loan if needed.\n\n– {sales}, RohanReality",
  },
  {
    key: "reminder",
    label: "Gentle reminder",
    text:
      "Hello {buyer}, just checking in about {property}. Are you still looking? If it is not quite right, I can " +
      "send you similar homes in the same area.\n\n– {sales}, RohanReality",
  },
];

export type TemplateValues = {
  buyerName?: string | null;
  propertyTitle?: string | null;
  /** Already formatted, e.g. "Sat, 12 Dec, morning". */
  visit?: string | null;
  salesName?: string | null;
};

export function fillWhatsAppTemplate(text: string, v: TemplateValues): string {
  const buyer = (v.buyerName ?? "").trim().split(/\s+/)[0] || "there";
  const property = v.propertyTitle?.trim() ? `"${v.propertyTitle.trim()}"` : "the property";
  const sales = v.salesName?.trim() || "the RohanReality team";
  return text
    .replaceAll("{buyer}", buyer)
    .replaceAll("{property}", property)
    .replaceAll("{visit}", v.visit?.trim() || "the agreed time")
    .replaceAll("{sales}", sales);
}

/**
 * wa.me number for a buyer: Indian numbers (10 digits, 0-prefixed or 91-prefixed) become 91XXXXXXXXXX;
 * anything else with 11–15 digits is treated as already international (e.g. NRI buyers). Null if unusable.
 */
export function whatsAppNumber(phone: string | null | undefined): string | null {
  let d = (phone ?? "").replace(/\D/g, "");
  if (d.startsWith("00")) d = d.slice(2);
  if (d.length === 11 && d.startsWith("0")) d = d.slice(1);
  if (d.length === 10) return /^[6-9]/.test(d) ? `91${d}` : null;
  return d.length >= 11 && d.length <= 15 ? d : null;
}

export function whatsAppReplyUrl(phone: string | null | undefined, message: string): string | null {
  const n = whatsAppNumber(phone);
  return n ? `https://wa.me/${n}?text=${encodeURIComponent(message)}` : null;
}
