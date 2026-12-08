"use client";

import Link from "next/link";
import { Fragment, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { formatCompactINR, formatDate } from "@/lib/format";
import { apiFetch, getApiErrorMessage } from "@/lib/api";
import { PriceCheck } from "@/components/seller/price-check";
import { availabilityLabel } from "@/lib/listing-media";

import type { PageResponse } from "@/lib/page-response";
import { useAccessToken } from "@/lib/use-access-token";

type SellerProperty = {
  id: number;
  title?: string | null;
  slug?: string | null;
  locality?: string | null;
  purpose?: string | null;
  price?: number | null;
  approvalStatus?: string | null;
  listingStatus?: string | null;
  rejectionReason?: string | null;
  expiresAt?: string | null;
  listingCode?: string | null;
  availableFrom?: string | null;
  isVerified?: boolean;
};

const DAY = 86_400_000;

type SellerPropertyPage = { rows: SellerProperty[]; totalPages: number; totalElements: number };

/** One page of results. Never throws: failures come back as an empty page. */
async function fetchSellerProperties(token: string, page: number, debouncedQ: string): Promise<SellerPropertyPage> {
  try {
    const qs = new URLSearchParams();
    qs.set("page", String(page));
    qs.set("size", "12");
    if (debouncedQ) qs.set("q", debouncedQ);
    const res = await apiFetch<PageResponse<SellerProperty>>(`/api/seller/properties?${qs.toString()}`, { token });
    return { rows: res.content ?? [], totalPages: res.totalPages, totalElements: res.totalElements };
  } catch {
    return { rows: [], totalPages: 0, totalElements: 0 };
  }
}

export default function SellerPropertiesPage() {
  const searchParams = useSearchParams();
  const [rows, setRows] = useState<SellerProperty[]>([]);
  // Search box starts from ?q= and follows it when the URL changes.
  const [q, setQ] = useState(() => searchParams.get("q") ?? "");
  const [debouncedQ, setDebouncedQ] = useState(() => (searchParams.get("q") ?? "").trim());
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [totalElements, setTotalElements] = useState(0);
  const token = useAccessToken();
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [resubmittingId, setResubmittingId] = useState<number | null>(null);
  const [extendingId, setExtendingId] = useState<number | null>(null);
  const [rowMsg, setRowMsg] = useState<{ id: number; text: string } | null>(null);
  const [priceCheckId, setPriceCheckId] = useState<number | null>(null);
  // Fixed when the page opens; only used to decide whether a listing is close to expiry.
  const [openedAt] = useState(() => Date.now());

  // Follow ?q= when the URL changes (adjusting state during render).
  const [prevSearchParams, setPrevSearchParams] = useState(searchParams);
  if (prevSearchParams !== searchParams) {
    setPrevSearchParams(searchParams);
    const fromUrl = searchParams.get("q") ?? "";
    setQ(fromUrl);
    setDebouncedQ(fromUrl.trim());
  }

  useEffect(() => {
    const t = setTimeout(() => setDebouncedQ(q.trim()), 350);
    return () => clearTimeout(t);
  }, [q]);

  // Back to the first page when the search changes.
  const [prevDebouncedQ, setPrevDebouncedQ] = useState(debouncedQ);
  if (prevDebouncedQ !== debouncedQ) {
    setPrevDebouncedQ(debouncedQ);
    setPage(0);
  }

  // Loading = this token/page/search hasn't finished loading yet, or a manual reload is running.
  const loadKey = `${token}|${page}|${debouncedQ}`;
  const [loadedKey, setLoadedKey] = useState<string | null>(null);
  const [reloading, setReloading] = useState(false);
  const loading = loadedKey !== loadKey || reloading;

  /** Manual reload after an action on a row. */
  const load = async () => {
    if (!token) {
      setRows([]);
      setTotalPages(0);
      setTotalElements(0);
      return;
    }
    setReloading(true);
    const r = await fetchSellerProperties(token, page, debouncedQ);
    setRows(r.rows);
    setTotalPages(r.totalPages);
    setTotalElements(r.totalElements);
    setReloading(false);
  };

  useEffect(() => {
    if (!token) return;
    void fetchSellerProperties(token, page, debouncedQ).then((r) => {
      setRows(r.rows);
      setTotalPages(r.totalPages);
      setTotalElements(r.totalElements);
      setLoadedKey(loadKey);
    });
  }, [token, page, debouncedQ, loadKey]);

  const pageLabel = useMemo(() => {
    if (totalElements === 0) return loading ? "Loading…" : "0 listings";
    const size = 12;
    const start = page * size + 1;
    const end = Math.min((page + 1) * size, totalElements);
    return `${totalElements} listings · ${start}–${end}`;
  }, [totalElements, page, loading]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">My properties</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Properties you post go for admin approval first.
          </p>
        </div>
        <Button asChild>
          <Link href="/seller/properties/new">Add Property</Link>
        </Button>
      </div>

      <Card className="border-muted/60">
        <CardContent className="p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="max-w-sm flex-1">
              <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search title or code (RR-…)" />
            </div>
            <div className="text-sm text-muted-foreground">{pageLabel}</div>
          </div>

          <div className="mt-4 overflow-hidden rounded-xl border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Title</TableHead>
                  <TableHead>Purpose</TableHead>
                  <TableHead>Locality</TableHead>
                  <TableHead>Approval</TableHead>
                  <TableHead className="text-right">Price</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {!token ? (
                  <TableRow>
                    <TableCell colSpan={6} className="py-10 text-center text-sm text-muted-foreground">
                      Please <Link className="font-medium text-foreground hover:underline" href="/seller/login">login</Link> to see your properties.
                    </TableCell>
                  </TableRow>
                ) : rows.length === 0 && !loading ? (
                  <TableRow>
                    <TableCell colSpan={6} className="py-10 text-center text-sm text-muted-foreground">
                      No properties yet.
                    </TableCell>
                  </TableRow>
                ) : loading ? (
                  <TableRow>
                    <TableCell colSpan={6} className="py-10 text-center text-sm text-muted-foreground">
                      Loading…
                    </TableCell>
                  </TableRow>
                ) : (
                  rows.map((p) => {
                    const approved = String(p.approvalStatus ?? "").toLowerCase() === "approved";
                    const availability =
                      String(p.purpose ?? "").toLowerCase() === "rent" ? availabilityLabel(p.availableFrom) : null;
                    return (
                      <Fragment key={p.id}>
                      <TableRow>
                        <TableCell className="font-medium">
                          {p.title}
                          {(p.listingCode || p.isVerified || availability) && (
                            <div className="mt-0.5 flex flex-wrap items-center gap-2 text-[11px] font-normal text-muted-foreground">
                              {p.listingCode && <span className="font-mono tracking-wide">{p.listingCode}</span>}
                              {p.isVerified && <span className="text-primary">Verified</span>}
                              {availability && <span>{availability}</span>}
                            </div>
                          )}
                        </TableCell>
                        <TableCell className="capitalize text-muted-foreground">
                          {(p.purpose ?? "").toLowerCase()}
                        </TableCell>
                        <TableCell className="text-muted-foreground">{p.locality ?? "—"}</TableCell>
                        <TableCell>
                          <Badge
                            variant={
                              p.approvalStatus === "approved"
                                ? "secondary"
                                : p.approvalStatus === "rejected"
                                  ? "outline"
                                  : "default"
                            }
                          >
                            {String(p.approvalStatus ?? "pending").toLowerCase() === "approved"
                              ? "Approved"
                              : String(p.approvalStatus ?? "pending").toLowerCase() === "rejected"
                                ? "Rejected"
                                : "Pending"}
                          </Badge>
                          {String(p.listingStatus ?? "").toLowerCase() === "expired" ? (
                            <div className="mt-1 text-xs font-medium text-rose-600">Expired: not shown on the site</div>
                          ) : approved && p.expiresAt ? (
                            <div
                              className={`mt-1 text-xs ${
                                new Date(p.expiresAt).getTime() - openedAt < 14 * DAY ? "font-medium text-amber-700" : "text-muted-foreground"
                              }`}
                            >
                              Live until {formatDate(p.expiresAt)}
                            </div>
                          ) : null}
                          {rowMsg?.id === p.id && <div className="mt-1 text-xs">{rowMsg.text}</div>}
                          {p.approvalStatus === "rejected" && p.rejectionReason ? (
                            <div className="mt-1 line-clamp-2 text-xs text-muted-foreground">
                              {p.rejectionReason}
                            </div>
                          ) : null}
                        </TableCell>
                        <TableCell className="text-right">{formatCompactINR(Number(p.price ?? 0))}</TableCell>
                        <TableCell className="text-right">
                          <div className="flex justify-end gap-2">
                            <Button
                              variant="ghost"
                              size="sm"
                              aria-expanded={priceCheckId === p.id}
                              onClick={() => setPriceCheckId((cur) => (cur === p.id ? null : p.id))}
                            >
                              {priceCheckId === p.id ? "Hide price check" : "Price check"}
                            </Button>
                            <Button variant="secondary" size="sm" asChild>
                              <Link
                                href={
                                  approved ? `/property/${p.slug}` : `/seller/properties/${p.id}/edit`
                                }
                              >
                                {approved ? "View" : "Preview"}
                              </Link>
                            </Button>
                            {approved ? (
                              <Button variant="outline" size="sm" disabled title="Approved listings cannot be edited">
                                Edit
                              </Button>
                            ) : (
                              <Button variant="outline" size="sm" asChild>
                                <Link href={`/seller/properties/${p.id}/edit`}>Edit</Link>
                              </Button>
                            )}
                            {approved &&
                            String(p.listingStatus ?? "").toLowerCase() === "active" &&
                            p.expiresAt &&
                            new Date(p.expiresAt).getTime() - openedAt < 14 * DAY ? (
                              <Button
                                size="sm"
                                disabled={extendingId === p.id}
                                onClick={async () => {
                                  if (!token) return;
                                  setExtendingId(p.id);
                                  try {
                                    await apiFetch(`/api/seller/properties/${p.id}/still-available`, { token, method: "POST" });
                                    setRowMsg({ id: p.id, text: "Thanks. Kept live for 90 more days." });
                                    await load();
                                  } catch (e) {
                                    setRowMsg({ id: p.id, text: getApiErrorMessage(e, "Could not extend this listing.") });
                                  } finally {
                                    setExtendingId(null);
                                  }
                                }}
                              >
                                {extendingId === p.id ? "Saving…" : "Still available"}
                              </Button>
                            ) : null}
                            {String(p.listingStatus ?? "").toLowerCase() === "expired" ? (
                              <Button
                                size="sm"
                                disabled={extendingId === p.id}
                                onClick={async () => {
                                  if (!token) return;
                                  setExtendingId(p.id);
                                  try {
                                    await apiFetch(`/api/seller/properties/${p.id}/renew`, { token, method: "POST" });
                                    setRowMsg({ id: p.id, text: "Sent for re-approval. It goes live once our team checks it." });
                                    await load();
                                  } catch (e) {
                                    setRowMsg({ id: p.id, text: getApiErrorMessage(e, "Could not renew this listing.") });
                                  } finally {
                                    setExtendingId(null);
                                  }
                                }}
                              >
                                {extendingId === p.id ? "Renewing…" : "Renew"}
                              </Button>
                            ) : null}
                            {String(p.approvalStatus ?? "").toLowerCase() === "rejected" ? (
                              <Button
                                variant="secondary"
                                size="sm"
                                disabled={resubmittingId === p.id}
                                onClick={async () => {
                                  if (!token) return;
                                  setResubmittingId(p.id);
                                  try {
                                    await apiFetch(`/api/seller/properties/${p.id}/resubmit`, {
                                      token,
                                      method: "POST",
                                    });
                                    await load();
                                  } finally {
                                    setResubmittingId(null);
                                  }
                                }}
                              >
                                {resubmittingId === p.id ? "Resubmitting…" : "Resubmit"}
                              </Button>
                            ) : null}
                            <Button
                              variant="outline"
                              size="sm"
                              disabled={deletingId === p.id}
                              onClick={async () => {
                                if (!token) return;
                                const ok = window.confirm("Delete this listing? It will be removed from the site. Enquiries you already received are kept.");
                                if (!ok) return;
                                setDeletingId(p.id);
                                try {
                                  await apiFetch(`/api/seller/properties/${p.id}`, { token, method: "DELETE" });
                                  await load();
                                } finally {
                                  setDeletingId(null);
                                }
                              }}
                            >
                              {deletingId === p.id ? "Deleting…" : "Delete"}
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                      {priceCheckId === p.id && (
                        <TableRow className="bg-muted/20 hover:bg-muted/20">
                          <TableCell colSpan={6} className="whitespace-normal px-5">
                            <div className="max-w-2xl">
                              <div className="eyebrow">Price check</div>
                              <PriceCheck propertyId={p.id} token={token} locality={p.locality} />
                            </div>
                          </TableCell>
                        </TableRow>
                      )}
                      </Fragment>
                    );
                  })
                )}
              </TableBody>
            </Table>
          </div>

          {totalPages > 1 ? (
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
              <div className="text-sm text-muted-foreground">
                Page {page + 1} of {totalPages}
              </div>
              <div className="flex gap-2">
                <Button variant="outline" size="sm" disabled={page <= 0} onClick={() => setPage((x) => Math.max(0, x - 1))}>
                  Previous
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={page >= totalPages - 1}
                  onClick={() => setPage((x) => x + 1)}
                >
                  Next
                </Button>
              </div>
            </div>
          ) : null}
        </CardContent>
      </Card>
    </div>
  );
}
