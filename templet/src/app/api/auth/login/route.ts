import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";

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
      return NextResponse.json(
        {
          ok: false,
          message: data?.message || "البريد الإلكتروني أو كلمة المرور غير صحيحة.",
          errors: data?.errors,
        },
        { status: res.status }
      );
    }

    // Set secure HTTP-only cookie with the token
    const cookieStore = await cookies();
    const isSecure = process.env.NODE_ENV === "production" || request.nextUrl.protocol === "https:";
    cookieStore.set("academy_session", data.token, {
      httpOnly: true,
      secure: isSecure,
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 30, // 30 days
    });

    return NextResponse.json({
      ok: true,
      user: data.user,
      message: "تم تسجيل الدخول بنجاح.",
    });
  } catch (error: any) {
    return NextResponse.json(
      { ok: false, message: error?.message || "حدث خطأ أثناء تسجيل الدخول." },
      { status: 500 }
    );
  }
}
