import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { normalizeApiError, normalizeNetworkError } from "@/lib/messages";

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

    const body = await request.json();
    const { email, password } = body;

    const res = await fetch(`${LARAVEL_API_URL}/v1/auth/login`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify({ email, password }),
    });

    const data = await res.json();

    if (!res.ok) {
      const normalized = normalizeApiError(data, res.status);
      return NextResponse.json(
        {
          ok: false,
          message: normalized.message,
          errors: normalized.fieldErrors,
        },
        { status: res.status }
      );
    }

    // Set secure HTTP-only cookie with the token
    const cookieStore = await cookies();
    const isSecure = process.env.NODE_ENV === "production" || request.nextUrl.protocol === "https:";
    const sessionLifetimeSeconds = (Number(process.env.SESSION_LIFETIME_MINUTES) || 120) * 60;
    cookieStore.set("academy_session", data.token, {
      httpOnly: true,
      secure: isSecure,
      sameSite: "lax",
      path: "/",
      // Match the Laravel-issued browser token lifetime; never outlive the token.
      maxAge: sessionLifetimeSeconds,
    });

    return NextResponse.json({
      ok: true,
      user: data.user,
      message: "تم تسجيل الدخول بنجاح.",
    });
  } catch {
    const normalized = normalizeNetworkError();
    return NextResponse.json(
      { ok: false, message: normalized.message },
      { status: 500 }
    );
  }
}
