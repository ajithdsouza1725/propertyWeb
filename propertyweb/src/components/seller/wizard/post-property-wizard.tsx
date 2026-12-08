"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { apiFetch, getApiErrorMessage } from "@/lib/api";
import { track } from "@/lib/track";
import { useAuth } from "@/lib/use-access-token";
import { usePublicCatalog } from "@/lib/use-public-catalog";
import {
  POST_PROPERTY_LANGS,
  POST_PROPERTY_LANG_NAMES,
  makeTranslate,
  setPostPropertyLang,
  usePostPropertyLang,
  type PostPropertyLang,
  type Translate,
} from "@/lib/i18n/post-property";
import { cn } from "@/lib/utils";
import { fieldId } from "./fields";
import {
  EMPTY_DRAFT,
  LAST_STEP,
  STEPS,
  TITLE_MAX,
  buildCreatePayload,
  draftHasContent,
  firstInvalidStep,
  sanitizeDraft,
  todayYmd,
  validateStep,
  type Catalog,
  type FieldName,
  type StepIndex,
  type WizardDraft,
} from "./model";
import { ReviewStep } from "./review-step";
import { BasicsStep, DetailsStep, LocationStep, MediaStep, PriceStep, type StepProps } from "./steps";

const DRAFT_PREFIX = "rr.postProperty.draft.v1.";

type StoredDraft = { draft: WizardDraft; step: StepIndex };

function readStoredDraft(key: string): StoredDraft | null {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { draft?: unknown; step?: unknown };
    const draft = sanitizeDraft(parsed.draft);
    if (!draft || !draftHasContent(draft)) return null;
    const s = Number(parsed.step);
    const step = (Number.isInteger(s) && s >= 0 && s <= LAST_STEP ? s : 0) as StepIndex;
    return { draft, step };
  } catch {
    return null;
  }
}

function removeStoredDraft(key: string) {
  try {
    window.localStorage.removeItem(key);
  } catch {
    // ignore
  }
}

// ---------------------------------------------------------------------------

function LanguageSwitch({ lang, t }: { lang: PostPropertyLang; t: Translate }) {
  return (
    <div role="group" aria-label={t("language")} className="inline-flex rounded-sm border border-border bg-card p-0.5">
      {POST_PROPERTY_LANGS.map((l) => (
        <button
          key={l}
          type="button"
          lang={l}
          aria-pressed={lang === l}
          onClick={() => setPostPropertyLang(l)}
          className={cn(
            "min-h-9 rounded-[3px] px-3 text-sm transition-colors outline-none focus-visible:ring-2 focus-visible:ring-gold/50",
            lang === l ? "bg-ink text-ivory" : "text-muted-foreground hover:text-foreground"
          )}
        >
          {POST_PROPERTY_LANG_NAMES[l]}
        </button>
      ))}
    </div>
  );
}

function Progress({
  step,
  t,
  reachable,
  onGo,
}: {
  step: StepIndex;
  t: Translate;
  reachable: (s: StepIndex) => boolean;
  onGo: (s: StepIndex) => void;
}) {
  const pct = ((step + 1) / STEPS.length) * 100;
  return (
    <nav aria-label={t("stepOf", { n: step + 1, total: STEPS.length })}>
      {/* Phones: compact label + bar */}
      <div className="md:hidden">
        <div className="flex items-baseline justify-between text-xs">
          <span className="font-semibold uppercase tracking-[0.16em] text-muted-foreground">
            {t("stepOf", { n: step + 1, total: STEPS.length })}
          </span>
          <span className="font-medium">{t(STEPS[step].nameKey)}</span>
        </div>
        <div className="mt-2 h-1 overflow-hidden rounded-full bg-border" aria-hidden="true">
          <div className="h-full bg-gold transition-[width] duration-300" style={{ width: `${pct}%` }} />
        </div>
      </div>

      {/* Larger screens: every step by name */}
      <ol className="hidden gap-2 md:grid md:grid-cols-6">
        {STEPS.map((s, i) => {
          const idx = i as StepIndex;
          const done = idx < step;
          const current = idx === step;
          const canGo = !current && reachable(idx);
          return (
            <li key={s.id}>
              <button
                type="button"
                disabled={!canGo}
                aria-current={current ? "step" : undefined}
                onClick={() => onGo(idx)}
                className={cn(
                  "group flex w-full flex-col gap-2 border-t-2 pt-3 text-left outline-none transition-colors focus-visible:ring-2 focus-visible:ring-gold/40",
                  current ? "border-gold" : done ? "border-ink" : "border-border",
                  canGo ? "cursor-pointer" : "cursor-default"
                )}
              >
                <span className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">
                  {done ? <Check className="size-3 text-gold" aria-hidden="true" /> : null}
                  {i + 1}
                </span>
                <span className={cn("text-sm leading-tight", current ? "font-medium text-foreground" : "text-muted-foreground", canGo && "group-hover:text-foreground")}>
                  {t(s.nameKey)}
                </span>
              </button>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

// ---------------------------------------------------------------------------

export function PostPropertyWizard() {
  const { user, loading: authLoading } = useAuth();
  // Same token semantics as useAccessToken(): the cookie proxy does the auth.
  const token = user ? "cookie" : null;
  const { localities, propertyTypes, loading: catalogLoading } = usePublicCatalog();
  const catalog = useMemo<Catalog>(() => ({ localities, propertyTypes }), [localities, propertyTypes]);
  const lang = usePostPropertyLang();
  const t = useMemo(() => makeTranslate(lang), [lang]);

  if (authLoading) {
    return <div className="rounded-sm border bg-muted/30 p-4 text-sm text-muted-foreground">{t("loading")}</div>;
  }

  const userKey = user ? String(user.id ?? user.email ?? "me") : "guest";
  // key: a different user gets a fresh wizard with their own draft.
  return (
    <WizardBody
      key={userKey}
      draftKey={DRAFT_PREFIX + userKey}
      token={token}
      catalog={catalog}
      catalogLoading={catalogLoading}
      lang={lang}
      t={t}
    />
  );
}

function WizardBody({
  draftKey,
  token,
  catalog,
  catalogLoading,
  lang,
  t,
}: {
  draftKey: string;
  token: string | null;
  catalog: Catalog;
  catalogLoading: boolean;
  lang: PostPropertyLang;
  t: Translate;
}) {
  const router = useRouter();

  // Mounted only on the client after auth resolves, so reading storage here is safe.
  const [stored] = useState(() => readStoredDraft(draftKey));
  const [phase, setPhase] = useState<"prompt" | "editing" | "done">(stored ? "prompt" : "editing");
  const [draft, setDraft] = useState<WizardDraft>(EMPTY_DRAFT);
  const [step, setStep] = useState<StepIndex>(0);
  const [touched, setTouched] = useState<ReadonlySet<FieldName>>(() => new Set());
  const [attempted, setAttempted] = useState<ReadonlySet<StepIndex>>(() => new Set());
  const [fromReview, setFromReview] = useState(false);
  const [today] = useState(todayYmd);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [createdId, setCreatedId] = useState<number | null>(null);
  const [alert, setAlert] = useState<{ nonce: number; count: number } | null>(null);

  const headingRef = useRef<HTMLHeadingElement>(null);
  const focusHeadingNext = useRef(false);

  // Autosave (writes only; no state updates here).
  useEffect(() => {
    if (phase !== "editing") return;
    try {
      if (draftHasContent(draft)) {
        window.localStorage.setItem(draftKey, JSON.stringify({ draft, step, savedAt: Date.now() }));
      } else {
        window.localStorage.removeItem(draftKey);
      }
    } catch {
      // storage full or blocked: the wizard still works, just without a draft
    }
  }, [draft, step, phase, draftKey]);

  // Move focus to the step heading after a step change.
  useEffect(() => {
    if (!focusHeadingNext.current) return;
    focusHeadingNext.current = false;
    headingRef.current?.focus();
  }, [step, phase]);

  const stepErrors = useMemo(
    () => (step === LAST_STEP ? {} : validateStep(step, draft, catalog, today)),
    [step, draft, catalog, today]
  );
  const errorCount = Object.keys(stepErrors).length;
  const stepValid = errorCount === 0 && !(catalogLoading && step <= 1);
  const firstBad = useMemo(() => firstInvalidStep(draft, catalog, today), [draft, catalog, today]);

  const update = (patch: Partial<WizardDraft>) => {
    setDraft((d) => ({ ...d, ...patch }));
    setSubmitError(null);
  };
  const touch = (name: FieldName) => {
    if (!touched.has(name)) setTouched((s) => new Set(s).add(name));
  };
  const errorFor = (name: FieldName) => {
    const key = stepErrors[name];
    if (!key) return null;
    if (!touched.has(name) && !attempted.has(step)) return null;
    return t(key, { max: TITLE_MAX });
  };

  const goTo = (s: StepIndex) => {
    focusHeadingNext.current = true;
    setAlert(null);
    setStep(s);
  };

  const reachable = (s: StepIndex) => s <= step || firstBad == null || s <= firstBad;

  const flagStep = (s: StepIndex, count: number) => {
    setAttempted((a) => new Set(a).add(s));
    setAlert({ nonce: Date.now(), count });
  };

  const onNext = () => {
    if (!stepValid) {
      flagStep(step, errorCount);
      const first = Object.keys(stepErrors)[0];
      if (first) document.getElementById(fieldId(first))?.focus();
      return;
    }
    goTo((step + 1) as StepIndex);
  };

  const onBackToReview = () => {
    if (!stepValid) return onNext();
    if (firstBad != null) {
      setAttempted((a) => new Set(a).add(firstBad));
      goTo(firstBad);
      return;
    }
    goTo(LAST_STEP);
  };

  const onSubmit = async () => {
    if (submitting) return;
    if (firstBad != null) {
      setAttempted((a) => new Set(a).add(firstBad));
      goTo(firstBad);
      return;
    }
    if (!token) {
      setSubmitError(t("errNotLoggedIn"));
      return;
    }
    setSubmitting(true);
    setSubmitError(null);
    try {
      let id = createdId;
      if (id == null) {
        const created = await apiFetch<{ id: number }>("/api/seller/properties", {
          token,
          body: buildCreatePayload(draft, catalog),
        });
        id = created?.id ?? null;
        // The listing exists now: don't create it twice if the image attach below fails.
        setCreatedId(id);
        removeStoredDraft(draftKey);
      }
      if (draft.imageUrls.length && id != null) {
        await apiFetch(`/api/seller/properties/${id}/images`, {
          token,
          body: { urls: draft.imageUrls },
        });
      }
      track("listing_posted", { item_id: String(id ?? "") });
      setPhase("done");
      removeStoredDraft(draftKey);
      router.push("/seller/properties");
    } catch (e: unknown) {
      setSubmitError(getApiErrorMessage(e, t("submitFailed")));
    } finally {
      setSubmitting(false);
    }
  };

  const stepProps: StepProps = {
    draft,
    update,
    t,
    errorFor,
    touch,
    catalog,
    catalogLoading,
    token,
    today,
  };

  const header = (
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div className="min-w-0">
        <h1 className="text-2xl font-semibold tracking-tight">{t("pageTitle")}</h1>
        <p className="mt-1 max-w-2xl text-sm text-muted-foreground">{t("pageLead")}</p>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <LanguageSwitch lang={lang} t={t} />
        <Button variant="secondary" asChild>
          <Link href="/seller/properties">{t("myProperties")}</Link>
        </Button>
      </div>
    </div>
  );

  if (phase === "prompt" && stored) {
    return (
      <div lang={lang} className="space-y-6">
        {header}
        <Card className="mx-auto max-w-xl border-muted/60">
          <CardContent className="grid gap-4 p-6">
            <h2 className="text-lg font-medium tracking-tight">{t("draftFoundTitle")}</h2>
            <p className="text-sm text-muted-foreground">{t("draftFoundBody")}</p>
            {stored.draft.title.trim() ? <p className="text-sm font-medium">“{stored.draft.title.trim()}”</p> : null}
            <div className="flex flex-col gap-2 sm:flex-row">
              <Button
                size="lg"
                autoFocus
                onClick={() => {
                  setDraft(stored.draft);
                  focusHeadingNext.current = true;
                  setStep(stored.step);
                  setPhase("editing");
                }}
              >
                {t("continueDraft")}
              </Button>
              <Button
                size="lg"
                variant="outline"
                onClick={() => {
                  removeStoredDraft(draftKey);
                  focusHeadingNext.current = true;
                  setPhase("editing");
                }}
              >
                {t("startOver")}
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  const current = STEPS[step];
  const isReview = step === LAST_STEP;
  const showVideoLink = !!submitError && /video/i.test(submitError);

  return (
    <div lang={lang} className="space-y-6">
      {header}

      {!token ? (
        <div className="rounded-sm border bg-muted/20 p-4 text-sm text-muted-foreground">
          {t("loginRequired")}{" "}
          <Link className="font-medium text-foreground underline-offset-4 hover:underline" href="/seller/login">
            {t("logIn")}
          </Link>
        </div>
      ) : null}

      <Progress step={step} t={t} reachable={reachable} onGo={goTo} />

      <form
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          if (isReview) void onSubmit();
          else onNext();
        }}
        className="mx-auto w-full max-w-3xl"
      >
        {/* overflow-visible so the phone action bar can stick to the viewport */}
        <Card className="overflow-visible border-muted/60 pb-0">
          <CardContent className="grid gap-6 p-5 sm:p-8">
            <div>
              <h2 ref={headingRef} tabIndex={-1} className="outline-none">
                <span className="block text-[10px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">
                  {t("stepOf", { n: step + 1, total: STEPS.length })}
                </span>
                <span className="mt-1 block text-xl font-normal tracking-tight">{t(current.nameKey)}</span>
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">{t(current.leadKey)}</p>
            </div>

            {/* Error summary for the step, announced when Next is pressed with problems. */}
            <div aria-live="assertive" aria-atomic="true">
              {alert && errorCount > 0 && !isReview ? (
                <p key={alert.nonce} className="rounded-sm border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm">
                  {t("fixToContinue")} {t("fieldsToFix", { n: errorCount })}
                </p>
              ) : null}
            </div>

            {step === 0 ? <BasicsStep {...stepProps} /> : null}
            {step === 1 ? <LocationStep {...stepProps} /> : null}
            {step === 2 ? <DetailsStep {...stepProps} /> : null}
            {step === 3 ? <PriceStep {...stepProps} /> : null}
            {step === 4 ? <MediaStep {...stepProps} /> : null}
            {isReview ? (
              <ReviewStep
                draft={draft}
                t={t}
                catalog={catalog}
                onEdit={(s) => {
                  setFromReview(true);
                  goTo(s);
                }}
              />
            ) : null}

            {isReview ? (
              <div aria-live="assertive" aria-atomic="true" className="grid gap-3">
                {submitError ? (
                  <div role="alert" className="rounded-sm border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm">
                    <p>{submitError}</p>
                    {showVideoLink ? (
                      <Button type="button" variant="link" size="sm" className="mt-1 h-auto px-0" onClick={() => goTo(4)}>
                        {t("goToMedia")}
                      </Button>
                    ) : null}
                  </div>
                ) : null}
                <p className="text-xs text-muted-foreground">{t("submitNote")}</p>
              </div>
            ) : null}

            {/* Back / Next: sticky at the bottom of the screen on phones. */}
            <div className="sticky bottom-0 z-20 -mx-5 -mb-5 border-t border-border bg-background/95 px-5 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur sm:-mx-8 sm:-mb-8 sm:px-8 md:static md:mx-0 md:mb-0 md:border-t md:bg-transparent md:px-0 md:pt-6 md:pb-0 md:backdrop-blur-none">
              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="lg"
                  className={cn("flex-1 md:flex-none", step === 0 && "invisible")}
                  disabled={step === 0 || submitting}
                  onClick={() => goTo((step - 1) as StepIndex)}
                >
                  {t("back")}
                </Button>
                <div className="hidden flex-1 md:block" />
                {fromReview && !isReview ? (
                  <Button type="button" variant="ghost" size="lg" className="hidden md:inline-flex" onClick={onBackToReview}>
                    {t("stepReview")}
                  </Button>
                ) : null}
                {isReview ? (
                  <Button type="submit" size="lg" className="flex-[2] md:flex-none" disabled={submitting || catalogLoading}>
                    {submitting ? t("submitting") : t("submit")}
                  </Button>
                ) : (
                  <Button
                    type="submit"
                    size="lg"
                    className="flex-[2] aria-disabled:cursor-not-allowed aria-disabled:opacity-50 md:flex-none"
                    aria-disabled={!stepValid || undefined}
                    aria-describedby={!stepValid ? "pp-next-hint" : undefined}
                  >
                    {t("next")}
                  </Button>
                )}
              </div>
              {!isReview && !stepValid ? (
                <p id="pp-next-hint" className="sr-only">
                  {t("fixToContinue")}
                </p>
              ) : null}
              {draftHasContent(draft) ? (
                <p className="mt-2 text-center text-[11px] text-muted-foreground md:text-right">{t("draftSaved")}</p>
              ) : null}
            </div>
          </CardContent>
        </Card>
      </form>
    </div>
  );
}
