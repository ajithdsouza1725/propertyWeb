"use client";

import { useCallback, useState, type ImgHTMLAttributes } from "react";
import { cn } from "@/lib/utils";

/**
 * An <img> that sits on a soft shimmering placeholder and fades in once it has loaded.
 * The placeholder is pure CSS (a neutral warm gradient with a gentle pulse), so there is nothing
 * extra to download. Reduced-motion users get a still placeholder and no fade.
 * Place it inside a positioned, sized box; `wrapperClassName` styles the placeholder layer.
 */
export function FadeImage({
  className,
  wrapperClassName,
  onLoad,
  alt,
  ...rest
}: ImgHTMLAttributes<HTMLImageElement> & { wrapperClassName?: string }) {
  const [loaded, setLoaded] = useState(false);

  // Cached images can finish before hydration, in which case onLoad never fires.
  const ref = useCallback((img: HTMLImageElement | null) => {
    if (img && img.complete && img.naturalWidth > 0) setLoaded(true);
  }, []);

  return (
    <span className={cn("relative block overflow-hidden", wrapperClassName)}>
      <span
        aria-hidden
        className={cn(
          "pointer-events-none absolute inset-0 bg-[linear-gradient(135deg,#ebe6dc_0%,#f6f2eb_45%,#e4ddd0_100%)] transition-opacity duration-500 motion-reduce:transition-none",
          loaded ? "opacity-0" : "animate-pulse opacity-100 motion-reduce:animate-none",
        )}
      />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        ref={ref}
        // The root layout's <noscript> style shows [data-fade] images when JavaScript is off.
        data-fade=""
        alt={alt ?? ""}
        {...rest}
        onLoad={(e) => {
          setLoaded(true);
          onLoad?.(e);
        }}
        onError={() => setLoaded(true)}
        className={cn(
          "relative transition-[opacity,transform] duration-700 ease-out motion-reduce:transition-none",
          loaded ? "opacity-100" : "opacity-0",
          className,
        )}
      />
    </span>
  );
}
