"use client";

import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { formatINR } from "@/lib/format";
import type { Translate } from "@/lib/i18n/post-property";
import { ChoiceGroup, Field, controlA11y } from "./fields";
import { ImageUploadField } from "./image-upload-field";
import {
  FACING_LABEL_KEYS,
  FACING_VALUES,
  FURNISHING_LABEL_KEYS,
  FURNISHING_VALUES,
  MAX_FLOOR_PLANS,
  MAX_PHOTOS,
  POSSESSION_LABEL_KEYS,
  POSSESSION_VALUES,
  RECOMMENDED_MIN_PHOTOS,
  TITLE_MAX,
  allowedTypesFor,
  amountInWords,
  areaLabelKey,
  detailFieldsFor,
  digitsOnly,
  effectiveTypeSlug,
  typeLabel,
  type Catalog,
  type FieldName,
  type WizardDraft,
} from "./model";

export type StepProps = {
  draft: WizardDraft;
  update: (patch: Partial<WizardDraft>) => void;
  t: Translate;
  /** Translated message when the error for this field should be shown, else null. */
  errorFor: (name: FieldName) => string | null;
  touch: (name: FieldName) => void;
  catalog: Catalog;
  catalogLoading: boolean;
  token: string | null;
  today: string;
};

const NONE = "__none__";

function TextField({
  name,
  label,
  p,
  hint,
  placeholder,
  requirement,
  numeric,
  maxLength,
  autoComplete,
  type,
}: {
  name: Exclude<FieldName, "imageUrls" | "floorPlanUrls" | "purpose">;
  label: string;
  p: StepProps;
  hint?: string;
  placeholder?: string;
  requirement?: string;
  numeric?: boolean;
  maxLength?: number;
  autoComplete?: string;
  type?: "url";
}) {
  const error = p.errorFor(name);
  return (
    <Field name={name} label={label} hint={hint} error={error} requirement={requirement}>
      <Input
        {...controlA11y(name, { hint: !!hint, error })}
        className="h-11"
        type={type}
        value={p.draft[name]}
        placeholder={placeholder}
        inputMode={numeric ? "numeric" : type === "url" ? "url" : undefined}
        maxLength={maxLength}
        autoComplete={autoComplete}
        onChange={(e) => p.update({ [name]: numeric ? digitsOnly(e.target.value) : e.target.value })}
        onBlur={() => p.touch(name)}
      />
    </Field>
  );
}

// ---------------------------------------------------------------------------

export function BasicsStep(p: StepProps) {
  const { t, draft } = p;
  const allowed = allowedTypesFor(draft.purpose, p.catalog.propertyTypes);
  const typeSlug = effectiveTypeSlug(draft, p.catalog.propertyTypes);

  return (
    <div className="grid gap-6">
      <ChoiceGroup
        name="purpose"
        legend={t("purposeLabel")}
        value={draft.purpose}
        options={[
          { value: "sell", label: t("purposeSell"), description: t("purposeSellHint") },
          { value: "rent", label: t("purposeRent"), description: t("purposeRentHint") },
        ]}
        onChange={(v) => p.update({ purpose: v })}
        error={p.errorFor("purpose")}
      />

      {p.catalogLoading ? (
        <p className="text-sm text-muted-foreground">{t("catalogLoading")}</p>
      ) : (
        <ChoiceGroup
          name="propertyTypeSlug"
          legend={t("typeLabel")}
          value={typeSlug}
          columns={allowed.length >= 4 ? 4 : 2}
          options={allowed.map((pt) => ({ value: pt.slug, label: typeLabel(t, pt.slug, pt.name) }))}
          onChange={(v) => p.update({ propertyTypeSlug: v })}
          hint={draft.purpose === "rent" ? t("typeRentNote") : null}
          error={p.errorFor("propertyTypeSlug")}
        />
      )}

      <TextField
        name="title"
        label={t("titleLabel")}
        p={p}
        hint={t("titleHint")}
        placeholder={t("titlePlaceholder")}
        requirement={t("required")}
        maxLength={TITLE_MAX + 20}
      />

      <Field
        name="description"
        label={t("descriptionLabel")}
        hint={t("descriptionHint")}
        requirement={t("optional")}
      >
        <Textarea
          {...controlA11y("description", { hint: true })}
          rows={5}
          placeholder={t("descriptionPlaceholder")}
          value={draft.description}
          onChange={(e) => p.update({ description: e.target.value })}
        />
      </Field>
    </div>
  );
}

// ---------------------------------------------------------------------------

export function LocationStep(p: StepProps) {
  const { t, draft } = p;
  const locError = p.errorFor("localitySlug");
  const hasLocality = p.catalog.localities.some((l) => l.slug === draft.localitySlug);

  return (
    <div className="grid gap-6">
      <Field name="localitySlug" label={t("localityLabel")} error={locError} requirement={t("required")}>
        <Select
          value={hasLocality ? draft.localitySlug : ""}
          onValueChange={(v) => p.update({ localitySlug: v })}
          onOpenChange={(open) => {
            if (!open) p.touch("localitySlug");
          }}
          disabled={p.catalogLoading}
        >
          <SelectTrigger {...controlA11y("localitySlug", { error: locError })} className="h-11 w-full">
            <SelectValue placeholder={p.catalogLoading ? t("catalogLoading") : t("localityPlaceholder")} />
          </SelectTrigger>
          <SelectContent>
            {p.catalog.localities.map((l) => (
              <SelectItem key={l.id} value={l.slug}>
                {l.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </Field>

      <TextField
        name="addressLine"
        label={t("addressLabel")}
        p={p}
        placeholder={t("addressPlaceholder")}
        requirement={t("optional")}
        autoComplete="street-address"
      />

      <div className="grid gap-6 sm:grid-cols-2">
        <TextField name="city" label={t("cityLabel")} p={p} requirement={t("required")} autoComplete="address-level2" />
        <TextField
          name="pincode"
          label={t("pincodeLabel")}
          p={p}
          placeholder={t("pincodePlaceholder")}
          requirement={t("optional")}
          numeric
          maxLength={6}
          autoComplete="postal-code"
        />
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------

function OptionalSelect<V extends string>({
  name,
  label,
  value,
  values,
  labelFor,
  p,
}: {
  name: "furnishingStatus" | "possessionStatus" | "facing";
  label: string;
  value: string;
  values: readonly V[];
  labelFor: (v: V) => string;
  p: StepProps;
}) {
  return (
    <Field name={name} label={label} requirement={p.t("optional")}>
      <Select value={value || NONE} onValueChange={(v) => p.update({ [name]: v === NONE ? "" : v })}>
        <SelectTrigger {...controlA11y(name, {})} className="h-11 w-full">
          <SelectValue placeholder={p.t("notSpecified")} />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={NONE}>{p.t("notSpecified")}</SelectItem>
          {values.map((v) => (
            <SelectItem key={v} value={v}>
              {labelFor(v)}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </Field>
  );
}

export function DetailsStep(p: StepProps) {
  const { t, draft } = p;
  const typeSlug = effectiveTypeSlug(draft, p.catalog.propertyTypes);
  const f = detailFieldsFor(typeSlug, draft.purpose);
  const req = (r: boolean) => (r ? t("required") : t("optional"));
  const dateError = p.errorFor("availableFrom");

  return (
    <div className="grid gap-6">
      {f.rooms ? (
        <div className="grid grid-cols-2 gap-4 sm:gap-6">
          <TextField name="bedrooms" label={t("bedroomsLabel")} p={p} requirement={req(f.roomsRequired)} numeric maxLength={2} />
          <TextField name="bathrooms" label={t("bathroomsLabel")} p={p} requirement={req(f.roomsRequired)} numeric maxLength={2} />
        </div>
      ) : null}

      <div className="grid grid-cols-2 gap-4 sm:gap-6">
        <TextField
          name="areaSqft"
          label={t(areaLabelKey(typeSlug))}
          p={p}
          requirement={req(f.areaRequired)}
          numeric
          maxLength={9}
        />
        {f.parking ? (
          <TextField
            name="parkingCount"
            label={t("parkingLabel")}
            p={p}
            requirement={req(f.parkingRequired)}
            numeric
            maxLength={3}
          />
        ) : null}
      </div>

      {f.furnishing || f.possession ? (
        <div className="grid gap-6 sm:grid-cols-2">
          {f.furnishing ? (
            <OptionalSelect
              name="furnishingStatus"
              label={t("furnishingLabel")}
              value={draft.furnishingStatus}
              values={FURNISHING_VALUES}
              labelFor={(v) => t(FURNISHING_LABEL_KEYS[v])}
              p={p}
            />
          ) : null}
          {f.possession ? (
            <OptionalSelect
              name="possessionStatus"
              label={t("possessionLabel")}
              value={draft.possessionStatus}
              values={POSSESSION_VALUES}
              labelFor={(v) => t(POSSESSION_LABEL_KEYS[v])}
              p={p}
            />
          ) : null}
        </div>
      ) : null}

      {f.availableFrom ? (
        <Field
          name="availableFrom"
          label={t("availableFromLabel")}
          hint={t("availableFromHint")}
          error={dateError}
          requirement={t("optional")}
          className="sm:max-w-xs"
        >
          <Input
            {...controlA11y("availableFrom", { hint: true, error: dateError })}
            type="date"
            className="h-11"
            min={p.today}
            value={draft.availableFrom}
            onChange={(e) => p.update({ availableFrom: e.target.value })}
            onBlur={() => p.touch("availableFrom")}
          />
        </Field>
      ) : null}

      {f.land ? (
        <div className="grid gap-6 sm:grid-cols-2">
          <TextField
            name="landRoadAccess"
            label={t("roadAccessLabel")}
            p={p}
            placeholder={t("roadAccessPlaceholder")}
            requirement={t("required")}
          />
          <TextField name="landSurveyNo" label={t("surveyNoLabel")} p={p} requirement={t("required")} />
        </div>
      ) : null}

      {f.agri ? (
        <div className="grid gap-6 sm:grid-cols-2">
          <TextField
            name="agriWaterSource"
            label={t("waterSourceLabel")}
            p={p}
            placeholder={t("waterSourcePlaceholder")}
            requirement={t("required")}
          />
          <TextField
            name="agriSoilType"
            label={t("soilTypeLabel")}
            p={p}
            placeholder={t("soilTypePlaceholder")}
            requirement={t("required")}
          />
        </div>
      ) : null}

      {f.extras ? (
        <fieldset className="grid gap-6 border-t border-border pt-6">
          <legend className="float-left mb-1 w-full text-sm font-medium">{t("moreDetailsLabel")}</legend>
          <div className="grid gap-6 sm:grid-cols-2">
            <OptionalSelect
              name="facing"
              label={t("facingLabel")}
              value={draft.facing}
              values={FACING_VALUES}
              labelFor={(v) => t(FACING_LABEL_KEYS[v])}
              p={p}
            />
            <TextField
              name="ageYears"
              label={t("ageLabel")}
              p={p}
              hint={t("ageHint")}
              requirement={t("optional")}
              numeric
              maxLength={2}
            />
          </div>
          <div className="grid gap-6 sm:grid-cols-3">
            <TextField
              name="maintenancePerMonth"
              label={t("maintenanceLabel")}
              p={p}
              placeholder={t("maintenancePlaceholder")}
              requirement={t("optional")}
              numeric
              maxLength={7}
            />
            <TextField
              name="floorNumber"
              label={t("floorNumberLabel")}
              p={p}
              hint={t("floorNumberHint")}
              requirement={t("optional")}
              numeric
              maxLength={3}
            />
            <TextField
              name="totalFloors"
              label={t("totalFloorsLabel")}
              p={p}
              requirement={t("optional")}
              numeric
              maxLength={3}
            />
          </div>
          <TextField
            name="tourUrl"
            label={t("tourLabel")}
            p={p}
            hint={t("tourHint")}
            placeholder={t("tourPlaceholder")}
            requirement={t("optional")}
            type="url"
            maxLength={500}
          />
        </fieldset>
      ) : null}
    </div>
  );
}

// ---------------------------------------------------------------------------

export function PricePreview({ draft, t }: { draft: WizardDraft; t: Translate }) {
  const price = Number(draft.price);
  const area = Number(draft.areaSqft);
  const isRent = draft.purpose === "rent";
  if (!draft.price || !Number.isFinite(price) || price <= 0) return null;
  const words = amountInWords(t, price);
  const rate = area > 0 ? price / area : null;

  return (
    <div className="rounded-sm border border-gold/40 bg-ivory/60 p-4 dark:bg-card">
      <div className="text-[10px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">
        {isRent ? t("previewRent") : t("previewSell")}
      </div>
      <div className="mt-2 text-2xl font-normal tracking-tight text-foreground">
        {formatINR(price)}
        {isRent ? <span className="ml-1 text-sm text-muted-foreground">{t("perMonth")}</span> : null}
      </div>
      {words ? <div className="mt-0.5 text-sm text-muted-foreground">{words}</div> : null}
      <div className="mt-3 border-t border-border pt-3 text-sm text-muted-foreground">
        {rate != null
          ? t("perSqft", { amount: formatINR(Math.round(rate)) }) + (isRent ? ` ${t("perMonth")}` : "")
          : t("addAreaForRate")}
      </div>
    </div>
  );
}

export function PriceStep(p: StepProps) {
  const { t, draft } = p;
  const isRent = draft.purpose === "rent";
  return (
    <div className="grid gap-6">
      <div className="grid gap-6 sm:grid-cols-2">
        <TextField
          name="price"
          label={isRent ? t("rentLabel") : t("priceLabel")}
          p={p}
          placeholder={isRent ? t("rentPlaceholder") : t("pricePlaceholder")}
          requirement={t("required")}
          numeric
          maxLength={12}
        />
        {isRent ? (
          <TextField
            name="securityDeposit"
            label={t("depositLabel")}
            p={p}
            placeholder={t("depositPlaceholder")}
            requirement={t("optional")}
            numeric
            maxLength={12}
          />
        ) : null}
      </div>
      <div aria-live="polite">
        <PricePreview draft={draft} t={t} />
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------

export function MediaStep(p: StepProps) {
  const { t, draft } = p;
  const videoError = p.errorFor("videoUrl");
  return (
    <div className="grid gap-8">
      <section className="grid gap-2" aria-labelledby="pp-photos-heading">
        <h3 id="pp-photos-heading" className="text-sm font-medium">
          {t("photosLabel")} <span className="text-xs font-normal text-muted-foreground">· {t("optional")}</span>
        </h3>
        <p id="pp-photos-hint" className="text-xs text-muted-foreground">
          {t("photosHint")}
        </p>
        <div className="rounded-sm border border-gold/40 bg-ivory/60 px-3 py-2.5 text-xs dark:bg-card">
          <p className="font-semibold uppercase tracking-[0.14em] text-[10px] text-muted-foreground">{t("photoGuideTitle")}</p>
          <p id="pp-photos-guide" className="mt-1 text-foreground/80">
            {t("photoGuide")}
          </p>
        </div>
        <ImageUploadField
          name="photos"
          token={p.token}
          urls={draft.imageUrls}
          onChange={(imageUrls) => p.update({ imageUrls })}
          max={MAX_PHOTOS}
          describedBy="pp-photos-hint pp-photos-guide"
          labels={{
            add: t("addPhotos"),
            uploading: t("uploading"),
            empty: t("noPhotos"),
            alt: (n) => t("photoAlt", { n }),
            remove: (n) => t("removeItem", { item: t("photoAlt", { n }) }),
            firstBadge: t("cover"),
            uploadFailed: t("uploadFailed"),
          }}
        />
        <p role="status" className="text-xs text-amber-700 dark:text-amber-400">
          {draft.imageUrls.length < RECOMMENDED_MIN_PHOTOS ? t("photosFewWarning", { n: draft.imageUrls.length }) : null}
        </p>
      </section>

      <Field
        name="videoUrl"
        label={t("videoLabel")}
        hint={t("videoHint")}
        error={videoError}
        requirement={t("optional")}
      >
        <Input
          {...controlA11y("videoUrl", { hint: true, error: videoError })}
          type="url"
          inputMode="url"
          className="h-11"
          placeholder={t("videoPlaceholder")}
          value={draft.videoUrl}
          onChange={(e) => p.update({ videoUrl: e.target.value })}
          onBlur={() => p.touch("videoUrl")}
        />
      </Field>

      <section className="grid gap-2" aria-labelledby="pp-floorplans-heading">
        <h3 id="pp-floorplans-heading" className="text-sm font-medium">
          {t("floorPlansLabel")} <span className="text-xs font-normal text-muted-foreground">· {t("optional")}</span>
        </h3>
        <p id="pp-floorplans-hint" className="text-xs text-muted-foreground">
          {t("floorPlansHint", { max: MAX_FLOOR_PLANS })}
        </p>
        <ImageUploadField
          name="floorPlans"
          token={p.token}
          urls={draft.floorPlanUrls}
          onChange={(floorPlanUrls) => p.update({ floorPlanUrls })}
          max={MAX_FLOOR_PLANS}
          describedBy="pp-floorplans-hint"
          labels={{
            add: t("addFloorPlans"),
            uploading: t("uploading"),
            empty: t("noFloorPlans"),
            alt: (n) => t("floorPlanAlt", { n }),
            remove: (n) => t("removeItem", { item: t("floorPlanAlt", { n }) }),
            limit: t("floorPlansLimit", { max: MAX_FLOOR_PLANS }),
            uploadFailed: t("uploadFailed"),
          }}
        />
      </section>
    </div>
  );
}
