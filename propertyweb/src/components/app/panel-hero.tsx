import Link from "next/link";

export type PanelKpi = {
  label: string;
  value: React.ReactNode;
  note?: React.ReactNode;
  href?: string;
};

/**
 * Dark editorial banner for the admin and seller dashboards: greeting, a light
 * headline with a gold accent, optional actions, and a strip of key figures.
 */
export function PanelHero({
  eyebrow,
  title,
  accent,
  lead,
  actions,
  kpis,
  loading,
}: {
  eyebrow: string;
  title: string;
  accent?: string;
  lead?: React.ReactNode;
  actions?: React.ReactNode;
  kpis?: PanelKpi[];
  loading?: boolean;
}) {
  return (
    <section className="grain relative overflow-hidden bg-ink text-ivory">
      <div aria-hidden className="absolute inset-3 border border-gold/20" />
      <div className="relative px-7 pb-8 pt-9 md:px-10 md:pt-11">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <div>
            <div className="flex items-center gap-4">
              <span className="h-px w-10 bg-gold" />
              <span suppressHydrationWarning className="text-[10px] font-semibold uppercase tracking-[0.36em] text-gold">{eyebrow}</span>
            </div>
            <h1 className="mt-5 font-light leading-[1.05] tracking-[-0.025em] text-ivory" style={{ fontSize: "clamp(2rem, 3.4vw, 3rem)" }}>
              {title} {accent && <em className="text-gradient not-italic">{accent}</em>}
            </h1>
            {lead && <p className="mt-3 max-w-xl text-sm leading-7 text-ivory/55">{lead}</p>}
          </div>
          {actions && <div className="flex flex-wrap gap-3">{actions}</div>}
        </div>

        {kpis && kpis.length > 0 && (
          <dl className="mt-9 grid grid-cols-2 border-t border-ivory/15 md:grid-cols-4">
            {kpis.map((k, i) => {
              const body = (
                <>
                  <dt className="text-[10px] font-semibold uppercase tracking-[0.28em] text-ivory/45">{k.label}</dt>
                  <dd className="mt-3 text-[2.4rem] font-extralight leading-none tabular-nums text-ivory">
                    {loading ? <span className="inline-block h-9 w-14 animate-pulse bg-ivory/10" /> : k.value}
                  </dd>
                  {k.note && <dd className="mt-2 text-[10.5px] uppercase tracking-[0.2em] text-gold/80">{k.note}</dd>}
                </>
              );
              const cls = `block pt-6 pr-4 ${i % 2 ? "pl-6 border-l border-ivory/10" : ""} ${i > 0 ? "md:border-l md:border-ivory/10 md:pl-6" : ""}`;
              return k.href ? (
                <Link key={k.label} href={k.href} className={`${cls} group transition-colors hover:text-gold`}>
                  {body}
                  <span className="mt-3 block h-px w-6 bg-gold transition-all duration-500 group-hover:w-12" />
                </Link>
              ) : (
                <div key={k.label} className={cls}>{body}</div>
              );
            })}
          </dl>
        )}
      </div>
    </section>
  );
}

/** Section label used inside the panels: gold rule + tracked small caps. */
export function PanelLabel({ children, action }: { children: React.ReactNode; action?: React.ReactNode }) {
  return (
    <div className="mb-4 flex items-center justify-between gap-4 border-b border-border pb-3">
      <p role="heading" aria-level={2} className="flex items-center gap-3 text-[10.5px] font-semibold uppercase tracking-[0.3em] text-muted-foreground">
        <span className="h-px w-6 bg-gold" />
        {children}
      </p>
      {action}
    </div>
  );
}

export function greeting(name?: string | null) {
  const h = Number(new Intl.DateTimeFormat("en-IN", { hour: "numeric", hour12: false, timeZone: "Asia/Kolkata" }).format(new Date()));
  const part = h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening";
  const first = name?.trim().split(/\s+/)[0];
  return first ? `${part}, ${first}` : part;
}
