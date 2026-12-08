import { apiFetch } from "@/lib/api";
import { formatCompactINR } from "@/lib/format";

type TrendMonth = { month: string; salePerSqft: number | null; saleCount: number; avgRent: number | null; rentCount: number };
type Trends = {
  current: { salePerSqft: number | null; avgRent: number | null; liveForSale: number; liveForRent: number };
  months: TrendMonth[];
};

async function loadTrends(slug: string): Promise<Trends | null> {
  try {
    return await apiFetch<Trends>(`/api/public/localities/${encodeURIComponent(slug)}/trends`);
  } catch {
    return null;
  }
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const monthLabel = (ym: string) => MONTHS[Number(ym.slice(5, 7)) - 1] ?? ym;
const inr = (n: number) => `₹${n.toLocaleString("en-IN")}`;

/**
 * Asking-price trend for a locality: average ₹/sq ft of sale listings per month over the last
 * year, drawn as bars so months without data read as gaps, not zeroes. Server component.
 */
export async function PriceTrend({ slug, name }: { slug: string; name: string }) {
  const data = await loadTrends(slug);
  if (!data) return null;
  const { current, months } = data;
  const points = months.filter((m) => m.salePerSqft != null);
  const max = Math.max(...points.map((m) => m.salePerSqft as number), 1);
  const W = 640;
  const H = 180;
  const gap = 8;
  const bw = (W - gap * (months.length - 1)) / months.length;

  return (
    <section aria-labelledby="trend-h" className="border border-border bg-card p-6 md:p-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[10.5px] font-semibold uppercase tracking-[0.3em] text-gold">Price trend</p>
          <h2 id="trend-h" className="mt-2 text-2xl font-light">
            Asking prices in {name}
          </h2>
        </div>
        <dl className="flex gap-8 text-sm">
          <div>
            <dt className="text-[10px] uppercase tracking-[0.22em] text-muted-foreground">Avg sale</dt>
            <dd className="mt-1 text-xl font-light tabular-nums">
              {current.salePerSqft ? `${inr(current.salePerSqft)}/sq ft` : "—"}
            </dd>
          </div>
          <div>
            <dt className="text-[10px] uppercase tracking-[0.22em] text-muted-foreground">Avg rent</dt>
            <dd className="mt-1 text-xl font-light tabular-nums">
              {current.avgRent ? `${formatCompactINR(current.avgRent)}/mo` : "—"}
            </dd>
          </div>
        </dl>
      </div>

      {points.length < 2 ? (
        <p className="mt-6 text-sm text-muted-foreground">
          Not enough listings yet to draw a trend for {name}. The chart fills in as homes are listed here.
        </p>
      ) : (
        <figure className="mt-8">
          <svg viewBox={`0 0 ${W} ${H + 24}`} className="w-full" role="img" aria-label={`Average asking price per square foot in ${name}, last 12 months`}>
            {months.map((m, i) => {
              const x = i * (bw + gap);
              const v = m.salePerSqft;
              const h = v ? Math.max(4, (v / max) * H) : 0;
              return (
                <g key={m.month}>
                  {v ? (
                    <rect x={x} y={H - h} width={bw} height={h} className="fill-gold/80">
                      <title>{`${monthLabel(m.month)} ${m.month.slice(0, 4)}: ${inr(v)}/sq ft from ${m.saleCount} listing${m.saleCount === 1 ? "" : "s"}`}</title>
                    </rect>
                  ) : (
                    <rect x={x} y={H - 2} width={bw} height={2} className="fill-border" />
                  )}
                  <text x={x + bw / 2} y={H + 16} textAnchor="middle" className="fill-muted-foreground text-[10px]">
                    {monthLabel(m.month)}
                  </text>
                </g>
              );
            })}
          </svg>
          <figcaption className="mt-3 text-xs text-muted-foreground">
            Average asking price per sq ft of homes listed for sale each month. Asking prices, not sale prices; months with no
            new listings are left empty.
          </figcaption>
        </figure>
      )}
    </section>
  );
}
