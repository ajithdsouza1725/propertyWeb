"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { useAuth, useHydrated } from "@/lib/use-access-token";

/** Gates /sales/*: sales staff (and admins, to preview) only. Others go to their own panel. */
export function SalesGuard({ children }: { children: React.ReactNode }) {
  const hydrated = useHydrated();
  const { user, loading } = useAuth();
  const router = useRouter();
  const role = (user?.role ?? "").toLowerCase();

  useEffect(() => {
    if (!hydrated || loading) return;
    if (!user) {
      router.replace(`/login?redirect=${encodeURIComponent(window.location.pathname)}`);
      return;
    }
    if (role === "buyer") router.replace("/account");
    else if (role === "owner" || role === "agent") router.replace("/seller");
    else if (role !== "sales" && role !== "admin") router.replace("/login");
  }, [hydrated, user, loading, role, router]);

  if (!loading && user && (role === "sales" || role === "admin")) return <>{children}</>;

  return (
    <div className="flex min-h-[60vh] items-center justify-center px-4 text-sm text-muted-foreground">
      <div className="flex items-center gap-2">
        <span className="size-3 animate-pulse rounded-full bg-primary/40" />
        Checking sales access…
      </div>
    </div>
  );
}
