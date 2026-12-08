import { Suspense } from "react";
import { AppSidebar } from "@/components/app/app-sidebar";
import { AppTopbar } from "@/components/app/app-topbar";
import { SalesGuard } from "@/components/sales/sales-guard";
import { BellRing, Building2, CalendarDays, LayoutDashboard, ListChecks, Search } from "lucide-react";

export default function SalesPanelLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <SalesGuard>
      <div className="lux-app min-h-dvh bg-background">
        <div className="flex">
          <AppSidebar
            title="Sales Panel"
            subtitle="Your leads, follow-ups & visits"
            items={[
              { href: "/sales", label: "Today", icon: <LayoutDashboard className="size-4" /> },
              { href: "/sales/leads", label: "My leads", icon: <ListChecks className="size-4" /> },
              { href: "/sales/leads?view=due", label: "Follow-ups due", icon: <BellRing className="size-4" /> },
              { href: "/sales/visits", label: "Site visits", icon: <CalendarDays className="size-4" /> },
              { href: "/listings", label: "Browse listings", icon: <Search className="size-4" /> },
              { href: "/", label: "Back to site", icon: <Building2 className="size-4" /> },
            ]}
          />
          <div className="flex min-w-0 flex-1 flex-col">
            <Suspense fallback={<div className="h-[62px] border-b border-border bg-background" />}>
              <AppTopbar placeholder="Search your leads by name, phone or property…" />
            </Suspense>
            <Suspense fallback={<div className="p-4 text-sm text-muted-foreground">Loading…</div>}>
              <main id="main" tabIndex={-1} className="mx-auto w-full max-w-[1300px] p-5 outline-none md:p-10">{children}</main>
            </Suspense>
          </div>
        </div>
      </div>
    </SalesGuard>
  );
}
