import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { forwardedIpHeaders } from "@/lib/forward-ip";

const API_BASE = process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:8080";

/** Decode JWT payload without verification (verification is on Spring Boot). */
function decodeJwtPayload(token: string): Record<string, unknown> | null {
  try {
    const parts = token.split(".");
    if (parts.length !== 3) return null;
    return JSON.parse(Buffer.from(parts[1], "base64url").toString("utf-8"));
  } catch {
    return null;
  }
}

/**
 * WhatsApp code sign-in. Forwards {phone, code, fullName?} to Spring Boot and, on success,
 * sets the same httpOnly `mh_token` cookie as the password login route.
 * An unknown number comes back as 404 {needsName: true} so the page can ask for a name.
 */
export async function POST(request: Request) {
  try {
    const body = await request.json();
    const res = await fetch(`${API_BASE}/api/auth/otp/verify`, {
      method: "POST",
      headers: { "Content-Type": "application/json", ...forwardedIpHeaders(request) },
      body: JSON.stringify({
        phone: typeof body?.phone === "string" ? body.phone : "",
        code: typeof body?.code === "string" ? body.code : "",
        fullName: typeof body?.fullName === "string" && body.fullName.trim() ? body.fullName : undefined,
      }),
    });

    if (!res.ok) {
      let message = "Could not verify the code.";
      let needsName = false;
      try {
        const err = await res.json();
        if (err?.message) message = String(err.message);
        needsName = err?.needsName === true;
      } catch {
        // ignore
      }
      return NextResponse.json({ error: message, needsName }, { status: res.status });
    }

    const data = await res.json();
    const token = typeof data.accessToken === "string" ? data.accessToken : null;
    if (!token) {
      return NextResponse.json({ error: "No token in response" }, { status: 500 });
    }
    const role = (decodeJwtPayload(token)?.role as string) ?? "buyer";

    // Same cookie options as /api/auth/login.
    const cookieStore = await cookies();
    cookieStore.set("mh_token", token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "strict",
      maxAge: 60 * 60 * 24 * 7, // 7 days
      path: "/",
    });

    return NextResponse.json({ success: true, role });
  } catch {
    return NextResponse.json({ error: "Sign-in failed. Please try again." }, { status: 500 });
  }
}
