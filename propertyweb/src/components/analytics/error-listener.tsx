"use client";

import { useEffect } from "react";
import { reportError } from "@/lib/report-error";

/** Reports uncaught errors and rejected promises from this site's own scripts (not browser extensions). */
export function ErrorListener() {
  useEffect(() => {
    const ownScript = (file?: string) => !file || file.startsWith(window.location.origin);
    const onError = (ev: ErrorEvent) => {
      if (!ownScript(ev.filename)) return;
      if (/ResizeObserver loop|Script error\.?$/.test(ev.message)) return; // harmless browser noise
      reportError(ev.error ?? ev.message);
    };
    const onRejection = (ev: PromiseRejectionEvent) => {
      const r = ev.reason;
      if (r instanceof Error && (r.name === "AbortError" || /Failed to fetch|NetworkError|Load failed/.test(r.message))) return;
      if (r instanceof Error && r.stack && !r.stack.includes(window.location.origin)) return;
      reportError(r);
    };
    window.addEventListener("error", onError);
    window.addEventListener("unhandledrejection", onRejection);
    return () => {
      window.removeEventListener("error", onError);
      window.removeEventListener("unhandledrejection", onRejection);
    };
  }, []);
  return null;
}
