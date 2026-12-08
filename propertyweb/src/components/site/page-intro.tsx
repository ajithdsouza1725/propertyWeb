import Link from "next/link";
import { BreadcrumbJsonLd } from "@/components/seo/json-ld";

type Crumb = { label: string; href?: string };

/**
 * Editorial page header shared by inner pages: eyebrow, serif title with an
 * optional italic accent, lead paragraph and a hairline underneath.
 */
export function PageIntro({
  eyebrow,
  title,
  accent,
  lead,
  breadcrumb,
  meta,
  aside,
  className = "",
  dark = true,
  watermark,
}: {
  eyebrow: string;
  title: string;
  accent?: string;
  lead?: React.ReactNode;
  breadcrumb?: Crumb[];
  meta?: React.ReactNode;
  aside?: React.ReactNode;
  className?: string;
  /** Ink background with grain (default); the site header floats transparently over it. Pass false for a plain ivory header. */
  dark?: boolean;
  /** Large outlined word drawn behind the dark variant. */
  watermark?: string;
}) {
  const muted = dark ? "text-ivory/50" : "text-muted-foreground";
  return (
    <header data-dark-top={dark ? "" : undefined} className={dark ? `grain relative -mt-24 overflow-hidden bg-ink pt-24 text-ivory ${className}` : `border-b border-border bg-background ${className}`}>
      {dark && watermark && (
        <span aria-hidden className="text-outline pointer-events-none absolute -bottom-10 right-0 select-none whitespace-nowrap font-light uppercase leading-none opacity-30" style={{ fontSize: "clamp(5rem, 15vw, 14rem)" }}>
          {watermark}
        </span>
      )}
      <div className={dark ? "mx-auto max-w-7xl px-6 pb-20 pt-16 lg:px-10 lg:pb-28 lg:pt-24" : "mx-auto max-w-7xl px-6 pb-12 pt-10 lg:px-10 lg:pb-16 lg:pt-14"}>
        {breadcrumb && breadcrumb.length > 0 && <BreadcrumbJsonLd crumbs={breadcrumb} />}
        {breadcrumb && breadcrumb.length > 0 && (
          <nav aria-label="Breadcrumb" className="mb-10">
            <ol className={`flex flex-wrap items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.26em] ${muted}`}>
              {breadcrumb.map((c, i) => (
                <li key={`${c.label}-${i}`} className="flex items-center gap-2">
                  {i > 0 && <span aria-hidden className="h-px w-4 bg-gold/70" />}
                  {c.href ? (
                    <Link href={c.href} className={`transition-colors ${dark ? "hover:text-gold" : "hover:text-primary"}`}>
                      {c.label}
                    </Link>
                  ) : (
                    <span aria-current="page" className={dark ? "text-ivory" : "text-foreground"}>
                      {c.label}
                    </span>
                  )}
                </li>
              ))}
            </ol>
          </nav>
        )}
        <div className="flex flex-wrap items-end justify-between gap-8">
          <div className="max-w-3xl">
            <div className="flex items-center gap-4">
              <span aria-hidden className="h-px w-10 bg-gold" />
              <p className={dark ? "eyebrow text-gold" : "eyebrow"}>{eyebrow}</p>
            </div>
            <h1 className={`display-headline mt-6 ${dark ? "text-ivory" : "text-foreground"}`} style={{ fontSize: "clamp(2.4rem, 5vw, 4.25rem)" }}>
              {title}
              {accent && (
                <>
                  {" "}
                  <em className={dark ? "text-gradient font-light" : "font-light text-primary"}>{accent}</em>
                </>
              )}
            </h1>
            {lead && <div className={`mt-6 max-w-2xl text-[15px] leading-[1.85] ${dark ? "text-ivory/60" : "text-muted-foreground"}`}>{lead}</div>}
            {meta && (
              <div className={`mt-6 text-[10.5px] font-semibold uppercase tracking-[0.28em] ${muted}`}>{meta}</div>
            )}
          </div>
          {aside && <div className="shrink-0">{aside}</div>}
        </div>
      </div>
    </header>
  );
}

/** Small uppercase label used above form fields and info rows. */
export function FieldLabel({ children }: { children: React.ReactNode }) {
  return <div className="mb-2 text-[10px] font-semibold uppercase tracking-[0.28em] text-muted-foreground">{children}</div>;
}
