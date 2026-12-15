import type { NextRequest } from "next/server";

export const SESSION_COOKIE_NAME = "academy_session";

const SHARED_COOKIE_ROOT = "landscape-tech-office.com";

interface SessionCookieAttributes {
  maxAge?: number;
  expires?: Date;
  domain?: string;
}

function requestHost(request: NextRequest): string {
  return (request.headers.get("host") || request.nextUrl.host)
    .split(":")[0]
    .trim()
    .toLowerCase();
}

/**
 * Share the first-party session cookie with the direct-upload subdomain in
 * production. Other hosts (local development, legacy domains) keep a
 * host-only cookie.
 */
export function sessionCookieDomain(request: NextRequest): string | undefined {
  const configured = process.env.SESSION_COOKIE_DOMAIN?.trim();
  if (configured) return configured;

  const host = requestHost(request);
  if (host === SHARED_COOKIE_ROOT || host.endsWith(`.${SHARED_COOKIE_ROOT}`)) {
    return `.${SHARED_COOKIE_ROOT}`;
  }
  return undefined;
}

function isSecureRequest(request: NextRequest): boolean {
  if (process.env.NODE_ENV === "production") return true;
  const forwardedProto = request.headers.get("x-forwarded-proto");
  if (forwardedProto) return forwardedProto.split(",")[0].trim() === "https";
  return request.nextUrl.protocol === "https:";
}

function serializeSessionCookie(
  value: string,
  request: NextRequest,
  attributes: SessionCookieAttributes
): string {
  const parts = [
    `${SESSION_COOKIE_NAME}=${encodeURIComponent(value)}`,
    "Path=/",
    "HttpOnly",
    "SameSite=Lax",
  ];
  if (isSecureRequest(request)) parts.push("Secure");
  if (attributes.maxAge !== undefined) parts.push(`Max-Age=${attributes.maxAge}`);
  if (attributes.expires) parts.push(`Expires=${attributes.expires.toUTCString()}`);
  if (attributes.domain) parts.push(`Domain=${attributes.domain}`);
  return parts.join("; ");
}

/**
 * Build the Set-Cookie headers for a successful login/registration.
 * When moving to the shared domain cookie, also expire any legacy host-only
 * cookie with the same name so the browser never sends two session values.
 */
export function sessionCookieHeaders(
  request: NextRequest,
  token: string,
  maxAge: number
): string[] {
  const domain = sessionCookieDomain(request);
  if (!domain) {
    return [serializeSessionCookie(token, request, { maxAge })];
  }

  const expired = { maxAge: 0, expires: new Date(0) };
  return [
    serializeSessionCookie("", request, expired),
    serializeSessionCookie(token, request, { maxAge, domain }),
  ];
}

/** Build the Set-Cookie headers that clear both shared and legacy cookies. */
export function expiredSessionCookieHeaders(request: NextRequest): string[] {
  const expired = { maxAge: 0, expires: new Date(0) };
  const headers = [serializeSessionCookie("", request, expired)];
  const domain = sessionCookieDomain(request);
  if (domain) {
    headers.push(serializeSessionCookie("", request, { ...expired, domain }));
  }
  return headers;
}
