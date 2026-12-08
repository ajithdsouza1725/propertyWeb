/**
 * The Spring API rate-limits by client IP. Browser calls reach it through our Next.js
 * server, so without this header every visitor would share the Next server's IP and one
 * busy visitor could lock everyone out. In production the hosting proxy (Vercel, nginx,
 * Cloudflare) sets x-forwarded-for / x-real-ip, which we pass through.
 */
export function forwardedIpHeaders(request: Request): Record<string, string> {
  const xff = request.headers.get("x-forwarded-for");
  const real = request.headers.get("x-real-ip");
  const ip = (xff?.split(",")[0] ?? real ?? "").trim();
  return ip ? { "X-Forwarded-For": ip } : {};
}
