"use client";

import { useCallback, useSyncExternalStore } from "react";
import { addToCompare, isInCompare, removeFromCompare } from "@/lib/compare";
import { Scale } from "lucide-react";

function subscribeCompare(onChange: () => void) {
  window.addEventListener("pw-compare-changed", onChange);
  return () => window.removeEventListener("pw-compare-changed", onChange);
}

/**
 * Small "Compare" toggle button for property cards.
 * Adds/removes the property from the localStorage compare list (max 3).
 */
export function CompareButton({ propertyId }: { propertyId: number }) {
  const active = useSyncExternalStore(
    subscribeCompare,
    useCallback(() => isInCompare(propertyId), [propertyId]),
    () => false
  );

  return (
    <button
      type="button"
      aria-label={active ? "Remove from compare" : "Add to compare"}
      title={active ? "Remove from compare" : "Compare (max 3)"}
      className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-[9.5px] font-semibold uppercase tracking-[0.2em] transition-colors ${
        active
          ? "bg-ink text-ivory"
          : "bg-ivory/95 text-foreground hover:bg-ink hover:text-ivory"
      }`}
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        if (active) {
          removeFromCompare(propertyId);
        } else {
          addToCompare(propertyId);
        }
      }}
    >
      <Scale className="size-3" />
      {active ? "Added" : "Compare"}
    </button>
  );
}
