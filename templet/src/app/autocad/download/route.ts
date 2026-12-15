import { NextRequest, NextResponse } from "next/server";

const BACKEND_URL = (
  process.env.BACKEND_INTERNAL_URL ||
  process.env.LARAVEL_API_URL ||
  "http://127.0.0.1:8000"
).replace(/\/+$/, "");

export const dynamic = "force-dynamic";

function publicOrigin(request: NextRequest): string {
  const forwardedHost = request.headers.get("x-forwarded-host") || request.headers.get("host");
  if (!forwardedHost) return request.nextUrl.origin;
  const forwardedProto =
    request.headers.get("x-forwarded-proto")?.split(",")[0]?.trim() ||
    request.nextUrl.protocol.replace(/:$/, "");
  return `${forwardedProto}://${forwardedHost}`;
}

export async function GET(request: NextRequest) {
  let target = "/tools/autocad";

  try {
    const res = await fetch(`${BACKEND_URL}/api/v1/tools/autocad`, {
      cache: "no-store",
      headers: { Accept: "application/json" },
    });
    if (res.ok) {
      const data = (await res.json()) as { tool?: { downloadUrl?: string | null } };
      const downloadUrl = data.tool?.downloadUrl;
      if (typeof downloadUrl === "string" && downloadUrl.startsWith("/")) {
        target = downloadUrl;
      }
    }
  } catch {
    // Fall back to the tool page when the backend is temporarily unavailable.
  }

  const response = NextResponse.redirect(new URL(target, publicOrigin(request)), 302);
  response.headers.set("Cache-Control", "no-store");
  return response;
}
