"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { useAuth, useHydrated } from "@/lib/use-access-token";

/**
 * Gates every /seller/* panel page. Unauthenticated visitors go to /login.
 * Buyers and admins are redirected to their own portals.
 */
export function SellerGuard({ children }: { children: React.ReactNode }) {
  const hydrated = useHydrated();
  const { user, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!hydrated || loading) return;
    if (!user) {
      router.replace(`/login?redirect=${encodeURIComponent(window.location.pathname)}`);
      return;
    }
    const role = (user.role ?? "").toLowerCase();
    if (role === "admin") {
      router.replace("/admin");
    } else if (role === "sales") {
      router.replace("/sales");
    } else if (role === "buyer") {
      // Buyers see an explanation below instead of a silent bounce.
    } else if (role !== "owner" && role !== "agent") {
      router.replace("/login");
    }
  }, [hydrated, user, loading, router]);

  const role = (user?.role ?? "").toLowerCase();
  if (!loading && user && (role === "owner" || role === "agent")) {
    return <>{children}</>;
  }

  if (!loading && user && role === "buyer") {
    return (
      <div className="mx-auto flex min-h-[60vh] max-w-md flex-col items-center justify-center gap-3 px-4 text-center">
        <h1 className="text-xl font-semibold">Listing a property needs a seller account</h1>
        <p className="text-sm text-muted-foreground">
          You are signed in as a buyer. Sign out and create an owner or agent account to post listings
          and receive enquiries. Your buyer account and saved properties stay as they are.
        </p>
        <div className="mt-2 flex gap-2">
          <Link href="/signup?type=seller" className="rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground">
            Create seller account
          </Link>
          <Link href="/account" className="rounded-lg border px-4 py-2 text-sm font-semibold">
            Back to my account
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-[60vh] items-center justify-center px-4 text-sm text-muted-foreground">
      <div className="flex items-center gap-2">
        <span className="size-3 animate-pulse rounded-full bg-primary/40" />
        Verifying seller access…
      </div>
    </div>
  );
}
