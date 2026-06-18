"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { ExternalLink } from "lucide-react";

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
    <aside className="hidden w-[240px] shrink-0 flex-col bg-slate-950 text-white lg:flex" style={{ minHeight: "100dvh" }}>
      {/* Brand */}
      <div className="flex items-center gap-3 px-5 py-5">
        <svg width="36" height="36" viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <linearGradient id="sb-gold" x1="12" y1="8" x2="36" y2="40">
              <stop offset="0%" stopColor="#e8c15a" />
              <stop offset="40%" stopColor="#d4a030" />
              <stop offset="70%" stopColor="#f0d060" />
              <stop offset="100%" stopColor="#c89520" />
            </linearGradient>
          </defs>
          <rect width="48" height="48" rx="12" fill="#111" />
          <rect x="0.5" y="0.5" width="47" height="47" rx="11.5" stroke="#c89520" strokeOpacity="0.3" />
          <path d="M14.5 37V11.5h9.2c2.2 0 3.9.6 5.1 1.8 1.2 1.2 1.8 2.8 1.8 4.7 0 1.5-.4 2.8-1.2 3.9-.8 1.1-2 1.8-3.4 2.1L33.5 37h-4.8l-6.8-12.2h-2.6V37h-4.8zm4.8-16.2h4.2c1.1 0 2-.3 2.6-1 .6-.6.9-1.5.9-2.5s-.3-1.8-.9-2.4c-.6-.6-1.5-1-2.6-1h-4.2v6.9z" fill="url(#sb-gold)" />
          <path d="M18 9l2-2.5 2 1.5 2-1.5 2-1.5 2 1.5 2-1.5L32 9h-14z" fill="url(#sb-gold)" fillOpacity="0.45" />
        </svg>
        <div className="min-w-0">
          <div className="truncate text-sm font-black tracking-tight text-white">{title}</div>
          {subtitle && (
            <div className="truncate text-[11px] text-white/50 leading-tight mt-0.5">{subtitle}</div>
          )}
        </div>
      </div>

      {/* Nav groups */}
      <nav className="flex-1 overflow-y-auto px-3 pb-4">
        {groups.map((group, gi) => (
          <div key={group.label || gi} className={gi > 0 ? "mt-6" : ""}>
            {group.label && (
              <div className="mb-2 px-3 text-[10px] font-bold uppercase tracking-[0.18em] text-white/30">
                {group.label}
              </div>
            )}
            <div className="space-y-0.5">
              {group.items.map((item) => {
                const active =
                  pathname === item.href ||
                  (item.href.length > 1 && pathname?.startsWith(item.href + "/"));
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={cn(
                      "group flex items-center gap-2.5 rounded-lg px-3 py-[7px] text-[13px] font-medium transition-all",
                      active
                        ? "bg-white/10 text-white"
                        : "text-white/55 hover:bg-white/5 hover:text-white/90"
                    )}
                  >
                    <span className={cn(
                      "flex size-5 shrink-0 items-center justify-center transition-colors",
                      active ? "text-white" : "text-white/40 group-hover:text-white/70"
                    )}>
                      {item.icon}
                    </span>
                    <span className="truncate flex-1">{item.label}</span>
                    {item.badge != null && item.badge > 0 && (
                      <span className="ml-auto shrink-0 rounded-full bg-primary px-1.5 py-0.5 text-[10px] font-bold text-white tabular-nums">
                        {item.badge}
                      </span>
                    )}
                    {active && (
                      <span className="ml-auto size-1.5 rounded-full bg-white shrink-0" />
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
        <div className="border-t border-white/10 px-3 py-3">
          <Link
            href={backItem.href}
            className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-[13px] font-medium text-white/40 transition-all hover:bg-white/5 hover:text-white/80"
          >
            <ExternalLink className="size-4" />
            {backItem.label}
          </Link>
        </div>
      )}
    </aside>
  );
}
