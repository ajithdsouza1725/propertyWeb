"use client";

import { useEffect, useState, useSyncExternalStore } from "react";

const noopSubscribe = () => () => {};

export type HeroSlide = { src: string; caption?: string; place?: string };

/**
 * Cinematic hero background: slow cross-fade between renders with a gentle
 * Ken Burns drift, a caption for the current image and thin gold progress bars.
 * Respects prefers-reduced-motion (shows the first slide, no motion).
 */
export function HeroSlides({ slides, interval = 7000 }: { slides: HeroSlide[]; interval?: number }) {
  const [i, setI] = useState(0);
  // Read once on the client (false during SSR / hydration), like the previous mount effect.
  const reduced = useSyncExternalStore(
    noopSubscribe,
    () => window.matchMedia("(prefers-reduced-motion: reduce)").matches,
    () => false
  );

  useEffect(() => {
    if (reduced || slides.length < 2) return;
    const t = setInterval(() => setI((n) => (n + 1) % slides.length), interval);
    return () => clearInterval(t);
  }, [reduced, slides.length, interval]);

  const current = slides[i];

  return (
    <>
      <div aria-hidden className="absolute inset-0 overflow-hidden">
        {slides.map((s, n) => (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            key={s.src}
            src={s.src}
            alt=""
            fetchPriority={n === 0 ? "high" : "low"}
            className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-[2200ms] ease-out ${
              n === i ? "opacity-75" : "opacity-0"
            } ${!reduced && n === i ? "kenburns" : ""}`}
          />
        ))}
      </div>

      {/* Caption + progress (desktop) */}
      {slides.length > 1 && (
        <div className="pointer-events-none absolute bottom-14 right-6 z-10 hidden w-64 text-right lg:right-10 lg:block">
          {current?.caption && (
            <div key={current.src} className="animate-fade-in">
              <div className="text-[10px] font-semibold uppercase tracking-[0.32em] text-gold">{current.place}</div>
              <div className="mt-2 text-xl font-light text-ivory">{current.caption}</div>
            </div>
          )}
          <div className="mt-5 flex justify-end gap-2">
            {slides.map((s, n) => (
              <span key={s.src} className="relative h-px w-10 overflow-hidden bg-ivory/20">
                {n === i && (
                  <span
                    key={`p-${i}`}
                    className="absolute inset-y-0 left-0 bg-gold"
                    style={{ animation: reduced ? "none" : `hero-progress ${interval}ms linear forwards`, width: reduced ? "100%" : undefined }}
                  />
                )}
                {n < i && <span className="absolute inset-0 bg-gold/60" />}
              </span>
            ))}
          </div>
        </div>
      )}
    </>
  );
}
