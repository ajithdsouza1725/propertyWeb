import Link from "next/link";

/**
 * Split layout for sign-in style pages: an ink editorial panel on the left
 * (desktop only) and the form on ivory to the right.
 */
export function AuthShell({
  eyebrow,
  title,
  accent,
  lead,
  panelTitle,
  panelAccent,
  panelNote,
  children,
  footer,
}: {
  eyebrow: string;
  title: string;
  accent?: string;
  lead?: React.ReactNode;
  panelTitle: string;
  panelAccent: string;
  panelNote: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
}) {
  return (
    <div className="grid min-h-[calc(100dvh-4rem)] bg-background lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
      <aside className="grain relative hidden overflow-hidden bg-ink text-ivory lg:flex lg:flex-col lg:justify-between lg:p-14">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/rohan/rohan-city-night.jpg" alt="" aria-hidden className="kenburns absolute inset-0 h-full w-full object-cover opacity-35" />
        <div aria-hidden className="absolute inset-0 bg-gradient-to-t from-ink via-ink/60 to-ink/30" />
        <div aria-hidden className="absolute inset-6 border border-gold/25" />
        <Link href="/" className="relative font-display text-2xl leading-none">
          Rohan<em className="font-light text-gold">Reality</em>
        </Link>
        <div className="relative">
          <span className="block h-px w-14 bg-gold" />
          <p className="display-headline mt-10 text-ivory" style={{ fontSize: "clamp(2.8rem, 4.4vw, 4.6rem)" }}>
            {panelTitle}
            <br />
            <em className="font-light italic text-gradient">{panelAccent}</em>
          </p>
          <p className="mt-10 max-w-sm text-sm leading-7 text-ivory/55">{panelNote}</p>
        </div>
        <p className="relative text-[10px] font-semibold uppercase tracking-[0.32em] text-ivory/40">
          Mangalore · Verified listings
        </p>
      </aside>

      <div className="flex items-center justify-center px-6 py-16 lg:px-16">
        <div className="w-full max-w-md">
          <div className="flex items-center gap-4">
            <span aria-hidden className="h-px w-10 bg-gold" />
            <p className="eyebrow">{eyebrow}</p>
          </div>
          <h1 className="mt-6 text-[2.8rem] font-light leading-[1.05] tracking-[-0.025em]">
            {title}
            {accent && (
              <>
                {" "}
                <em className="font-light text-primary">{accent}</em>
              </>
            )}
          </h1>
          {lead && <div className="mt-4 text-sm leading-7 text-muted-foreground">{lead}</div>}
          <div className="mt-10">{children}</div>
          {footer && <div className="mt-8 border-t border-border pt-6 text-sm text-muted-foreground">{footer}</div>}
        </div>
      </div>
    </div>
  );
}
