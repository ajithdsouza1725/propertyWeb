"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { logout } from "@/lib/auth";
import { useAuth } from "@/lib/use-access-token";
import { cn } from "@/lib/utils";
import { useSiteSettings } from "@/lib/use-site-settings";
import { Wordmark } from "@/components/site/wordmark";
import {
  ArrowRight,
  ArrowUpRight,
  ChevronDown,
  Menu,
  LogOut,
  User,
  LayoutDashboard,
  Building2,
  Home,
  Map as MapIcon,
  MapPin,
  Phone,
  BookOpen,
} from "lucide-react";

/* ── Nav items ──────────────────────────────────────── */
const navItems = [
  { href: "/projects", label: "Projects", icon: Building2 },
  { href: "/listings", label: "Properties", icon: Home },
  { href: "/localities", label: "Localities", icon: MapPin },
  { href: "/map", label: "Map", icon: MapIcon },
  // Desktop shows Guides from xl up only, so the lg bar does not crowd; the mobile sheet always lists it.
  { href: "/guides", label: "Guides", icon: BookOpen, desktopClass: "hidden xl:block" },
  { href: "/about", label: "About", icon: Building2 },
  { href: "/contact", label: "Contact", icon: Phone },
] as const;

/* ── Sign-in role cards ──────────────────────────────── */
const signInCards = [
  {
    href: "/login",
    icon: User,
    iconBg: "border border-gold/40 text-primary",
    label: "Buyer",
    description: "Browse & enquire",
  },
  {
    href: "/seller/login",
    icon: Building2,
    iconBg: "border border-gold/40 text-primary",
    label: "Seller / Agent",
    description: "Post & manage listings",
  },
] as const; // Admin sign-in lives at /admin/login and is deliberately not advertised publicly.

/* ── Main header component ──────────────────────────── */
const DARK_TOP_PATHS = [
  "/", "/projects", "/listings", "/property/", "/about", "/contact", "/localities", "/locality/", "/nri", "/map",
  "/home-loan", "/property-valuation", "/post-requirement", "/list-your-property", "/compare",
  "/privacy", "/terms", "/type/", "/account",
  "/guides", "/guides/", "/builders", "/builders/", "/fees",
];

export function SiteHeader() {
  const pathname = usePathname();
  const { user } = useAuth();
  const role = user?.role?.toLowerCase() ?? null;
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const dashboardHref =
    role === "admin" ? "/admin"
      : role === "buyer" ? "/account"
        : role === "sales" ? "/sales"
          : role ? "/seller" : "/login";
  const dashboardLabel =
    role === "admin" ? "Admin panel"
      : role === "buyer" ? "My account"
        : role === "sales" ? "Sales panel"
          : role ? "Seller panel" : "";

  // On the homepage the bar floats transparent over the dark hero until the page scrolls.
  // Pages whose first section is dark get a transparent, light header. Known
  // routes are matched up front (no flash); anything else is detected from the
  // [data-dark-top] marker that dark heroes and PageIntro render.
  const knownDark = DARK_TOP_PATHS.some((p) => (p.length > 1 && p.endsWith("/") ? pathname.startsWith(p) : pathname === p));
  // Detection is keyed by pathname so a stale result from the previous route is ignored.
  const [detected, setDetected] = useState<{ path: string; dark: boolean } | null>(null);
  useEffect(() => {
    const id = requestAnimationFrame(() =>
      setDetected({ path: pathname, dark: Boolean(document.querySelector("[data-dark-top]")) })
    );
    return () => cancelAnimationFrame(id);
  }, [pathname]);
  const detectedDark = detected?.path === pathname ? detected.dark : null;
  const darkTop = knownDark || Boolean(detectedDark);
  const overHero = darkTop && !scrolled && !mobileOpen;
  const quiet = overHero ? "text-ivory/70 hover:text-ivory" : "text-muted-foreground hover:text-ink";

  const settings = useSiteSettings();
  const phone = settings.supportPhone?.trim();

  return (
    <header
      className={cn(
        "sticky top-0 z-50 transition-all duration-500",
        overHero
          ? "border-b border-ivory/10 bg-transparent"
          : scrolled
            ? "border-b border-border bg-ivory/95 backdrop-blur-md"
            : "border-b border-border/60 bg-ivory",
      )}
    >
      {/* ── Utility bar (collapses once the page scrolls) ── */}
      <div
        className={cn(
          "overflow-hidden bg-ink text-ivory/60 transition-all duration-500",
          scrolled ? "h-0" : "h-8",
        )}
      >
        <div className="mx-auto flex h-8 max-w-7xl items-center justify-between px-4 text-[9.5px] font-semibold uppercase tracking-[0.3em] sm:px-6 lg:px-8">
          <span>
            Mangalore <span className="mx-2 text-gold">·</span> Verified listings
          </span>
          {phone ? (
            <a href={`tel:${phone.replace(/\s/g, "")}`} className="hidden items-center gap-2 hover:text-ivory sm:flex">
              <Phone className="size-3 text-gold" /> {phone}
            </a>
          ) : (
            <Link href="/contact" className="hidden hover:text-ivory sm:inline">
              Enquiries
            </Link>
          )}
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex h-16 items-center justify-between gap-6">
          {/* ── Left: Wordmark ── */}
          <Link href="/" aria-label="RohanReality home" className="shrink-0">
            <Wordmark tone={overHero ? "light" : "dark"} />
          </Link>

          {/* ── Center: Desktop Nav ── */}
          <nav className="hidden items-center gap-9 lg:flex">
            {navItems.map((item) => {
              const href = item.href as string;
              const active = pathname === href || (href !== "/" && pathname.startsWith(href + "/"));
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "group relative py-2 text-[11px] font-semibold uppercase tracking-[0.22em] transition-colors",
                    active ? (overHero ? "text-ivory" : "text-ink") : quiet,
                    "desktopClass" in item ? item.desktopClass : undefined,
                  )}
                >
                  {item.label}
                  <span
                    className={cn(
                      "absolute -bottom-0.5 left-0 h-px bg-gold transition-all duration-500",
                      active ? "w-full" : "w-0 group-hover:w-full",
                    )}
                  />
                </Link>
              );
            })}
          </nav>

          {/* ── Right: Actions ── */}
          <div className="flex items-center gap-2">
            <div className="hidden items-center gap-5 lg:flex">
              {role ? (
                <>
                  <Link
                    href={dashboardHref}
                    className={"flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.18em] transition-colors " + quiet}
                  >
                    <LayoutDashboard className="size-3.5" />
                    {dashboardLabel}
                  </Link>
                  <button
                    onClick={() => logout()}
                    className={"flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.18em] transition-colors " + quiet}
                  >
                    <LogOut className="size-3.5" />
                    Sign out
                  </button>
                </>
              ) : (
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <button className={"flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.22em] transition-colors " + quiet}>
                      Sign in
                      <ChevronDown className="size-3 opacity-60" />
                    </button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="w-72 rounded-sm border border-border bg-card p-3 shadow-modal">
                    <p className="mb-2 px-2 text-[9.5px] font-semibold uppercase tracking-[0.3em] text-primary">Sign in as</p>
                    <div className="gold-rule-left mb-2" />
                    <div className="space-y-1">
                      {signInCards.map((card) => (
                        <Link
                          key={card.href}
                          href={card.href}
                          className="group flex items-center gap-3 rounded-sm p-2.5 transition-colors hover:bg-muted/60"
                        >
                          <div className={cn("flex size-9 shrink-0 items-center justify-center rounded-sm", card.iconBg)}>
                            <card.icon className="size-4" />
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="font-display text-lg leading-tight">{card.label}</div>
                            <div className="text-xs text-muted-foreground">{card.description}</div>
                          </div>
                          <ArrowRight className="size-3.5 text-muted-foreground/40 transition-all group-hover:translate-x-0.5 group-hover:text-primary" />
                        </Link>
                      ))}
                    </div>
                  </DropdownMenuContent>
                </DropdownMenu>
              )}

              <Link href="/seller/properties/new" className={cn("btn-lux-outline h-10! px-5!", overHero ? "text-ivory" : "text-ink")}>
                List Property
                <ArrowUpRight className="size-3.5" />
              </Link>
            </div>

            {/* Mobile hamburger */}
            <div className="lg:hidden">
              <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
                <SheetTrigger asChild>
                  <button aria-label="Open menu" className={cn("flex size-10 items-center justify-center transition-colors hover:text-primary", overHero ? "text-ivory" : "text-ink")}>
                    <Menu className="size-5" strokeWidth={1.5} />
                  </button>
                </SheetTrigger>
                <SheetContent side="right" className="w-80 border-l border-border bg-ivory p-0">
                  <div className="flex h-full flex-col">
                    <div className="border-b border-border px-6 py-5">
                      <Wordmark />
                    </div>

                    <nav className="flex-1 overflow-y-auto px-6 py-6">
                      <p className="eyebrow mb-4">Browse</p>
                      <div>
                        {navItems.map((item, i) => (
                          <Link
                            key={item.href}
                            href={item.href}
                            onClick={() => setMobileOpen(false)}
                            className={cn(
                              "flex items-baseline gap-4 border-b border-border/70 py-3.5 transition-colors",
                              pathname === item.href ? "text-primary" : "text-ink hover:text-primary",
                            )}
                          >
                            <span className="numeral text-sm">0{i + 1}</span>
                            <span className="font-display text-2xl">{item.label}</span>
                          </Link>
                        ))}
                      </div>

                      <div className="mt-8">
                        <p className="eyebrow mb-4">Account</p>
                        {role ? (
                          <div className="space-y-2">
                            <Link
                              href={dashboardHref}
                              onClick={() => setMobileOpen(false)}
                              className="flex items-center gap-3 border border-gold/40 px-4 py-3 text-sm font-semibold text-ink"
                            >
                              <LayoutDashboard className="size-4 text-primary" />
                              {dashboardLabel}
                            </Link>
                            <button
                              onClick={() => { logout(); setMobileOpen(false); }}
                              className="flex w-full items-center gap-3 px-4 py-3 text-sm text-muted-foreground transition-colors hover:text-ink"
                            >
                              <LogOut className="size-4" />
                              Sign out
                            </button>
                          </div>
                        ) : (
                          <div className="space-y-2">
                            {signInCards.map((card) => (
                              <Link
                                key={card.href}
                                href={card.href}
                                onClick={() => setMobileOpen(false)}
                                className="group flex items-center gap-3 border border-border p-3 transition-colors hover:border-gold/60"
                              >
                                <div className={cn("flex size-9 shrink-0 items-center justify-center rounded-sm", card.iconBg)}>
                                  <card.icon className="size-4" />
                                </div>
                                <div className="min-w-0 flex-1">
                                  <div className="font-display text-lg leading-tight">{card.label}</div>
                                  <div className="text-xs text-muted-foreground">{card.description}</div>
                                </div>
                              </Link>
                            ))}
                          </div>
                        )}
                      </div>

                      <div className="mt-8">
                        <Link
                          href="/seller/properties/new"
                          onClick={() => setMobileOpen(false)}
                          className="btn-lux w-full"
                        >
                          List Your Property
                        </Link>
                      </div>
                    </nav>
                  </div>
                </SheetContent>
              </Sheet>
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}
