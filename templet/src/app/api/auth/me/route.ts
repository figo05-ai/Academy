import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { normalizeNetworkError } from "@/lib/messages";

const LARAVEL_API_URL = process.env.BACKEND_INTERNAL_URL
  ? `${process.env.BACKEND_INTERNAL_URL.replace(/\/+$/, "")}/api`
  : (process.env.LARAVEL_API_URL || "http://127.0.0.1:8000/api");

export async function GET() {
  try {
    const cookieStore = await cookies();
    const rawToken = cookieStore.get("academy_session")?.value;
    const token = rawToken ? decodeURIComponent(rawToken) : undefined;

    if (!token) {
      return NextResponse.json({ ok: false, user: null }, { status: 401 });
    }

    const res = await fetch(`${LARAVEL_API_URL}/v1/auth/me`, {
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: "application/json",
      },
      cache: "no-store",
    });

    if (!res.ok) {
      cookieStore.delete("academy_session");
      return NextResponse.json({ ok: false, user: null }, { status: 401 });
    }

    const data = await res.json();
    return NextResponse.json({
      ok: true,
      user: data.user,
    });
  } catch {
    const normalized = normalizeNetworkError();
    return NextResponse.json(
      { ok: false, user: null, message: normalized.message },
      { status: 500 }
    );
  }
}
