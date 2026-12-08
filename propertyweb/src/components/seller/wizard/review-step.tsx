"use client";

import { Button } from "@/components/ui/button";
import { formatCalendarDate } from "@/lib/format";
import { mediaAbsoluteUrl } from "@/lib/api";
import type { Translate } from "@/lib/i18n/post-property";
import { PricePreview } from "./steps";
import {
  FACING_LABEL_KEYS,
  FURNISHING_LABEL_KEYS,
  POSSESSION_LABEL_KEYS,
  STEPS,
  areaLabelKey,
  detailFieldsFor,
  effectiveTypeSlug,
  typeLabel,
  type Catalog,
  type StepIndex,
  type WizardDraft,
} from "./model";

type Row = [label: string, value: string | null | undefined];

function Section({
  step,
  t,
  rows,
  onEdit,
  children,
}: {
  step: StepIndex;
  t: Translate;
  rows: Row[];
  onEdit: (s: StepIndex) => void;
  children?: React.ReactNode;
}) {
  const name = t(STEPS[step].nameKey);
  return (
    <section className="border-b border-border py-5 first:pt-0 last:border-b-0" aria-labelledby={`pp-review-${step}`}>
      <div className="flex items-center justify-between gap-3">
        <h3 id={`pp-review-${step}`} className="text-sm font-semibold tracking-tight">
          {name}
        </h3>
        <Button type="button" variant="link" size="sm" className="h-auto px-0" onClick={() => onEdit(step)} aria-label={t("editSection", { section: name })}>
          {t("edit")}
        </Button>
      </div>
      {rows.length ? (
        <dl className="mt-3 grid gap-x-6 gap-y-2 text-sm sm:grid-cols-2">
          {rows.map(([label, value]) => (
            <div key={label} className="grid gap-0.5">
              <dt className="text-xs text-muted-foreground">{label}</dt>
              <dd className="break-words">{value?.trim() ? value : "—"}</dd>
            </div>
          ))}
        </dl>
      ) : null}
      {children}
    </section>
  );
}

export function ReviewStep({
  draft,
  t,
  catalog,
  onEdit,
}: {
  draft: WizardDraft;
  t: Translate;
  catalog: Catalog;
  onEdit: (s: StepIndex) => void;
}) {
  const typeSlug = effectiveTypeSlug(draft, catalog.propertyTypes);
  const pt = catalog.propertyTypes.find((x) => x.slug === typeSlug);
  const loc = catalog.localities.find((l) => l.slug === draft.localitySlug);
  const f = detailFieldsFor(typeSlug, draft.purpose);
  const isRent = draft.purpose === "rent";
  const furnishing = draft.furnishingStatus as keyof typeof FURNISHING_LABEL_KEYS;
  const possession = draft.possessionStatus as keyof typeof POSSESSION_LABEL_KEYS;

  const details: Row[] = [];
  if (f.rooms) {
    details.push([t("bedroomsLabel"), draft.bedrooms], [t("bathroomsLabel"), draft.bathrooms]);
  }
  details.push([t(areaLabelKey(typeSlug)), draft.areaSqft]);
  if (f.parking) details.push([t("parkingLabel"), draft.parkingCount]);
  if (f.furnishing) {
    details.push([t("furnishingLabel"), FURNISHING_LABEL_KEYS[furnishing] ? t(FURNISHING_LABEL_KEYS[furnishing]) : t("notSpecified")]);
  }
  if (f.possession) {
    details.push([t("possessionLabel"), POSSESSION_LABEL_KEYS[possession] ? t(POSSESSION_LABEL_KEYS[possession]) : t("notSpecified")]);
  }
  if (f.availableFrom) {
    details.push([t("availableFromLabel"), draft.availableFrom ? formatCalendarDate(draft.availableFrom) : null]);
  }
  if (f.land) details.push([t("roadAccessLabel"), draft.landRoadAccess], [t("surveyNoLabel"), draft.landSurveyNo]);
  if (f.agri) details.push([t("waterSourceLabel"), draft.agriWaterSource], [t("soilTypeLabel"), draft.agriSoilType]);
  if (f.extras) {
    const facing = draft.facing as keyof typeof FACING_LABEL_KEYS;
    const age = draft.ageYears.trim();
    details.push(
      [t("facingLabel"), FACING_LABEL_KEYS[facing] ? t(FACING_LABEL_KEYS[facing]) : null],
      [t("ageLabel"), age === "" ? null : Number(age) === 0 ? t("newConstruction") : t("yearsCount", { n: Number(age) })],
      [
        t("maintenanceLabel"),
        draft.maintenancePerMonth.trim() ? `₹${Number(draft.maintenancePerMonth).toLocaleString("en-IN")}` : null,
      ],
      [t("floorNumberLabel"), draft.floorNumber],
      [t("totalFloorsLabel"), draft.totalFloors],
      [t("tourLabel"), draft.tourUrl],
    );
  }

  return (
    <div>
      <Section
        step={0}
        t={t}
        onEdit={onEdit}
        rows={[
          [t("purposeLabel"), isRent ? t("purposeRent") : t("purposeSell")],
          [t("typeLabel"), pt ? typeLabel(t, pt.slug, pt.name) : null],
          [t("titleLabel"), draft.title],
          [t("descriptionLabel"), draft.description],
        ]}
      />
      <Section
        step={1}
        t={t}
        onEdit={onEdit}
        rows={[
          [t("localityLabel"), loc?.name],
          [t("addressLabel"), draft.addressLine],
          [t("cityLabel"), draft.city],
          [t("pincodeLabel"), draft.pincode],
        ]}
      />
      <Section step={2} t={t} onEdit={onEdit} rows={details} />
      <Section
        step={3}
        t={t}
        onEdit={onEdit}
        rows={isRent ? [[t("depositLabel"), draft.securityDeposit ? `₹${Number(draft.securityDeposit).toLocaleString("en-IN")}` : null]] : []}
      >
        <div className="mt-3">
          <PricePreview draft={draft} t={t} />
        </div>
      </Section>
      <Section
        step={4}
        t={t}
        onEdit={onEdit}
        rows={[
          [t("photosLabel"), t("photosCount", { n: draft.imageUrls.length })],
          [t("floorPlansLabel"), t("floorPlansCount", { n: draft.floorPlanUrls.length })],
          [t("videoLabel"), draft.videoUrl],
        ]}
      >
        {draft.imageUrls.length ? (
          <ul className="mt-3 flex gap-2 overflow-x-auto pb-1">
            {draft.imageUrls.slice(0, 8).map((u, i) => (
              <li key={u} className="aspect-4/3 w-24 shrink-0 overflow-hidden rounded-sm border bg-muted/30">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={mediaAbsoluteUrl(u)} alt={t("photoAlt", { n: i + 1 })} className="size-full object-cover" />
              </li>
            ))}
          </ul>
        ) : null}
      </Section>
    </div>
  );
}
