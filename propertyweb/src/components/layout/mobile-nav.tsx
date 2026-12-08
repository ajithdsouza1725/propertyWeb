"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home, Heart, Map as MapIcon, Plus, User } from "lucide-react";
import { cn } from "@/lib/utils";

export function MobileNav() {
  const pathname = usePathname();

  const tabs = [
    {
      href: "/listings",
      label: "Browse",
      icon: Home,
      active: pathname.startsWith("/listings") || pathname.startsWith("/property"),
    },
    {
      href: "/map",
      label: "Map",
      icon: MapIcon,
      active: pathname.startsWith("/map"),
    },
    {
      href: "/list-your-property",
      label: "List",
      icon: Plus,
      isCenter: true,
      active: false,
    },
    {
      href: "/account?tab=saved",
      label: "Saved",
      icon: Heart,
      active: false, // Saved is the default tab of /account; only "Account" highlights there
    },
    {
      href: "/account",
      label: "Account",
      icon: User,
      active: pathname === "/account",
    },
  ];

  // Property pages show their own WhatsApp / Call / Enquire bar in this spot.
  if (pathname.startsWith("/property/")) return null;

  return (
    <nav
      className="fixed bottom-0 left-0 right-0 z-50 block border-t border-gold/30 bg-ink text-ivory lg:hidden"
      style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
    >
      <div className="mx-auto flex h-16 max-w-lg items-center justify-around">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          if (tab.isCenter) {
            return (
              <Link key={tab.label} href={tab.href} className="flex flex-col items-center gap-1">
                <div className="flex size-9 items-center justify-center border border-gold text-gold">
                  <Icon className="size-4" strokeWidth={1.5} />
                </div>
                <span className="text-[9px] font-semibold uppercase tracking-[0.22em] text-gold">{tab.label}</span>
              </Link>
            );
          }
          return (
            <Link key={tab.label} href={tab.href} className="relative flex flex-col items-center gap-1 px-2">
              <span
                className={cn(
                  "absolute -top-3 h-px bg-gold transition-all",
                  tab.active ? "w-8" : "w-0",
                )}
              />
              <Icon className={cn("size-5", tab.active ? "text-gold" : "text-ivory/55")} strokeWidth={1.5} />
              <span
                className={cn(
                  "text-[9px] font-semibold uppercase tracking-[0.22em]",
                  tab.active ? "text-ivory" : "text-ivory/55",
                )}
              >
                {tab.label}
              </span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
