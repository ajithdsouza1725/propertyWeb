import { Star } from "lucide-react";
import { googleReviews, type SiteSettings } from "@/lib/site-settings";
import { cn } from "@/lib/utils";

/**
 * "★ 4.8 on Google · 120 reviews", linking to the Google reviews page. Renders nothing unless
 * Admin → Settings has both a reviews link and a rating, so no rating is ever invented.
 */
export function GoogleRatingBadge({
  settings,
  tone = "light",
  className,
}: {
  settings: SiteSettings;
  tone?: "light" | "dark";
  className?: string;
}) {
  const g = googleReviews(settings);
  if (!g) return null;
  return (
    <a
      href={g.url}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={`Rated ${g.rating} out of 5 on Google${g.count ? ` from ${g.count} reviews` : ""}. Read the reviews on Google.`}
      className={cn(
        "inline-flex items-center gap-2 border px-3 py-1.5 text-[11px] font-semibold uppercase tracking-[0.16em] transition-colors",
        tone === "dark"
          ? "border-ivory/20 text-ivory/70 hover:border-gold hover:text-ivory"
          : "border-border text-foreground/80 hover:border-gold hover:text-foreground",
        className,
      )}
    >
      <Star className="size-3.5 fill-gold text-gold" strokeWidth={1.5} aria-hidden />
      <span>
        {g.rating} on Google
        {g.count ? <> · {g.count.toLocaleString("en-IN")} reviews</> : null}
      </span>
    </a>
  );
}
