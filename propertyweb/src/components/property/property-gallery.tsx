"use client";

import { useRef, useState, type KeyboardEvent } from "react";
import { mediaAbsoluteUrl } from "@/lib/api";
import { ImageLightbox } from "@/components/property/image-lightbox";
import { FadeImage } from "@/components/property/fade-image";
import { cn } from "@/lib/utils";
import { Home } from "lucide-react";

export function PropertyGallery({
  images,
  title,
}: {
  images: string[];
  title: string;
}) {
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [lightboxIndex, setLightboxIndex] = useState(0);
  // The photo shown large; Left/Right arrow keys move it while the gallery has focus.
  const [current, setCurrent] = useState(0);
  const stripRefs = useRef<(HTMLButtonElement | null)[]>([]);

  const total = images.length;
  const shown = total ? Math.min(current, total - 1) : 0;
  const heroSrc = total ? mediaAbsoluteUrl(images[shown]) : null;
  const thumbs = images.slice(1, 5);

  function openAt(index: number) {
    setLightboxIndex(index);
    setLightboxOpen(true);
  }

  function onKeyDown(e: KeyboardEvent<HTMLDivElement>) {
    if (total < 2 || (e.key !== "ArrowLeft" && e.key !== "ArrowRight")) return;
    e.preventDefault();
    const nextIndex = e.key === "ArrowRight" ? (shown + 1) % total : (shown - 1 + total) % total;
    setCurrent(nextIndex);
    // Roving focus: when a thumbnail had focus, move it to the new current thumbnail.
    if (stripRefs.current.includes(e.target as HTMLButtonElement)) stripRefs.current[nextIndex]?.focus();
  }

  return (
    <>
      <div
        role="group"
        aria-roledescription="gallery"
        aria-label={`Photos of ${title}`}
        onKeyDown={onKeyDown}
      >
        <div className={thumbs.length > 0 ? "grid gap-2 md:grid-cols-12" : ""}>
          {heroSrc ? (
            <button
              type="button"
              onClick={() => openAt(shown)}
              aria-label={total > 1 ? `Open photo ${shown + 1} of ${total} full screen` : "Open photo full screen"}
              aria-keyshortcuts={total > 1 ? "ArrowLeft ArrowRight" : undefined}
              className={`frame-gold group relative block w-full cursor-zoom-in overflow-hidden bg-ink ${thumbs.length > 0 ? "md:col-span-8" : ""}`}
            >
              <FadeImage
                key={heroSrc}
                src={heroSrc}
                alt={total > 1 ? `${title}, photo ${shown + 1} of ${total}` : title}
                fetchPriority={shown === 0 ? "high" : undefined}
                wrapperClassName={thumbs.length > 0 ? "md:h-full" : undefined}
                className={`w-full object-cover duration-[1400ms] group-hover:scale-[1.03] ${thumbs.length > 0 ? "aspect-[4/3] md:aspect-auto md:h-full" : "aspect-[4/3] md:aspect-[21/10]"}`}
              />
              {total > 1 && (
                <span className="absolute bottom-5 left-5 bg-ivory px-3 py-1.5 text-[9.5px] font-semibold uppercase tracking-[0.28em] text-ink">
                  View {total} photographs
                </span>
              )}
            </button>
          ) : (
            <div className="flex aspect-[4/3] md:aspect-[21/10] w-full flex-col items-center justify-center gap-3 bg-ink text-ivory">
              <Home className="size-10 text-gold" strokeWidth={1} />
              <span className="text-[10px] uppercase tracking-[0.3em] text-ivory/60">Photography to follow</span>
            </div>
          )}
          {thumbs.length > 0 && (
            <div className="grid grid-cols-4 gap-2 md:col-span-4 md:grid-cols-1">
              {thumbs.slice(0, 2).map((u, i) => (
                <button
                  type="button"
                  key={u}
                  onClick={() => openAt(i + 1)}
                  aria-label={`Open photo ${i + 2} of ${total} full screen`}
                  className="group relative cursor-zoom-in overflow-hidden bg-ink"
                >
                  <FadeImage
                    src={mediaAbsoluteUrl(u)}
                    alt=""
                    loading="lazy"
                    decoding="async"
                    className="aspect-[4/3] w-full object-cover duration-[1200ms] group-hover:scale-[1.04]"
                  />
                  {i === 1 && total > 3 && (
                    <span aria-hidden className="absolute inset-0 flex items-center justify-center bg-ink/55 font-display text-3xl text-ivory">
                      +{total - 3}
                    </span>
                  )}
                </button>
              ))}
            </div>
          )}
        </div>

        {total > 1 && (
          <ul className="mt-2 flex gap-2 overflow-x-auto pb-1" aria-label="Choose a photo">
            {images.map((u, i) => (
              <li key={`${u}-${i}`} className="shrink-0">
                <button
                  type="button"
                  ref={(el) => {
                    stripRefs.current[i] = el;
                  }}
                  onClick={() => setCurrent(i)}
                  aria-current={i === shown ? "true" : undefined}
                  aria-label={`Photo ${i + 1} of ${total}`}
                  tabIndex={i === shown ? 0 : -1}
                  className={cn(
                    "block w-20 overflow-hidden bg-ink transition-opacity focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold",
                    i === shown ? "opacity-100 ring-1 ring-gold" : "opacity-60 hover:opacity-90"
                  )}
                >
                  <FadeImage
                    src={mediaAbsoluteUrl(u)}
                    alt=""
                    loading="lazy"
                    decoding="async"
                    className="aspect-[4/3] w-full object-cover"
                  />
                </button>
              </li>
            ))}
          </ul>
        )}
        {total > 1 && (
          <span className="sr-only" aria-live="polite">
            Photo {shown + 1} of {total}
          </span>
        )}
      </div>

      <ImageLightbox
        images={images}
        initialIndex={lightboxIndex}
        open={lightboxOpen}
        onClose={() => setLightboxOpen(false)}
      />
    </>
  );
}
