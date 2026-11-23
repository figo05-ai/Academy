import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";

const LARAVEL_API_URL = process.env.LARAVEL_API_URL || "http://127.0.0.1:8000/api";

async function forwardRequest(request: NextRequest, params: { path: string[] }) {
  try {
    const { path } = params;
    const subpath = path.join("/");
    const search = request.nextUrl.search;
    const targetUrl = `${LARAVEL_API_URL}/v1/${subpath}${search}`;

    const cookieStore = await cookies();
    const rawToken = cookieStore.get("academy_session")?.value;
    const token = rawToken ? decodeURIComponent(rawToken) : undefined;

    const headers: Record<string, string> = {
      Accept: "application/json",
    };

    const contentType = request.headers.get("content-type");
    if (contentType) {
      headers["Content-Type"] = contentType;
    }

    if (token) {
      headers["Authorization"] = `Bearer ${token}`;
    }

    const options: RequestInit = {
      method: request.method,
      headers,
    };

    if (["POST", "PUT", "PATCH", "DELETE"].includes(request.method)) {
      const bodyText = await request.text();
      if (bodyText) {
        options.body = bodyText;
      }
    }

    const res = await fetch(targetUrl, {
      ...options,
      cache: "no-store",
    });

    const responseContentType = res.headers.get("content-type") || "";
    let data: any = null;
    if (responseContentType.includes("application/json")) {
      data = await res.json();
    } else {
      data = await res.text();
    }

    if (res.status === 401 && token) {
      // If token became invalid/revoked on server, clear cookie
      cookieStore.delete("academy_session");
    }

    return NextResponse.json(data, {
      status: res.status,
    });
  } catch (error: any) {
    return NextResponse.json(
      { message: error?.message || "فشل الاتصال بخادم الأكاديمية." },
      { status: 502 }
    );
  }
}

export async function GET(request: NextRequest, { params }: { params: Promise<{ path: string[] }> }) {
  const resolved = await params;
  return forwardRequest(request, resolved);
}

export async function POST(request: NextRequest, { params }: { params: Promise<{ path: string[] }> }) {
  const resolved = await params;
  return forwardRequest(request, resolved);
}

export async function PUT(request: NextRequest, { params }: { params: Promise<{ path: string[] }> }) {
  const resolved = await params;
  return forwardRequest(request, resolved);
}

export async function DELETE(request: NextRequest, { params }: { params: Promise<{ path: string[] }> }) {
  const resolved = await params;
  return forwardRequest(request, resolved);
}

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ path: string[] }> }) {
  const resolved = await params;
  return forwardRequest(request, resolved);
}
