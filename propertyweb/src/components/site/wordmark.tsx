import { cn } from "@/lib/utils";

/**
 * RohanReality wordmark: "Rohan" + gold "Reality", with a tracked
 * "Mangalore" subline between gold hairlines. `tone="light"` is for dark surfaces.
 */
export function Wordmark({
  tone = "dark",
  size = "md",
  className,
}: {
  tone?: "dark" | "light";
  size?: "md" | "lg";
  className?: string;
}) {
  const big = size === "lg";
  return (
    <span className={cn("inline-flex flex-col items-start leading-none", className)}>
      <span
        className={cn(
          "font-display tracking-[0.01em]",
          big ? "text-[44px] sm:text-[56px]" : "text-[26px]",
          tone === "light" ? "text-ivory" : "text-ink",
        )}
      >
        Rohan<span className="italic text-gold">Reality</span>
      </span>
      <span className={cn("mt-1 flex w-full items-center gap-2", big && "mt-3")}>
        <span className="h-px flex-1 bg-gold/50" />
        <span
          className={cn(
            "text-[8.5px] font-semibold uppercase tracking-[0.42em]",
            tone === "light" ? "text-ivory/55" : "text-muted-foreground",
          )}
        >
          Mangalore
        </span>
        <span className="h-px flex-1 bg-gold/50" />
      </span>
    </span>
  );
}
