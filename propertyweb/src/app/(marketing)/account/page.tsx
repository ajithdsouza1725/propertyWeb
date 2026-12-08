"use client";

import { PageIntro } from "@/components/site/page-intro";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState, useSyncExternalStore } from "react";
import { PublicPropertyCard, type PublicPropertySummary } from "@/components/property/public-property-card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { apiFetch, getApiErrorMessage } from "@/lib/api";

import type { PageResponse } from "@/lib/page-response";
import { Heart, MessageSquare, Bell, BellRing, UserRound } from "lucide-react";
import { AccountSettings } from "@/components/account/account-settings";
import { SavedSearches } from "@/components/account/saved-searches";
import { formatCalendarDate, formatDateTime } from "@/lib/format";
import { useAuth, useHydrated } from "@/lib/use-access-token";

function AccountSkeleton() {
  return (
    <div className="animate-pulse">
      <div className="-mt-24 bg-ink pt-24">
        <div className="mx-auto max-w-7xl px-6 pb-20 pt-16 lg:px-10 lg:pb-28 lg:pt-24">
          <div className="h-2.5 w-40 bg-gold/25" />
          <div className="mt-8 h-14 w-[min(28rem,80%)] bg-ivory/10" />
          <div className="mt-6 h-3 w-72 max-w-full bg-ivory/10" />
        </div>
      </div>
    <div className="mx-auto max-w-5xl px-6 py-14 lg:px-10">
      <div className="h-10 w-full max-w-md bg-muted" />
      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {[1, 2, 3].map((i) => (
          <div key={i} className="h-40 border bg-muted/40" />
        ))}
      </div>
    </div>
    </div>
  );
}

type BuyerEnquiry = {
  id: number;
  propertyId?: number | null;
  propertyTitle?: string | null;
  propertySlug?: string | null;
  stage?: string | null;
  status?: string | null;
  message?: string | null;
  visitDate?: string | null;
  visitSlot?: string | null;
  createdAt?: string | null;
};

type BuyerNotification = {
  id: number;
  title?: string | null;
  message?: string | null;
  read?: boolean;
  createdAt?: string | null;
};

const ACCOUNT_TABS = ["saved", "searches", "enquiries", "notifications", "profile"];
const noopSubscribe = () => () => {};
function readUrlTab(): string | null {
  const t = new URLSearchParams(window.location.search).get("tab");
  return t && ACCOUNT_TABS.includes(t) ? t : null;
}

type AccountData =
  | {
      role: string | null;
      saved: PublicPropertySummary[];
      enquiries: BuyerEnquiry[];
      notifications: BuyerNotification[];
    }
  | { error: string };

/** Role + saved homes, enquiries and notifications. Never throws: failures come back as `error`. */
async function fetchAccount(token: string): Promise<AccountData> {
  try {
    const [me, sRes, eRes, nRes] = await Promise.all([
      apiFetch<{ role: string }>("/api/auth/me", { token }),
      apiFetch<PageResponse<PublicPropertySummary>>("/api/account/saved?page=0&size=24", { token }),
      apiFetch<PageResponse<BuyerEnquiry>>("/api/account/enquiries?page=0&size=24", { token }),
      apiFetch<PageResponse<BuyerNotification>>("/api/account/notifications?page=0&size=30", { token }),
    ]);
    const role = me.role?.toLowerCase() ?? null;
    if (role !== "buyer") return { role, saved: [], enquiries: [], notifications: [] };
    return {
      role,
      saved: sRes.content ?? [],
      enquiries: eRes.content ?? [],
      notifications: nRes.content ?? [],
    };
  } catch (e: unknown) {
    return { error: getApiErrorMessage(e, "Could not load your account.") };
  }
}

/** What the buyer sees for each stage of our sales pipeline. */
function buyerStage(stage?: string | null, status?: string | null): string {
  switch ((stage ?? "").toUpperCase()) {
    case "CONTACTED":
      return "We have been in touch";
    case "VISIT_SCHEDULED":
      return "Visit booked";
    case "NEGOTIATION":
      return "In discussion";
    case "WON":
      return "Closed · thank you";
    case "LOST":
      return "Closed";
    default:
      return String(status ?? "").toUpperCase() === "CLOSED" ? "Closed" : "Received · we will call you";
  }
}

export default function BuyerAccountPage() {
  const hydrated = useHydrated();
  const { user: authUser, loading: authLoading } = useAuth();
  const token = authUser ? "cookie" : null;
  const router = useRouter();
  const [role, setRole] = useState<string | null>(null);
  const [saved, setSaved] = useState<PublicPropertySummary[]>([]);
  const [enquiries, setEnquiries] = useState<BuyerEnquiry[]>([]);
  const [notifications, setNotifications] = useState<BuyerNotification[]>([]);
  const [error, setError] = useState<string | null>(null);
  // Loading = signed in and this session's data hasn't finished loading, or a manual reload is running.
  const loadKey = String(token);
  const [loadedKey, setLoadedKey] = useState<string | null>(null);
  const [reloading, setReloading] = useState(false);
  const loading = !!token && (loadedKey !== loadKey || reloading);
  // ?tab= picks the initial tab (read on the client only); the user's choice wins afterwards.
  const urlTab = useSyncExternalStore(noopSubscribe, readUrlTab, () => null);
  const [chosenTab, setTab] = useState<string | null>(null);
  const tab = chosenTab ?? urlTab ?? "saved";

  // Hard gate: buyer account is login-only. Unauthenticated visitors bounce to /login;
  // sellers/admins bounce to their own portal so nobody lingers on the wrong page.
  // IMPORTANT: wait for auth to finish loading before redirecting — otherwise
  // the null-while-loading state causes a false redirect to /login.
  useEffect(() => {
    if (!hydrated || authLoading) return;
    if (!token) {
      router.replace("/login");
      return;
    }
    if (role && role !== "buyer") {
      router.replace(role === "admin" ? "/admin" : role === "sales" ? "/sales" : "/seller");
    }
  }, [hydrated, authLoading, token, role, router]);

  const applyAccount = useCallback((r: AccountData) => {
    if ("error" in r) {
      setError(r.error);
      return;
    }
    setRole(r.role);
    setSaved(r.saved);
    setEnquiries(r.enquiries);
    setNotifications(r.notifications);
  }, []);

  /** Manual reload (e.g. after marking a notification read). */
  const load = useCallback(async () => {
    if (!token) {
      setRole(null);
      setSaved([]);
      setEnquiries([]);
      setNotifications([]);
      return;
    }
    setReloading(true);
    setError(null);
    applyAccount(await fetchAccount(token));
    setReloading(false);
  }, [token, applyAccount]);

  useEffect(() => {
    if (!token) return;
    void fetchAccount(token).then((r) => {
      applyAccount(r);
      setLoadedKey(loadKey);
    });
  }, [token, loadKey, applyAccount]);

  // While hydrating / redirecting, show a lightweight placeholder so no protected
  // content flashes before the redirect effect runs.
  if (!hydrated || authLoading || !token || (role && role !== "buyer")) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center px-4 text-sm text-muted-foreground">
        <div className="flex items-center gap-2">
          <span className="size-3 animate-pulse rounded-full bg-primary/40" />
          Checking your session…
        </div>
      </div>
    );
  }

  if (loading) {
    return <AccountSkeleton />;
  }

  return (
    <div className="min-h-screen bg-background">
      <PageIntro
        watermark="Private"
        eyebrow="Your account"
        title="Private"
        accent="client room"
        lead="Saved homes, saved searches with alerts, enquiries you have sent and their progress, and notifications."
      />
    <div className="mx-auto max-w-5xl px-6 py-14 lg:px-10">

      {error ? (
        <div className="mt-4 rounded-xl border border-destructive/30 bg-destructive/5 p-3 text-sm">{error}</div>
      ) : null}

      <Tabs value={tab} onValueChange={setTab} className="mt-8">
        <TabsList className="grid w-full max-w-2xl grid-cols-5">
          <TabsTrigger value="saved" className="gap-1">
            <Heart className="size-3.5" />
            Saved
          </TabsTrigger>
          <TabsTrigger value="searches" className="gap-1">
            <BellRing className="size-3.5" />
            Searches
          </TabsTrigger>
          <TabsTrigger value="enquiries" className="gap-1">
            <MessageSquare className="size-3.5" />
            Enquiries
          </TabsTrigger>
          <TabsTrigger value="notifications" className="gap-1">
            <Bell className="size-3.5" />
            Alerts
          </TabsTrigger>
          <TabsTrigger value="profile" className="gap-1">
            <UserRound className="size-3.5" />
            Profile
          </TabsTrigger>
        </TabsList>

        <TabsContent value="saved" className="mt-6">
          {saved.length ? (
            <div className="grid gap-4 sm:grid-cols-2">
              {saved.map((p) => (
                <PublicPropertyCard key={p.id} property={p} />
              ))}
            </div>
          ) : (
            <Card className="border-muted/60">
              <CardContent className="p-8 text-center text-sm text-muted-foreground">
                No saved listings yet. Tap “Save” on a property you like.
              </CardContent>
            </Card>
          )}
        </TabsContent>

        <TabsContent value="searches" className="mt-6">
          <SavedSearches token={token} />
        </TabsContent>

        <TabsContent value="enquiries" className="mt-6 space-y-3">
          {enquiries.length ? (
            enquiries.map((e) => (
              <Card key={e.id} className="border-muted/60">
                <CardHeader className="pb-2">
                  <CardTitle className="text-base">
                    {e.propertyTitle ?? `Property #${e.propertyId}`}
                  </CardTitle>
                  <div className="flex flex-wrap gap-2 text-xs text-muted-foreground">
                    <Badge variant="outline">{buyerStage(e.stage, e.status)}</Badge>
                    <span>Sent {formatDateTime(e.createdAt)}</span>
                  </div>
                  {e.visitDate && e.stage !== "LOST" && e.stage !== "WON" ? (
                    <div className="mt-1 text-xs font-medium text-primary">
                      Site visit: {formatCalendarDate(e.visitDate, { weekday: true })}
                      {e.visitSlot ? ` · ${e.visitSlot}` : ""}
                    </div>
                  ) : null}
                </CardHeader>
                <CardContent className="text-sm">
                  {e.message ? <p className="text-muted-foreground">{e.message}</p> : null}
                  <Button variant="link" className="mt-2 h-auto px-0" asChild>
                    <Link href={e.propertySlug ? `/property/${e.propertySlug}` : "/listings"}>
                      View property
                    </Link>
                  </Button>
                </CardContent>
              </Card>
            ))
          ) : (
            <Card className="border-muted/60">
              <CardContent className="p-8 text-center text-sm text-muted-foreground">
                You haven’t sent any enquiries while signed in. Submit one from a listing page.
              </CardContent>
            </Card>
          )}
        </TabsContent>

        <TabsContent value="notifications" className="mt-6 space-y-2">
          {notifications.length ? (
            notifications.map((n) => (
              <Card key={n.id} className={n.read ? "border-muted/60 opacity-70" : "border-muted/60"}>
                <CardContent className="p-4 text-sm">
                  <div className="font-medium">{n.title}</div>
                  <div className="mt-1 text-muted-foreground">{n.message}</div>
                  <div className="mt-2 text-xs text-muted-foreground">
                    {formatDateTime(n.createdAt, "")}
                  </div>
                  {!n.read ? (
                    <Button
                      variant="outline"
                      size="sm"
                      className="mt-3"
                      onClick={async () => {
                        if (!token) return;
                        await apiFetch(`/api/account/notifications/${n.id}/read`, { token, method: "POST" });
                        load();
                      }}
                    >
                      Mark read
                    </Button>
                  ) : null}
                </CardContent>
              </Card>
            ))
          ) : (
            <Card className="border-muted/60">
              <CardContent className="p-8 text-center text-sm text-muted-foreground">
                No notifications yet.
              </CardContent>
            </Card>
          )}
        </TabsContent>

        <TabsContent value="profile" className="mt-6">
          <AccountSettings />
        </TabsContent>
      </Tabs>
    </div>
    </div>
  );
}
