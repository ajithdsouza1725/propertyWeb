"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { apiFetch } from "@/lib/api";
import type { PageResponse } from "@/lib/page-response";
import { cn } from "@/lib/utils";
import { adminDashboardApiEnabled } from "@/lib/admin-dev";
import { useAccessToken } from "@/lib/use-access-token";
import { PanelHero, PanelLabel } from "@/components/app/panel-hero";
import { ArrowRight, Phone, Mail } from "lucide-react";

type DashboardStats = {
  propertiesPending?: number;
  propertiesApproved?: number;
  propertiesRejected?: number;
  usersTotal?: number;
  enquiriesNew?: number;
  enquiriesAssigned?: number;
  enquiriesClosed?: number;
  contactMessagesTotal?: number;
};

type PendingProperty = {
  id: number;
  title?: string | null;
  sellerName?: string | null;
  locality?: string | null;
  propertyType?: string | null;
};

type RecentEnquiry = {
  id: number;
  buyerName?: string | null;
  buyerPhone?: string | null;
  buyerEmail?: string | null;
  propertyTitle?: string | null;
  status?: string | null;
  createdAt?: string | null;
};

function n(v: unknown) {
  return typeof v === "number" ? v : 0;
}

export default function AdminDashboardPage() {
  const token = useAccessToken();
  const apiOk = adminDashboardApiEnabled(token);
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [pendingProperties, setPendingProperties] = useState<PendingProperty[]>([]);
  const [recentEnquiries, setRecentEnquiries] = useState<RecentEnquiry[]>([]);
  // Loading / error are derived from the key of the last finished load.
  const loadKey = String(token);
  const [loaded, setLoaded] = useState<{ key: string; error: string | null } | null>(null);
  const loading = apiOk && loaded?.key !== loadKey;
  const error = loaded?.key === loadKey ? loaded.error : null;

  useEffect(() => {
    let mounted = true;
    if (!apiOk) return;
    Promise.all([
      apiFetch<DashboardStats>("/api/admin/dashboard/stats", { token: token ?? undefined }),
      apiFetch<PendingProperty[]>("/api/admin/properties?status=pending", { token: token ?? undefined }),
      apiFetch<PageResponse<RecentEnquiry> | null>("/api/admin/enquiries?size=5", { token: token ?? undefined }),
    ])
      .then(([s, pending, enq]) => {
        if (!mounted) return;
        setStats(s);
        setPendingProperties(Array.isArray(pending) ? pending.slice(0, 5) : []);
        setRecentEnquiries(Array.isArray(enq?.content) ? enq.content.slice(0, 5) : []);
        setLoaded({ key: loadKey, error: null });
      })
      .catch(() => {
        if (!mounted) return;
        setLoaded({ key: loadKey, error: "Could not load dashboard data. Check your connection and refresh." });
      });
    return () => { mounted = false; };
  }, [token, apiOk, loadKey]);

  // Conversion rates
  const totalListings = n(stats?.propertiesPending) + n(stats?.propertiesApproved) + n(stats?.propertiesRejected);
  const approvalRate = totalListings > 0 ? Math.round((n(stats?.propertiesApproved) / totalListings) * 100) : 0;
  const totalLeads = n(stats?.enquiriesNew) + n(stats?.enquiriesAssigned) + n(stats?.enquiriesClosed);
  const assignRate = totalLeads > 0 ? Math.round(((n(stats?.enquiriesAssigned) + n(stats?.enquiriesClosed)) / totalLeads) * 100) : 0;

  const today = new Date().toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long" });
  const pad = (v: number) => String(v).padStart(2, "0");

  return (
    <div className="space-y-10">
      <PanelHero
        eyebrow={today}
        title="The"
        accent="daily ledger"
        lead="What needs your attention across listings, leads and the house."
        loading={loading}
        actions={
          <Link href="/admin/properties" className="btn-lux border-ivory bg-ivory text-ink hover:border-gold hover:bg-gold hover:text-ink">
            Review properties <ArrowRight className="ml-2 size-3.5" />
          </Link>
        }
        kpis={apiOk ? [
          { label: "Awaiting approval", value: pad(n(stats?.propertiesPending)), note: n(stats?.propertiesPending) ? "Needs review" : "All clear", href: "/admin/properties?tab=pending" },
          { label: "Live listings", value: pad(n(stats?.propertiesApproved)), note: `${approvalRate}% approval`, href: "/admin/properties?tab=approved" },
          { label: "New enquiries", value: pad(n(stats?.enquiriesNew)), note: `${assignRate}% assigned`, href: "/admin/enquiries" },
          { label: "Members", value: pad(n(stats?.usersTotal)), note: "Buyers & sellers", href: "/admin/users" },
        ] : undefined}
      />

      {!apiOk && (
        <div className="border border-gold/40 bg-card p-6 text-sm">
          Please <Link href="/login" className="link-lux">sign in as admin</Link> to view this dashboard.
        </div>
      )}

      {error && (
        <div role="alert" className="border border-destructive/30 bg-destructive/5 p-5 text-sm text-destructive">
          {error}
          <Button variant="outline" size="sm" className="ml-4" onClick={() => window.location.reload()}>Retry</Button>
        </div>
      )}

      {apiOk && (
        <>
          {/* Secondary figures */}
          <div className="grid gap-px border border-border bg-border sm:grid-cols-2 lg:grid-cols-4">
            {[
              { label: "Assigned leads", value: n(stats?.enquiriesAssigned), href: "/admin/enquiries" },
              { label: "Closed leads", value: n(stats?.enquiriesClosed), href: "/admin/enquiries" },
              { label: "Rejected listings", value: n(stats?.propertiesRejected), href: "/admin/properties?tab=rejected" },
              { label: "Contact messages", value: n(stats?.contactMessagesTotal), href: "/admin/contact-messages" },
            ].map((k) => (
              <Link key={k.label} href={k.href} className="group flex items-end justify-between bg-card px-6 py-5 transition-colors hover:bg-background">
                <div>
                  <div className="text-[10px] font-semibold uppercase tracking-[0.26em] text-muted-foreground">{k.label}</div>
                  <div className="mt-2 text-3xl font-light tabular-nums">{loading ? "—" : pad(k.value)}</div>
                </div>
                <ArrowRight className="size-4 text-gold opacity-0 transition-opacity group-hover:opacity-100" />
              </Link>
            ))}
          </div>

          {/* Rates */}
          {!loading && stats && (
            <div className="grid gap-8 sm:grid-cols-2">
              {[
                { label: "Approval rate", rate: approvalRate, note: `${n(stats.propertiesApproved)} of ${totalListings} listings` },
                { label: "Lead assignment rate", rate: assignRate, note: `${n(stats.enquiriesAssigned) + n(stats.enquiriesClosed)} of ${totalLeads} leads` },
              ].map((r) => (
                <div key={r.label}>
                  <div className="flex items-baseline justify-between">
                    <span className="text-[10px] font-semibold uppercase tracking-[0.26em] text-muted-foreground">{r.label}</span>
                    <span className="text-xs text-muted-foreground">{r.note}</span>
                  </div>
                  <div className="mt-2 text-4xl font-extralight tabular-nums">{r.rate}<span className="text-lg text-gold">%</span></div>
                  <div className="mt-3 h-px bg-border">
                    <div className="h-px bg-gold transition-all duration-1000" style={{ width: `${r.rate}%` }} />
                  </div>
                </div>
              ))}
            </div>
          )}

          <div className="grid gap-10 lg:grid-cols-2">
            {/* Pending approvals */}
            <div>
              <PanelLabel action={<Link href="/admin/properties" className="link-lux">View all</Link>}>
                Pending approvals{pendingProperties.length > 0 ? ` · ${pad(pendingProperties.length)}` : ""}
              </PanelLabel>
              {pendingProperties.length === 0 ? (
                <p className="py-10 text-center text-sm text-muted-foreground">No listings waiting. All caught up.</p>
              ) : (
                <ul>
                  {pendingProperties.map((p) => (
                    <li key={p.id}>
                      <Link href={`/admin/properties/${p.id}`} className="group flex items-center justify-between gap-4 border-b border-border py-4 transition-colors hover:bg-card">
                        <div className="min-w-0">
                          <div className="truncate text-[15px]">{p.title}</div>
                          <div className="mt-1 flex items-center gap-2 text-[10.5px] uppercase tracking-[0.18em] text-muted-foreground">
                            <span>{p.sellerName ?? "Unknown"}</span>
                            <span className="h-px w-3 bg-gold" />
                            <span>{p.locality ?? "—"}</span>
                            {p.propertyType && (<><span className="h-px w-3 bg-gold" /><span>{p.propertyType}</span></>)}
                          </div>
                        </div>
                        <ArrowRight className="size-4 shrink-0 text-gold transition-transform group-hover:translate-x-1" />
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {/* Recent enquiries */}
            <div>
              <PanelLabel action={<Link href="/admin/enquiries" className="link-lux">View all</Link>}>Recent enquiries</PanelLabel>
              {recentEnquiries.length === 0 ? (
                <p className="py-10 text-center text-sm text-muted-foreground">No enquiries yet.</p>
              ) : (
                <ul>
                  {recentEnquiries.map((e) => (
                    <li key={e.id} className="flex items-start gap-4 border-b border-border py-4">
                      <span className="mt-1 text-[11px] tabular-nums text-gold">#{e.id}</span>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-3">
                          <span className="truncate text-[15px]">{e.buyerName ?? "Anonymous"}</span>
                          <span className={cn("border px-1.5 py-px text-[9px] font-semibold uppercase tracking-[0.2em]",
                            e.status === "NEW" ? "border-gold/60 text-primary" : "border-border text-muted-foreground")}>
                            {(e.status ?? "NEW").toLowerCase()}
                          </span>
                        </div>
                        <p className="mt-1 truncate text-xs text-muted-foreground">{e.propertyTitle ?? "Property enquiry"}</p>
                        <div className="mt-1.5 flex flex-wrap items-center gap-4 text-[11px] text-muted-foreground">
                          {e.buyerPhone && <span className="flex items-center gap-1.5"><Phone className="size-3 text-gold" />{e.buyerPhone}</span>}
                          {e.buyerEmail && <span className="flex items-center gap-1.5"><Mail className="size-3 text-gold" />{e.buyerEmail}</span>}
                        </div>
                      </div>
                      <div className="shrink-0 text-[10.5px] uppercase tracking-[0.18em] text-muted-foreground">
                        {e.createdAt ? new Date(e.createdAt).toLocaleDateString("en-IN", { day: "2-digit", month: "short" }) : "—"}
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>

          {/* Quick actions */}
          <div>
            <PanelLabel>The house</PanelLabel>
            <div className="grid gap-px border border-border bg-border sm:grid-cols-2 lg:grid-cols-3">
              {[
                { href: "/admin/properties", label: "Properties", desc: "Approve, reject and review" },
                { href: "/admin/enquiries", label: "Leads", desc: "Pipeline, visits and follow-ups" },
                { href: "/admin/users", label: "Members", desc: "Buyers, owners and agents" },
                { href: "/admin/contact-messages", label: "Correspondence", desc: "Messages from the website" },
                { href: "/admin/locations", label: "Neighbourhoods", desc: "Localities and areas" },
                { href: "/admin/marketing", label: "Marketing", desc: "Banners and testimonials" },
              ].map((item, i) => (
                <Link key={item.href} href={item.href} className="group flex items-start gap-5 bg-card p-6 transition-colors hover:bg-background">
                  <span className="numeral w-8 text-lg">{["I", "II", "III", "IV", "V", "VI"][i]}</span>
                  <div className="flex-1">
                    <div className="text-lg font-light">{item.label}</div>
                    <div className="mt-1 text-xs text-muted-foreground">{item.desc}</div>
                    <span className="mt-4 block h-px w-6 bg-gold transition-all duration-500 group-hover:w-12" />
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
