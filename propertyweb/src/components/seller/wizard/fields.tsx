"use client";

import { cn } from "@/lib/utils";

export const fieldId = (name: string) => `pp-${name}`;
const hintId = (name: string) => `pp-${name}-hint`;
const errorId = (name: string) => `pp-${name}-error`;

/** aria props for the control inside a <Field>, linking hint and error text. */
export function controlA11y(name: string, opts: { hint?: boolean; error?: string | null }) {
  const describedBy = [opts.hint ? hintId(name) : null, opts.error ? errorId(name) : null].filter(Boolean).join(" ");
  return {
    id: fieldId(name),
    "aria-invalid": opts.error ? true : undefined,
    "aria-describedby": describedBy || undefined,
  } as const;
}

export function Field({
  name,
  label,
  hint,
  error,
  requirement,
  className,
  children,
}: {
  name: string;
  label: string;
  hint?: string | null;
  error?: string | null;
  /** Small tag after the label, e.g. "Required" / "Optional". */
  requirement?: string | null;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div className={cn("grid content-start gap-2", className)}>
      <label htmlFor={fieldId(name)} className="flex items-baseline justify-between gap-3 text-xs font-medium text-muted-foreground">
        <span>{label}</span>
        {requirement ? <span className="text-[10px] font-normal uppercase tracking-[0.14em] text-muted-foreground/80">{requirement}</span> : null}
      </label>
      {children}
      {hint ? (
        <p id={hintId(name)} className="text-xs text-muted-foreground">
          {hint}
        </p>
      ) : null}
      {error ? (
        <p id={errorId(name)} className="text-xs font-medium text-destructive">
          {error}
        </p>
      ) : null}
    </div>
  );
}

/**
 * Radio group rendered as tappable cards. Native radios keep keyboard behaviour
 * (Tab into the group, arrow keys to move) and screen-reader semantics.
 */
export function ChoiceGroup<V extends string>({
  name,
  legend,
  value,
  options,
  onChange,
  error,
  hint,
  columns = 2,
}: {
  name: string;
  legend: string;
  value: V | "";
  options: { value: V; label: string; description?: string }[];
  onChange: (v: V) => void;
  error?: string | null;
  hint?: string | null;
  columns?: 2 | 3 | 4;
}) {
  const describedBy = [hint ? hintId(name) : null, error ? errorId(name) : null].filter(Boolean).join(" ");
  return (
    <fieldset className="grid gap-2" aria-describedby={describedBy || undefined} aria-invalid={error ? true : undefined}>
      <legend className="mb-2 text-xs font-medium text-muted-foreground">{legend}</legend>
      <div
        id={fieldId(name)}
        tabIndex={-1}
        className={cn(
          "grid gap-2 outline-none",
          columns === 2 && "grid-cols-2",
          columns === 3 && "grid-cols-1 sm:grid-cols-3",
          columns === 4 && "grid-cols-2 sm:grid-cols-4"
        )}
      >
        {options.map((o) => {
          const checked = value === o.value;
          return (
            <label
              key={o.value}
              className={cn(
                "relative flex min-h-11 cursor-pointer flex-col justify-center rounded-sm border bg-card px-3 py-2.5 text-sm transition-colors",
                "has-focus-visible:border-gold has-focus-visible:ring-2 has-focus-visible:ring-gold/30",
                checked ? "border-ink bg-ink text-ivory" : "border-border hover:border-gold",
                error && !checked && "border-destructive/60"
              )}
            >
              <input
                type="radio"
                name={name}
                value={o.value}
                checked={checked}
                onChange={() => onChange(o.value)}
                className="sr-only"
              />
              <span className="font-medium">{o.label}</span>
              {o.description ? (
                <span className={cn("mt-0.5 text-xs", checked ? "text-ivory/70" : "text-muted-foreground")}>{o.description}</span>
              ) : null}
            </label>
          );
        })}
      </div>
      {hint ? (
        <p id={hintId(name)} className="text-xs text-muted-foreground">
          {hint}
        </p>
      ) : null}
      {error ? (
        <p id={errorId(name)} className="text-xs font-medium text-destructive">
          {error}
        </p>
      ) : null}
    </fieldset>
  );
}
