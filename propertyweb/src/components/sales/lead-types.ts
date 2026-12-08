export type Lead = {
  id: number;
  status?: string | null;
  stage?: string | null;
  source?: string | null;
  createdAt?: string | null;
  updatedAt?: string | null;
  propertyId?: number | null;
  propertyTitle?: string | null;
  propertySlug?: string | null;
  propertyPrice?: number | null;
  propertyLocality?: string | null;
  buyerName?: string | null;
  buyerPhone?: string | null;
  buyerEmail?: string | null;
  message?: string | null;
  notes?: string | null;
  followUpOn?: string | null;
  visitDate?: string | null;
  visitSlot?: string | null;
  dealValue?: number | null;
  assignedSalesId?: number | null;
  assignedSalesName?: string | null;
  firstContactedAt?: string | null;
  overdue?: boolean;
  dueToday?: boolean;
  history?: LeadActivity[];
};

export type LeadActivity = {
  id: number;
  kind: "NOTE" | "CALL" | "WHATSAPP" | "EMAIL" | "STAGE" | "ASSIGN" | "VISIT" | "AUTO";
  body?: string | null;
  createdAt: string;
  by?: string | null;
};

export type SalesSummary = {
  stages: Record<string, number>;
  open: number;
  due: number;
  visitsToday: number;
  visitsWeek: number;
  won: number;
  winRate: number | null;
  wonValue: number;
  replyHours30d: number | null;
  scope: "mine" | "team";
};

export const ACTIVITY_LABEL: Record<LeadActivity["kind"], string> = {
  NOTE: "Note",
  CALL: "Call",
  WHATSAPP: "WhatsApp",
  EMAIL: "Email",
  STAGE: "Stage",
  ASSIGN: "Assigned",
  VISIT: "Visit",
  AUTO: "Automatic",
};

export const SLOT_LABEL: Record<string, string> = {
  morning: "Morning",
  afternoon: "Afternoon",
  evening: "Evening",
};

/** "2.5 h", "40 min", "3 days" from a number of hours. */
export function formatHours(h: number | null | undefined): string {
  if (h == null || Number.isNaN(h)) return "—";
  if (h < 1) return `${Math.max(1, Math.round(h * 60))} min`;
  if (h < 48) return `${h < 10 ? h.toFixed(1) : Math.round(h)} h`;
  return `${Math.round(h / 24)} days`;
}
