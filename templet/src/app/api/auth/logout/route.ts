import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { normalizeNetworkError } from "@/lib/messages";
import { expiredSessionCookieHeaders, SESSION_COOKIE_NAME } from "@/lib/auth-cookie";

const LARAVEL_API_URL = process.env.BACKEND_INTERNAL_URL
  ? `${process.env.BACKEND_INTERNAL_URL.replace(/\/+$/, "")}/api`
  : (process.env.LARAVEL_API_URL || "http://127.0.0.1:8000/api");

function isOriginAllowed(request: NextRequest): boolean {
  const origin = request.headers.get("origin");
  if (!origin) {
    const referer = request.headers.get("referer");
    if (referer) {
      try {
        const refHost = new URL(referer).host;
        const host = request.headers.get("host");
        return refHost === host;
      } catch {
        return false;
      }
    }
    return true;
  }
  try {
    const originHost = new URL(origin).host;
    const host = request.headers.get("host");
    return originHost === host;
  } catch {
    return false;
  }
}

export async function POST(request: NextRequest) {
  try {
    if (!isOriginAllowed(request)) {
      return NextResponse.json(
        { ok: false, message: "طلب غير مصرح به (فشل التحقق من أمان المصدر CSRF)." },
        { status: 403 }
      );
    }

    const cookieStore = await cookies();
    const rawToken = cookieStore.get(SESSION_COOKIE_NAME)?.value;
    const token = rawToken ? decodeURIComponent(rawToken) : undefined;

    if (token) {
      try {
        await fetch(`${LARAVEL_API_URL}/v1/auth/logout`, {
          method: "POST",
          headers: {
            Authorization: `Bearer ${token}`,
            Accept: "application/json",
          },
        });
      } catch {
        // Continue clearing cookie even if backend network call failed
      }
    }

    // Always clear both the shared domain cookie and any legacy host-only cookie.
    const response = NextResponse.json({
      ok: true,
      message: "تم تسجيل الخروج بنجاح.",
    });
    for (const header of expiredSessionCookieHeaders(request)) {
      response.headers.append("Set-Cookie", header);
    }
    return response;
  } catch {
    const normalized = normalizeNetworkError();
    return NextResponse.json(
      { ok: false, message: normalized.message },
      { status: 500 }
    );
  }
}
