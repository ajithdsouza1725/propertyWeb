"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { PanelHero, PanelLabel, greeting } from "@/components/app/panel-hero";
import { formatCompactINR } from "@/lib/format";
import { apiFetch } from "@/lib/api";
import { PriceCheck } from "@/components/seller/price-check";

import { useAccessToken, useAuth } from "@/lib/use-access-token";

type SellerPropertyRow = {
  id: number;
  title?: string | null;
  purpose?: string | null;
  price?: number | null;
  approvalStatus?: string | null;
  listingStatus?: string | null;
  locality?: string | null;
  listingCode?: string | null;
};

type SellerLeadRow = {
  id: number;
  propertyTitle?: string | null;
  status?: string | null;
  createdAt?: string | null;
};

export default function SellerDashboardPage() {
  const token = useAccessToken();
  const { user: me } = useAuth();
  const [propsRows, setPropsRows] = useState<SellerPropertyRow[]>([]);
  const [leadRows, setLeadRows] = useState<SellerLeadRow[]>([]);
  const [loading, setLoading] = useState(true);

  // Reset when the session changes (adjusting state during render instead of in the effect).
  const [prevToken, setPrevToken] = useState(token);
  if (prevToken !== token) {
    setPrevToken(token);
    setPropsRows([]);
    setLeadRows([]);
    setLoading(Boolean(token));
  }

  useEffect(() => {
    let mounted = true;
    if (!token) return;
    Promise.allSettled([
      apiFetch<{ content: SellerPropertyRow[] }>("/api/seller/properties?page=0&size=100", { token }),
      apiFetch<{ content: SellerLeadRow[] }>("/api/seller/enquiries?page=0&size=100", { token }),
    ])
      .then((r) => {
        if (!mounted) return;
        setPropsRows(r[0].status === "fulfilled" ? r[0].value.content ?? [] : []);
        setLeadRows(r[1].status === "fulfilled" ? r[1].value.content ?? [] : []);
      })
      .finally(() => {
        if (!mounted) return;
        setLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, [token]);

  const stats = useMemo(() => {
    const total = propsRows.length;
    const pending = propsRows.filter((p) => String(p.approvalStatus ?? "").toLowerCase() === "pending").length;
    const approved = propsRows.filter((p) => String(p.approvalStatus ?? "").toLowerCase() === "approved").length;
    const leads = leadRows.length;
    return { total, approved, pending, leads };
  }, [propsRows, leadRows]);

  const recent = useMemo(() => propsRows.slice(0, 5), [propsRows]);
  const recentLeads = useMemo(() => leadRows.slice(0, 5), [leadRows]);
  // Price check covers live listings first (they are what buyers compare against), up to 4.
  const priceCheckRows = useMemo(
    () =>
      propsRows
        .filter(
          (p) =>
            String(p.approvalStatus ?? "").toLowerCase() === "approved" &&
            String(p.listingStatus ?? "active").toLowerCase() === "active",
        )
        .slice(0, 4),
    [propsRows],
  );

  const pad = (v: number) => String(v).padStart(2, "0");
  const fig = (v: number) => (token ? (loading ? "—" : pad(v)) : "00");
  const statusTone = (st: string) =>
    st === "approved" ? "border-gold/60 text-primary" : st === "rejected" ? "border-destructive/40 text-destructive" : "border-border text-muted-foreground";

  return (
    <div className="space-y-10">
      <PanelHero
        eyebrow={greeting(typeof me?.fullName === "string" ? me.fullName : null)}
        title="Your"
        accent="portfolio"
        lead="Listings, approvals and the buyers asking about them — in one place."
        loading={loading && Boolean(token)}
        actions={
          <>
            <Link href="/seller/properties/new" className="btn-lux border-ivory bg-ivory text-ink hover:border-gold hover:bg-gold hover:text-ink">
              List a property
            </Link>
            <Link href="/seller/enquiries" className="btn-lux-outline text-ivory">Enquiries</Link>
          </>
        }
        kpis={[
          { label: "Listings", value: fig(stats.total), note: "In your portfolio", href: "/seller/properties" },
          { label: "Live", value: fig(stats.approved), note: "Visible to buyers", href: "/seller/properties" },
          { label: "In review", value: fig(stats.pending), note: stats.pending ? "Usually within a day" : "Nothing pending", href: "/seller/properties" },
          { label: "Leads", value: fig(stats.leads), note: "Assigned to you", href: "/seller/enquiries" },
        ]}
      />

      {!token && (
        <div className="border border-gold/40 bg-card p-6 text-sm">
          Please <Link className="link-lux" href="/login">sign in</Link> to see your portfolio.
        </div>
      )}

      <div className="grid gap-10 lg:grid-cols-2">
        <div>
          <PanelLabel action={<Link href="/seller/properties" className="link-lux">View all</Link>}>Recent listings</PanelLabel>
          {token && loading ? (
            <p className="py-10 text-center text-sm text-muted-foreground">Loading…</p>
          ) : recent.length === 0 ? (
            <div className="border border-dashed border-gold/40 px-6 py-12 text-center">
              <p className="text-xl font-light">Your first listing awaits</p>
              <p className="mx-auto mt-2 max-w-xs text-sm text-muted-foreground">Listing is free. Our team reviews it and it goes live, usually within a day.</p>
              <Link href="/seller/properties/new" className="link-lux mt-6 inline-block">Begin listing</Link>
            </div>
          ) : (
            <ul>
              {recent.map((p) => {
                const st = String(p.approvalStatus ?? "pending").toLowerCase();
                return (
                  <li key={p.id}>
                    <Link href={`/seller/properties/${p.id}/edit`} className="group flex items-center justify-between gap-4 border-b border-border py-4 transition-colors hover:bg-card">
                      <div className="min-w-0">
                        <div className="truncate text-[15px]">{p.title ?? `#${p.id}`}</div>
                        {p.listingCode && <div className="mt-0.5 font-mono text-[10.5px] tracking-[0.08em] text-muted-foreground">{p.listingCode}</div>}
                        <div className="mt-1 flex items-center gap-2 text-[10.5px] uppercase tracking-[0.18em] text-muted-foreground">
                          <span>{String(p.purpose ?? "").toLowerCase() === "rent" ? "To let" : "For sale"}</span>
                          <span className={`border px-1.5 py-px text-[9px] font-semibold tracking-[0.2em] ${statusTone(st)}`}>{st}</span>
                        </div>
                      </div>
                      <span className="shrink-0 text-lg font-light tabular-nums">{formatCompactINR(Number(p.price ?? 0))}</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        <div>
          <PanelLabel action={<Link href="/seller/enquiries" className="link-lux">View all</Link>}>Recent enquiries</PanelLabel>
          {token && loading ? (
            <p className="py-10 text-center text-sm text-muted-foreground">Loading…</p>
          ) : recentLeads.length === 0 ? (
            <div className="border border-dashed border-border px-6 py-12 text-center">
              <p className="text-xl font-light">No enquiries yet</p>
              <p className="mx-auto mt-2 max-w-xs text-sm text-muted-foreground">When a buyer asks about one of your properties, our team passes the lead to you here.</p>
            </div>
          ) : (
            <ul>
              {recentLeads.map((e) => (
                <li key={e.id} className="flex items-start gap-4 border-b border-border py-4">
                  <span className="mt-1 text-[11px] tabular-nums text-gold">#{e.id}</span>
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-[15px]">{e.propertyTitle ?? "Property enquiry"}</div>
                    <span className="mt-1.5 inline-block border border-border px-1.5 py-px text-[9px] font-semibold uppercase tracking-[0.2em] text-muted-foreground">
                      {String(e.status ?? "new")}
                    </span>
                  </div>
                  <span className="shrink-0 text-[10.5px] uppercase tracking-[0.18em] text-muted-foreground">
                    {e.createdAt ? new Date(e.createdAt).toLocaleDateString("en-IN", { day: "2-digit", month: "short" }) : "—"}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      {token && !loading && priceCheckRows.length > 0 && (
        <div>
          <PanelLabel action={<Link href="/seller/properties" className="link-lux">All listings</Link>}>Price check</PanelLabel>
          <p className="-mt-1 mb-4 max-w-2xl text-sm text-muted-foreground">
            How your asking price compares with similar live listings on RohanReality. A guide from asking prices, not a valuation.
          </p>
          <ul className="grid gap-x-10 lg:grid-cols-2">
            {priceCheckRows.map((p) => (
              <li key={p.id} className="border-b border-border py-4">
                <div className="flex items-baseline justify-between gap-4">
                  <span className="truncate text-[15px]">{p.title ?? `#${p.id}`}</span>
                  <span className="shrink-0 text-sm font-light tabular-nums">{formatCompactINR(Number(p.price ?? 0))}</span>
                </div>
                <PriceCheck propertyId={p.id} token={token} locality={p.locality} compact />
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
