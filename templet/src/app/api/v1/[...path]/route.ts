import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { normalizeApiError, normalizeNetworkError, translateKnownMessage } from "@/lib/messages";
import { expiredSessionCookieHeaders, SESSION_COOKIE_NAME } from "@/lib/auth-cookie";

const LARAVEL_API_URL = process.env.BACKEND_INTERNAL_URL
  ? `${process.env.BACKEND_INTERNAL_URL.replace(/\/+$/, "")}/api`
  : (process.env.LARAVEL_API_URL || "http://127.0.0.1:8000/api");

const SITE_HOST = (process.env.SITE_HOST || "landscape-tech-office.com").toLowerCase();
const UPLOAD_HOST = (process.env.UPLOAD_HOST || `upload.${SITE_HOST}`).toLowerCase();
const ALLOWED_UPLOAD_ORIGIN_HOSTS = new Set([
  SITE_HOST,
  `www.${SITE_HOST}`,
]);

function crossOriginAllowedOrigin(request: NextRequest): string | null {
  const origin = request.headers.get("origin");
  if (!origin) return null;

  try {
    const parsed = new URL(origin);
    if (parsed.protocol !== "https:" && process.env.NODE_ENV === "production") {
      return null;
    }
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
      return null;
    }

    const requestHost = (request.headers.get("host") || request.nextUrl.host)
      .split(":")[0]
      .toLowerCase();
    if (requestHost !== UPLOAD_HOST) return null;
    if (!ALLOWED_UPLOAD_ORIGIN_HOSTS.has(parsed.host.toLowerCase())) return null;
    return parsed.origin;
  } catch {
    return null;
  }
}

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
    if (originHost === host) return true;
  } catch {
    return false;
  }
  return crossOriginAllowedOrigin(request) !== null;
}

function withCors(request: NextRequest, response: NextResponse): NextResponse {
  const allowedOrigin = crossOriginAllowedOrigin(request);
  if (!allowedOrigin) return response;

  response.headers.set("Access-Control-Allow-Origin", allowedOrigin);
  response.headers.set("Access-Control-Allow-Credentials", "true");
  response.headers.append("Vary", "Origin");
  return response;
}

async function forwardRequest(
  request: NextRequest,
  params: { path: string[] },
  extraSetCookies: string[]
) {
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
    const rawToken = cookieStore.get(SESSION_COOKIE_NAME)?.value;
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
      // Configurable upload capacity ceiling; default matches PHP post_max_size (2100M).
      const contentLength = request.headers.get("content-length");
      const MAX_PAYLOAD_CEILING = process.env.MAX_UPLOAD_PAYLOAD_BYTES
        ? parseInt(process.env.MAX_UPLOAD_PAYLOAD_BYTES, 10)
        : 2100 * 1024 * 1024;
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
          // @ts-expect-error - Node.js fetch requires duplex: 'half' for streaming bodies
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
      // If token became invalid/revoked on server, clear the shared and legacy cookies.
      extraSetCookies.push(...expiredSessionCookieHeaders(request));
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

async function handleRequest(
  request: NextRequest,
  params: Promise<{ path: string[] }>
) {
  const resolved = await params;
  const extraSetCookies: string[] = [];
  const response = await forwardRequest(request, resolved, extraSetCookies);
  for (const header of extraSetCookies) {
    response.headers.append("Set-Cookie", header);
  }
  return withCors(request, response);
}

export async function GET(request: NextRequest, { params }: { params: Promise<{ path: string[] }> }) {
  return handleRequest(request, params);
}

export async function POST(request: NextRequest, { params }: { params: Promise<{ path: string[] }> }) {
  return handleRequest(request, params);
}

export async function PUT(request: NextRequest, { params }: { params: Promise<{ path: string[] }> }) {
  return handleRequest(request, params);
}

export async function DELETE(request: NextRequest, { params }: { params: Promise<{ path: string[] }> }) {
  return handleRequest(request, params);
}

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ path: string[] }> }) {
  return handleRequest(request, params);
}

export async function OPTIONS(request: NextRequest) {
  const headers: Record<string, string> = {
    Allow: "GET, HEAD, POST, PUT, PATCH, DELETE, OPTIONS",
  };
  const allowedOrigin = crossOriginAllowedOrigin(request);
  if (allowedOrigin) {
    headers["Access-Control-Allow-Origin"] = allowedOrigin;
    headers["Access-Control-Allow-Credentials"] = "true";
    headers["Access-Control-Allow-Methods"] = "GET, POST, PUT, PATCH, DELETE, OPTIONS";
    headers["Access-Control-Allow-Headers"] =
      request.headers.get("access-control-request-headers") || "Content-Type, Accept";
    headers["Access-Control-Max-Age"] = "600";
    headers.Vary = "Origin";
  }

  return new NextResponse(null, { status: 204, headers });
}
