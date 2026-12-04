import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { normalizeNetworkError } from "@/lib/messages";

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
    const rawToken = cookieStore.get("academy_session")?.value;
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

    // Always clear the session cookie across all paths
    cookieStore.set("academy_session", "", {
      path: "/",
      maxAge: 0,
      expires: new Date(0),
      httpOnly: true,
      sameSite: "lax",
    });
    cookieStore.delete("academy_session");

    return NextResponse.json({
      ok: true,
      message: "تم تسجيل الخروج بنجاح.",
    });
  } catch {
    const normalized = normalizeNetworkError();
    return NextResponse.json(
      { ok: false, message: normalized.message },
      { status: 500 }
    );
  }
}
