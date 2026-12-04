import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { normalizeApiError, normalizeNetworkError, translateKnownMessage } from "@/lib/messages";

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

async function forwardRequest(request: NextRequest, params: { path: string[] }) {
  try {
    // CSRF / Origin protection on mutations
    if (["POST", "PUT", "PATCH", "DELETE"].includes(request.method)) {
      if (!isOriginAllowed(request)) {
        return NextResponse.json(
          { message: "طلب غير مصرح به (فشل التحقق من أمان المصدر CSRF)." },
          { status: 403 }
        );
      }
    }

    const { path } = params;
    const subpath = path.join("/");
    const search = request.nextUrl.search;
    const targetUrl = `${LARAVEL_API_URL}/v1/${subpath}${search}`;

    const cookieStore = await cookies();
    const rawToken = cookieStore.get("academy_session")?.value;
    const cookieToken = rawToken ? decodeURIComponent(rawToken) : undefined;

    // Plugin clients authenticate with their own scoped Sanctum Bearer token.
    // Browser requests continue to use the HttpOnly BFF cookie exclusively.
    const clientAuthorization = request.headers.get("authorization");
    const suppliedBearer = clientAuthorization?.match(/^Bearer\s+(.+)$/i)?.[1];
    const isPluginRoute = /^(maxtree|sketchup|autocad)\/license\/status$/.test(subpath)
      || /^(maxtree|sketchup|autocad)\/auth\/logout$/.test(subpath);
    const token = isPluginRoute && suppliedBearer ? suppliedBearer : cookieToken;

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

    // Preserve reverse-proxy context so secure-cookie and HTTPS-only plugin
    // endpoints can validate the original client scheme accurately.
    const forwardedProto = request.headers.get("x-forwarded-proto")
      || request.nextUrl.protocol.replace(/:$/, "");
    if (forwardedProto) headers["X-Forwarded-Proto"] = forwardedProto;
    const forwardedFor = request.headers.get("x-forwarded-for");
    if (forwardedFor) headers["X-Forwarded-For"] = forwardedFor;
    const forwardedHost = request.headers.get("x-forwarded-host") || request.headers.get("host");
    if (forwardedHost) headers["X-Forwarded-Host"] = forwardedHost;

    const options: RequestInit = {
      method: request.method,
      headers,
    };

    if (["POST", "PUT", "PATCH", "DELETE"].includes(request.method)) {
      // Configurable upload capacity ceiling (defaults to 500MB to support variable round image requirements at 20MB per file)
      const contentLength = request.headers.get("content-length");
      const MAX_PAYLOAD_CEILING = process.env.MAX_UPLOAD_PAYLOAD_BYTES
        ? parseInt(process.env.MAX_UPLOAD_PAYLOAD_BYTES, 10)
        : 500 * 1024 * 1024;
      if (contentLength && parseInt(contentLength, 10) > MAX_PAYLOAD_CEILING) {
        return NextResponse.json(
          { message: "حجم الطلب الإجمالي يتجاوز الحد الأقصى المسموح به لخادم الرفع." },
          { status: 413 }
        );
      }

      if (contentType && contentType.includes("multipart/form-data")) {
        const parsedLen = contentLength ? parseInt(contentLength, 10) : 0;
        if (parsedLen > 50 * 1024 * 1024 && request.body) {
          options.body = request.body;
          // @ts-ignore - Node.js fetch requires duplex: 'half' for streaming bodies
          options.duplex = "half";
        } else {
          const arrayBuf = await request.arrayBuffer();
          options.body = Buffer.from(arrayBuf);
        }
      } else {
        const bodyText = await request.text();
        if (bodyText) {
          options.body = bodyText;
        }
      }
    }

    const res = await fetch(targetUrl, {
      ...options,
      cache: "no-store",
    });

    if (res.status === 401 && token) {
      // If token became invalid/revoked on server, clear cookie
      cookieStore.delete("academy_session");
    }

    const responseContentType = res.headers.get("content-type") || "";
    if (responseContentType.includes("application/json")) {
      const data = await res.json();
      if (!res.ok && data && typeof data === "object" && !Array.isArray(data)) {
        const normalized = normalizeApiError(data, res.status);
        return NextResponse.json(
          {
            ...data,
            message: normalized.message,
            errors: Object.keys(normalized.fieldErrors).length
              ? normalized.fieldErrors
              : (data as Record<string, unknown>).errors,
          },
          { status: res.status }
        );
      }

      if (res.ok && data && typeof data === "object" && !Array.isArray(data)) {
        const translated = translateKnownMessage((data as Record<string, unknown>).message);
        if (translated) {
          return NextResponse.json({ ...data, message: translated }, { status: res.status });
        }
      }
      return NextResponse.json(data, {
        status: res.status,
      });
    }

    // Forward non-JSON (binary images, PDFs, plain text)
    const arrayBuffer = await res.arrayBuffer();
    const responseHeaders = new Headers();
    if (responseContentType) {
      responseHeaders.set("Content-Type", responseContentType);
    }
    const contentDisposition = res.headers.get("content-disposition");
    if (contentDisposition) {
      responseHeaders.set("Content-Disposition", contentDisposition);
    }

    return new NextResponse(arrayBuffer, {
      status: res.status,
      headers: responseHeaders,
    });
  } catch {
    const normalized = normalizeNetworkError();
    return NextResponse.json(
      { message: normalized.message },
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
