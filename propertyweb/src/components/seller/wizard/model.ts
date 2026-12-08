import type { PublicLocality, PublicPropertyType } from "@/lib/catalog";
import type { PostPropertyKey, Translate } from "@/lib/i18n/post-property";

/** Values must match what the database accepts; labels come from the i18n dictionary. */
export const FURNISHING_VALUES = ["unfurnished", "semi-furnished", "furnished"] as const;
export const POSSESSION_VALUES = ["ready", "under-construction"] as const;
export const FURNISHING_LABEL_KEYS: Record<(typeof FURNISHING_VALUES)[number], PostPropertyKey> = {
  unfurnished: "furnishingUnfurnished",
  "semi-furnished": "furnishingSemi",
  furnished: "furnishingFurnished",
};
export const POSSESSION_LABEL_KEYS: Record<(typeof POSSESSION_VALUES)[number], PostPropertyKey> = {
  ready: "possessionReady",
  "under-construction": "possessionUnderConstruction",
};

/** Vastu facing values stored in extraFields.facing (English, as sent to the API). */
export const FACING_VALUES = [
  "North",
  "North-East",
  "East",
  "South-East",
  "South",
  "South-West",
  "West",
  "North-West",
] as const;
export type Facing = (typeof FACING_VALUES)[number];
export const FACING_LABEL_KEYS: Record<Facing, PostPropertyKey> = {
  North: "facingNorth",
  "North-East": "facingNorthEast",
  East: "facingEast",
  "South-East": "facingSouthEast",
  South: "facingSouth",
  "South-West": "facingSouthWest",
  West: "facingWest",
  "North-West": "facingNorthWest",
};

export const MAX_AGE_YEARS = 99;
export const MAX_FLOORS = 200;
/** Fewer photos than this shows a soft (non-blocking) warning in the Photos step. */
export const RECOMMENDED_MIN_PHOTOS = 5;

export const MAX_FLOOR_PLANS = 6;
export const MAX_PHOTOS = 30;
export const TITLE_MAX = 150;

export type Purpose = "sell" | "rent";

/** Everything the seller types. Strings keep exactly what is in the inputs. */
export type WizardDraft = {
  purpose: Purpose;
  propertyTypeSlug: string;
  title: string;
  description: string;
  localitySlug: string;
  addressLine: string;
  city: string;
  pincode: string;
  bedrooms: string;
  bathrooms: string;
  areaSqft: string;
  parkingCount: string;
  furnishingStatus: string;
  possessionStatus: string;
  availableFrom: string;
  landRoadAccess: string;
  landSurveyNo: string;
  agriWaterSource: string;
  agriSoilType: string;
  /** Listing extras (residential/commercial), stored in extraFields. */
  facing: string;
  ageYears: string;
  maintenancePerMonth: string;
  floorNumber: string;
  totalFloors: string;
  tourUrl: string;
  price: string;
  securityDeposit: string;
  imageUrls: string[];
  videoUrl: string;
  floorPlanUrls: string[];
};

export const EMPTY_DRAFT: WizardDraft = {
  purpose: "sell",
  propertyTypeSlug: "",
  title: "",
  description: "",
  localitySlug: "",
  addressLine: "",
  city: "Mangalore",
  pincode: "",
  bedrooms: "",
  bathrooms: "",
  areaSqft: "",
  parkingCount: "",
  furnishingStatus: "",
  possessionStatus: "",
  availableFrom: "",
  landRoadAccess: "",
  landSurveyNo: "",
  agriWaterSource: "",
  agriSoilType: "",
  facing: "",
  ageYears: "",
  maintenancePerMonth: "",
  floorNumber: "",
  totalFloors: "",
  tourUrl: "",
  price: "",
  securityDeposit: "",
  imageUrls: [],
  videoUrl: "",
  floorPlanUrls: [],
};

export type FieldName = keyof WizardDraft;

export const STEPS = [
  { id: "basics", nameKey: "stepBasics", leadKey: "stepBasicsLead" },
  { id: "location", nameKey: "stepLocation", leadKey: "stepLocationLead" },
  { id: "details", nameKey: "stepDetails", leadKey: "stepDetailsLead" },
  { id: "price", nameKey: "stepPrice", leadKey: "stepPriceLead" },
  { id: "media", nameKey: "stepMedia", leadKey: "stepMediaLead" },
  { id: "review", nameKey: "stepReview", leadKey: "stepReviewLead" },
] as const satisfies readonly { id: string; nameKey: PostPropertyKey; leadKey: PostPropertyKey }[];

export type StepIndex = 0 | 1 | 2 | 3 | 4 | 5;
export const LAST_STEP: StepIndex = 5;

export type Catalog = { localities: PublicLocality[]; propertyTypes: PublicPropertyType[] };

/** Property types the seller may pick for the chosen purpose (rent: residential/commercial only). */
export function allowedTypesFor(purpose: Purpose, propertyTypes: PublicPropertyType[]) {
  return purpose === "rent"
    ? propertyTypes.filter((t) => ["residential", "commercial"].includes(String(t.slug)))
    : propertyTypes;
}

/** The type slug in effect: a choice that is no longer allowed (e.g. land after switching to rent) is dropped. */
export function effectiveTypeSlug(d: WizardDraft, propertyTypes: PublicPropertyType[]) {
  const allowed = allowedTypesFor(d.purpose, propertyTypes);
  return allowed.some((t) => t.slug === d.propertyTypeSlug) ? d.propertyTypeSlug.toLowerCase() : "";
}

export const TYPE_LABEL_KEYS: Record<string, PostPropertyKey> = {
  residential: "typeResidential",
  commercial: "typeCommercial",
  land: "typeLand",
  "agricultural-land": "typeAgricultural",
};

export function typeLabel(t: Translate, slug: string, fallbackName?: string) {
  const k = TYPE_LABEL_KEYS[slug];
  return k ? t(k) : fallbackName ?? slug;
}

export function areaLabelKey(typeSlug: string): PostPropertyKey {
  if (typeSlug === "commercial") return "areaBuiltUpLabel";
  if (typeSlug === "land") return "areaPlotLabel";
  if (typeSlug === "agricultural-land") return "areaLandLabel";
  return "areaLabel";
}

/** Which detail fields apply to a property type. */
export function detailFieldsFor(typeSlug: string, purpose: Purpose) {
  const isLandish = typeSlug === "land" || typeSlug === "agricultural-land";
  return {
    rooms: typeSlug === "residential",
    roomsRequired: typeSlug === "residential",
    areaRequired: ["residential", "commercial", "land", "agricultural-land"].includes(typeSlug),
    parking: !isLandish,
    parkingRequired: typeSlug === "commercial",
    furnishing: !isLandish,
    possession: !isLandish,
    availableFrom: purpose === "rent",
    land: typeSlug === "land",
    agri: typeSlug === "agricultural-land",
    /** Facing, age, maintenance, floor and 3D tour. */
    extras: typeSlug === "residential" || typeSlug === "commercial",
  };
}

export function digitsOnly(v: string) {
  return v.replace(/[^\d]/g, "");
}

function positiveInt(v: string) {
  const n = Number(v);
  return v.trim() !== "" && Number.isFinite(n) && n > 0;
}

export function todayYmd() {
  const d = new Date();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${d.getFullYear()}-${m}-${day}`;
}

const VIDEO_HOSTS = ["youtube.com", "www.youtube.com", "m.youtube.com", "youtu.be", "vimeo.com", "www.vimeo.com", "player.vimeo.com"];

/** Client-side mirror of the backend rule: https YouTube or Vimeo link. The backend has the final say. */
export function isAllowedVideoUrl(raw: string) {
  try {
    const u = new URL(raw.trim());
    return u.protocol === "https:" && VIDEO_HOSTS.includes(u.hostname.toLowerCase());
  } catch {
    return false;
  }
}

/** Any well-formed https link (3D / 360° tour hosts vary, so no host list). */
export function isHttpsUrl(raw: string) {
  const v = raw.trim();
  if (!v || /\s/.test(v) || v.length > 500) return false;
  try {
    const u = new URL(v);
    return u.protocol === "https:" && !!u.hostname && u.hostname.includes(".");
  } catch {
    return false;
  }
}

/** The listing-extras inputs as strings (wizard draft / edit page state). */
export type ListingExtrasInput = Pick<
  WizardDraft,
  "facing" | "ageYears" | "maintenancePerMonth" | "floorNumber" | "totalFloors" | "tourUrl"
>;
export type ListingExtrasErrorKey = keyof ListingExtrasInput;

/** Validation for the listing extras; all are optional. Returns i18n keys. */
export function validateListingExtras(x: ListingExtrasInput): Partial<Record<ListingExtrasErrorKey, PostPropertyKey>> {
  const e: Partial<Record<ListingExtrasErrorKey, PostPropertyKey>> = {};
  const intIn = (v: string, min: number, max: number) => {
    if (!/^\d+$/.test(v.trim())) return false;
    const n = Number(v);
    return n >= min && n <= max;
  };
  if (x.ageYears.trim() && !intIn(x.ageYears, 0, MAX_AGE_YEARS)) e.ageYears = "errAge";
  if (x.totalFloors.trim() && !intIn(x.totalFloors, 1, MAX_FLOORS)) e.totalFloors = "errTotalFloors";
  if (x.floorNumber.trim()) {
    if (!intIn(x.floorNumber, 0, MAX_FLOORS)) e.floorNumber = "errFloorNumber";
    else if (!e.totalFloors && x.totalFloors.trim() && Number(x.floorNumber) > Number(x.totalFloors)) {
      e.floorNumber = "errFloorNumber";
    }
  }
  if (x.tourUrl.trim() && !isHttpsUrl(x.tourUrl)) e.tourUrl = "errTourUrl";
  return e;
}

/** extraFields entries for the listing extras; empty inputs are left out. Numbers are sent as numbers. */
export function listingExtrasPayload(x: ListingExtrasInput): Record<string, string | number> {
  const out: Record<string, string | number> = {};
  const num = (v: string) => (v.trim() !== "" && Number.isFinite(Number(v)) ? Number(v) : null);
  if ((FACING_VALUES as readonly string[]).includes(x.facing)) out.facing = x.facing;
  const age = num(x.ageYears);
  if (age != null) out.ageYears = age;
  const maint = num(x.maintenancePerMonth);
  if (maint != null && maint > 0) out.maintenancePerMonth = maint;
  const floor = num(x.floorNumber);
  if (floor != null) out.floorNumber = floor;
  const total = num(x.totalFloors);
  if (total != null) out.totalFloors = total;
  if (x.tourUrl.trim()) out.tourUrl = x.tourUrl.trim();
  return out;
}

/** Reads stored extraFields back into input strings (unknown or malformed values become ""). */
export function listingExtrasFromStored(extras: Record<string, unknown> | null | undefined): ListingExtrasInput {
  const e = extras ?? {};
  const str = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? String(v) : typeof v === "string" ? v.trim() : "");
  const facing = typeof e.facing === "string" && (FACING_VALUES as readonly string[]).includes(e.facing) ? e.facing : "";
  return {
    facing,
    ageYears: str(e.ageYears),
    maintenancePerMonth: str(e.maintenancePerMonth),
    floorNumber: str(e.floorNumber),
    totalFloors: str(e.totalFloors),
    tourUrl: typeof e.tourUrl === "string" ? e.tourUrl.trim() : "",
  };
}

/** extraFields keys managed by the listing-extras inputs. */
export const LISTING_EXTRA_KEYS = ["facing", "ageYears", "maintenancePerMonth", "floorNumber", "totalFloors", "tourUrl"] as const;

export type StepErrors = Partial<Record<FieldName, PostPropertyKey>>;

/** Validation for one step. Messages are i18n keys so they follow the chosen language. */
export function validateStep(step: StepIndex, d: WizardDraft, catalog: Catalog, today: string): StepErrors {
  const e: StepErrors = {};
  const typeSlug = effectiveTypeSlug(d, catalog.propertyTypes);
  const f = detailFieldsFor(typeSlug, d.purpose);

  if (step === 0) {
    if (d.purpose !== "sell" && d.purpose !== "rent") e.purpose = "errPurpose";
    if (!typeSlug) e.propertyTypeSlug = "errType";
    if (!d.title.trim()) e.title = "errTitle";
    else if (d.title.trim().length > TITLE_MAX) e.title = "errTitleLong";
  }
  if (step === 1) {
    if (!catalog.localities.some((l) => l.slug === d.localitySlug)) e.localitySlug = "errLocality";
    if (!d.city.trim()) e.city = "errCity";
    if (d.pincode.trim() && !/^\d{6}$/.test(d.pincode.trim())) e.pincode = "errPincode";
  }
  if (step === 2) {
    if (f.roomsRequired) {
      if (!positiveInt(d.bedrooms)) e.bedrooms = "errBedrooms";
      if (!positiveInt(d.bathrooms)) e.bathrooms = "errBathrooms";
    }
    if (f.areaRequired ? !positiveInt(d.areaSqft) : d.areaSqft.trim() !== "" && !positiveInt(d.areaSqft)) {
      e.areaSqft = "errArea";
    }
    if (f.parkingRequired && !positiveInt(d.parkingCount)) e.parkingCount = "errParking";
    if (f.availableFrom && d.availableFrom) {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(d.availableFrom) || d.availableFrom < today) e.availableFrom = "errAvailableFrom";
    }
    if (f.land) {
      if (!d.landRoadAccess.trim()) e.landRoadAccess = "errRoadAccess";
      if (!d.landSurveyNo.trim()) e.landSurveyNo = "errSurveyNo";
    }
    if (f.agri) {
      if (!d.agriWaterSource.trim()) e.agriWaterSource = "errWaterSource";
      if (!d.agriSoilType.trim()) e.agriSoilType = "errSoilType";
    }
    if (f.extras) Object.assign(e, validateListingExtras(d));
  }
  if (step === 3) {
    if (!positiveInt(d.price)) e.price = d.purpose === "rent" ? "errRent" : "errPrice";
    if (d.purpose === "rent" && d.securityDeposit.trim() !== "") {
      const n = Number(d.securityDeposit);
      if (!Number.isFinite(n) || n < 0) e.securityDeposit = "errDeposit";
    }
  }
  if (step === 4) {
    if (d.videoUrl.trim() && !isAllowedVideoUrl(d.videoUrl)) e.videoUrl = "errVideoUrl";
  }
  return e;
}

/** First step (0–4) that has errors, or null when the whole draft is valid. */
export function firstInvalidStep(d: WizardDraft, catalog: Catalog, today: string): StepIndex | null {
  for (const s of [0, 1, 2, 3, 4] as const) {
    if (Object.keys(validateStep(s, d, catalog, today)).length) return s;
  }
  return null;
}

/** Request body for POST /api/seller/properties (same shape as before, plus the new fields). */
export function buildCreatePayload(d: WizardDraft, catalog: Catalog) {
  const typeSlug = effectiveTypeSlug(d, catalog.propertyTypes);
  const pt = catalog.propertyTypes.find((t) => t.slug === typeSlug);
  const loc = catalog.localities.find((l) => l.slug === d.localitySlug);
  if (!pt) throw new Error("Please choose a property type.");
  if (!loc) throw new Error("Please choose a locality.");
  const f = detailFieldsFor(typeSlug, d.purpose);
  const num = (v: string) => (v.trim() ? Number(v) : null);

  return {
    title: d.title.trim(),
    slug: "",
    purpose: d.purpose,
    propertyTypeId: pt.id,
    localityId: loc.id,
    price: Number(d.price),
    securityDeposit: d.purpose === "rent" ? num(d.securityDeposit) : null,
    description: d.description.trim() || null,
    addressLine: d.addressLine.trim() || null,
    city: d.city.trim() || "Mangalore",
    pincode: d.pincode.trim() || null,
    bedrooms: f.rooms ? num(d.bedrooms) : null,
    bathrooms: f.rooms ? num(d.bathrooms) : null,
    areaSqft: num(d.areaSqft),
    parkingCount: f.parking ? num(d.parkingCount) : null,
    furnishingStatus: f.furnishing && d.furnishingStatus ? d.furnishingStatus : null,
    possessionStatus: f.possession && d.possessionStatus ? d.possessionStatus : null,
    availableFrom: f.availableFrom && d.availableFrom ? d.availableFrom : null,
    videoUrl: d.videoUrl.trim() || null,
    // Backend rejects a floor plan that is also one of the listing's photos.
    floorPlanUrls: d.floorPlanUrls.length
      ? d.floorPlanUrls.filter((u) => !d.imageUrls.includes(u)).slice(0, MAX_FLOOR_PLANS)
      : null,
    extraFields: {
      ...(typeSlug === "land" ? { roadAccess: d.landRoadAccess.trim(), surveyNo: d.landSurveyNo.trim() } : {}),
      ...(typeSlug === "agricultural-land"
        ? { waterSource: d.agriWaterSource.trim(), soilType: d.agriSoilType.trim() }
        : {}),
      ...(f.extras ? listingExtrasPayload(d) : {}),
    },
  };
}

/** Restores a stored draft defensively: unknown keys dropped, wrong types replaced by defaults. */
export function sanitizeDraft(raw: unknown): WizardDraft | null {
  if (!raw || typeof raw !== "object") return null;
  const r = raw as Record<string, unknown>;
  const out: WizardDraft = { ...EMPTY_DRAFT, imageUrls: [], floorPlanUrls: [] };
  for (const k of Object.keys(EMPTY_DRAFT) as FieldName[]) {
    const v = r[k];
    if (k === "imageUrls" || k === "floorPlanUrls") {
      if (Array.isArray(v)) out[k] = v.filter((x): x is string => typeof x === "string");
    } else if (k === "purpose") {
      if (v === "sell" || v === "rent") out.purpose = v;
    } else if (typeof v === "string") {
      out[k] = v;
    }
  }
  out.floorPlanUrls = out.floorPlanUrls.slice(0, MAX_FLOOR_PLANS);
  return out;
}

export function draftHasContent(d: WizardDraft) {
  return (Object.keys(EMPTY_DRAFT) as FieldName[]).some((k) => {
    const a = d[k];
    const b = EMPTY_DRAFT[k];
    return Array.isArray(a) ? a.length > 0 : a !== b;
  });
}

/** Indian-style compact amount in words: 75 Lakh, 1.25 Crore. */
export function amountInWords(t: Translate, n: number) {
  const trim = (x: number) => x.toFixed(2).replace(/\.?0+$/, "");
  if (n >= 10_000_000) return `₹${trim(n / 10_000_000)} ${t("crore")}`;
  if (n >= 100_000) return `₹${trim(n / 100_000)} ${t("lakh")}`;
  return null;
}
