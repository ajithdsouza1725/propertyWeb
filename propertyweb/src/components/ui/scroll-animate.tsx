"use client";

import { useEffect } from "react";

/**
 * Activates scroll-triggered animations site-wide.
 * Drop this component once in the root layout. It observes all elements
 * with .scroll-animate or .scroll-animate-scale and sets data-visible
 * when they enter the viewport.
 *
 * Usage in any page/component:
 *   <div className="scroll-animate" data-delay="2">Content</div>
 */
export function ScrollAnimateObserver() {
  useEffect(() => {
    if (typeof IntersectionObserver === "undefined") return;

    // A section that is still streaming in has not been hydrated yet. Marking it then makes React
    // report a server/client mismatch, so wait until React has attached to the element.
    const hydrated = (el: Element) => Object.keys(el).some((k) => k.startsWith("__reactFiber"));
    const timers = new Set<number>();
    const reveal = (el: Element) => {
      if (!hydrated(el)) {
        const t = window.setTimeout(() => { timers.delete(t); reveal(el); }, 100);
        timers.add(t);
        return;
      }
      el.setAttribute("data-visible", "");
      observer.unobserve(el); // animate once only
    };

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) reveal(entry.target);
        });
      },
      { threshold: 0.1, rootMargin: "0px 0px -40px 0px" },
    );

    const els = document.querySelectorAll(".scroll-animate, .scroll-animate-scale");
    els.forEach((el) => observer.observe(el));

    // Re-observe on route changes (Next.js SPA navigation)
    const mutObs = new MutationObserver(() => {
      document.querySelectorAll(".scroll-animate:not([data-visible]), .scroll-animate-scale:not([data-visible])")
        .forEach((el) => observer.observe(el));
    });
    mutObs.observe(document.body, { childList: true, subtree: true });

    return () => {
      observer.disconnect();
      mutObs.disconnect();
      timers.forEach((t) => window.clearTimeout(t));
    };
  }, []);

  return null;
}
