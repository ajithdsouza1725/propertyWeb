import { cookies } from "next/headers";
import { NextRequest, NextResponse } from "next/server";
import { forwardedIpHeaders } from "@/lib/forward-ip";

const API_BASE = process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:8080";
const ALLOWED_PREFIX = /^\/api\/(public|account|seller|sales|admin|auth)\//;

/**
 * Generic backend proxy. Client-side fetch calls to `/api/backend/...`
 * are forwarded to Spring Boot with the httpOnly cookie's JWT as
 * a Bearer token. Handles GET, POST, PUT, DELETE with JSON or multipart.
 */
async function proxy(
  request: NextRequest,
  { params }: { params: Promise<{ path: string[] }> }
) {
  const { path } = await params;
  // path array already contains "api/..." from the client URL
  // e.g. /api/backend/api/seller/uploads → path = ["api","seller","uploads"]
  const backendPath = `/${path.join("/")}`;
  // Only forward the API areas the site uses. Anything else (e.g. /actuator) is not reachable
  // through the browser-facing proxy, and ".." segments are refused outright.
  if (!ALLOWED_PREFIX.test(backendPath) || path.some((seg) => seg === ".." || seg === ".")) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }
  const url = new URL(request.url);
  const query = url.search; // includes leading ?

  const cookieStore = await cookies();
  const token = cookieStore.get("mh_token")?.value;

  const headers: Record<string, string> = { ...forwardedIpHeaders(request) };
  if (token) headers["Authorization"] = `Bearer ${token}`;

  // Forward content-type unchanged. For uploads it carries the multipart boundary, which the
  // server needs to find the file part (dropping it made every photo upload fail).
  const contentType = request.headers.get("content-type");
  if (contentType) headers["Content-Type"] = contentType;

  // Build body: raw bytes for uploads, text for JSON.
  let body: BodyInit | undefined;
  if (request.method !== "GET" && request.method !== "HEAD") {
    body = contentType?.includes("multipart") ? await request.arrayBuffer() : await request.text();
  }

  try {
    const res = await fetch(`${API_BASE}${backendPath}${query}`, {
      method: request.method,
      headers,
      body,
      cache: "no-store",
    });

    // Stream response back
    const resHeaders = new Headers();
    const resContentType = res.headers.get("content-type");
    if (resContentType) resHeaders.set("content-type", resContentType);

    return new NextResponse(res.body, {
      status: res.status,
      headers: resHeaders,
    });
  } catch {
    return NextResponse.json(
      { error: "Backend unavailable" },
      { status: 502 }
    );
  }
}

export const GET = proxy;
export const POST = proxy;
export const PUT = proxy;
export const DELETE = proxy;
export const PATCH = proxy;
