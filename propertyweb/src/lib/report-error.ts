/**
 * Sends a browser crash to the API so it shows on the admin "Site errors" page.
 * Fire-and-forget: never throws, never retries, and sends the same error at most once per page load.
 */
const sent = new Set<string>();
const MAX_PER_PAGE = 10;

export function reportError(error: unknown, extra?: { digest?: string }) {
  if (typeof window === "undefined") return;
  try {
    const e = error instanceof Error ? error : new Error(typeof error === "string" ? error : JSON.stringify(error));
    const key = `${e.message}\n${(e.stack ?? "").split("\n")[1] ?? ""}`;
    if (sent.has(key) || sent.size >= MAX_PER_PAGE) return;
    sent.add(key);
    const body = JSON.stringify({
      message: e.message.slice(0, 1000),
      stack: (e.stack ?? "").slice(0, 8000),
      url: window.location.pathname + window.location.search,
      digest: extra?.digest,
    });
    void fetch("/api/backend/api/public/client-errors", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body,
      keepalive: true,
    }).catch(() => {});
  } catch {
    // Reporting must never cause another error.
  }
}
