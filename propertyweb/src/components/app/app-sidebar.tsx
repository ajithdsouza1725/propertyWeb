"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { ExternalLink } from "lucide-react";
import { Wordmark } from "@/components/site/wordmark";

export type SidebarItem = {
  href: string;
  label: string;
  icon?: React.ReactNode;
  group?: string;
  /** If true, this item shows a count badge. Pass the count as `badge`. */
  badge?: number;
};

export function AppSidebar({
  title,
  subtitle,
  items,
}: {
  title: string;
  subtitle?: string;
  items: SidebarItem[];
}) {
  const pathname = usePathname();

  const backItem = items.find((i) => i.href === "/");
  const mainItems = items.filter((i) => i.href !== "/");

  // The active item is the longest href that matches the current path, so
  // /seller/properties/new highlights "Add Property", not "My Properties" too.
  const activeHref = mainItems
    .filter((i) => pathname === i.href || (pathname ?? "").startsWith(i.href + "/"))
    .sort((a, b) => b.href.length - a.href.length)[0]?.href;

  // Group items by `group` field
  const groups: { label: string; items: SidebarItem[] }[] = [];
  const seen = new Set<string>();
  for (const item of mainItems) {
    const g = item.group ?? "";
    if (!seen.has(g)) {
      seen.add(g);
      groups.push({ label: g, items: mainItems.filter((i) => (i.group ?? "") === g) });
    }
  }

  return (
    <aside className="grain sticky top-0 hidden h-dvh w-[248px] shrink-0 flex-col bg-ink text-ivory lg:flex">
      {/* Brand */}
      <div className="px-6 pb-6 pt-7">
        <Link href="/" aria-label="RohanReality home">
          <Wordmark tone="light" />
        </Link>
        <div className="mt-6 flex items-center gap-3">
          <span className="h-px w-6 bg-gold" />
          <div className="min-w-0">
            <div className="truncate text-[10px] font-semibold uppercase tracking-[0.32em] text-gold">{title}</div>
            {subtitle && <div className="mt-1 truncate text-[11px] text-ivory/40">{subtitle}</div>}
          </div>
        </div>
      </div>

      {/* Nav groups */}
      <nav className="flex-1 overflow-y-auto px-3 pb-6">
        {groups.map((group, gi) => (
          <div key={group.label || gi} className={gi > 0 ? "mt-7" : ""}>
            {group.label && (
              <div className="mb-2 px-3 text-[9.5px] font-semibold uppercase tracking-[0.3em] text-ivory/30">
                {group.label}
              </div>
            )}
            <div>
              {group.items.map((item) => {
                const active = item.href === activeHref;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={cn(
                      "group relative flex items-center gap-3 px-3 py-2 text-[13px] transition-colors duration-300",
                      active ? "text-ivory" : "text-ivory/50 hover:text-ivory/90"
                    )}
                  >
                    <span
                      aria-hidden
                      className={cn(
                        "absolute left-0 top-1/2 h-4 w-px -translate-y-1/2 bg-gold transition-opacity",
                        active ? "opacity-100" : "opacity-0 group-hover:opacity-40"
                      )}
                    />
                    <span className={cn("flex size-4 shrink-0 items-center justify-center [&_svg]:size-[15px] [&_svg]:stroke-[1.5]", active ? "text-gold" : "text-ivory/35 group-hover:text-ivory/70")}>
                      {item.icon}
                    </span>
                    <span className={cn("flex-1 truncate", active && "font-medium")}>{item.label}</span>
                    {item.badge != null && item.badge > 0 && (
                      <span className="shrink-0 border border-gold/50 px-1.5 text-[10px] tabular-nums text-gold">{item.badge}</span>
                    )}
                  </Link>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      {/* Back to site */}
      {backItem && (
        <div className="border-t border-ivory/10 px-6 py-5">
          <Link
            href={backItem.href}
            className="flex items-center gap-3 text-[10px] font-semibold uppercase tracking-[0.28em] text-ivory/45 transition-colors hover:text-gold"
          >
            <ExternalLink className="size-3.5" strokeWidth={1.5} />
            {backItem.label}
          </Link>
        </div>
      )}
    </aside>
  );
}
