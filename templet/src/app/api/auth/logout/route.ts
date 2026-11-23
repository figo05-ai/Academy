import { NextResponse } from "next/server";
import { cookies } from "next/headers";

const LARAVEL_API_URL = process.env.LARAVEL_API_URL || "http://127.0.0.1:8000/api";

export async function POST() {
  try {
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

    // Always clear the session cookie
    cookieStore.delete("academy_session");

    return NextResponse.json({
      ok: true,
      message: "تم تسجيل الخروج بنجاح.",
    });
  } catch (error: any) {
    return NextResponse.json(
      { ok: false, message: error?.message || "حدث خطأ أثناء تسجيل الخروج." },
      { status: 500 }
    );
  }
}
