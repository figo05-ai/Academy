import type { NextConfig } from "next";
import path from "path";

const nextConfig: NextConfig = {
  // Do not advertise the framework version.
  poweredByHeader: false,
  // TypeScript is verified separately with `tsc --noEmit`; the sandbox's
  // subprocess stdout is empty, which breaks Next's internal CLI type check.
  typescript: {
    ignoreBuildErrors: true,
  },
  // Allow the local dev server to keep its compiler cache off slow/network
  // filesystems (the project lives on a FUSE mount here). Production builds
  // keep the default `.next` directory.
  distDir: process.env.NEXT_DIST_DIR || ".next",
  turbopack: {
    root: path.resolve(__dirname),
  },
  images: {
    // next/image rejects qualities that are not explicitly allowed in Next 16.
    qualities: [75, 85, 90],
  },
  async headers() {
    const headers = [
      { key: "X-Content-Type-Options", value: "nosniff" },
      { key: "X-Frame-Options", value: "SAMEORIGIN" },
      { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
      { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
      { key: "Content-Security-Policy", value: "frame-ancestors 'self'; object-src 'none'; base-uri 'self'" },
      { key: "X-Permitted-Cross-Domain-Policies", value: "none" },
    ];
    if (process.env.NODE_ENV === "production") {
      headers.push({ key: "Strict-Transport-Security", value: "max-age=31536000; includeSubDomains" });
    }
    return [{ source: "/:path*", headers }];
  },
  async rewrites() {
    const backendUrl = process.env.BACKEND_INTERNAL_URL || "http://127.0.0.1:8000";
    return [
      {
        source: "/storage/:path*",
        destination: `${backendUrl}/storage/:path*`,
      },
    ];
  },
};

export default nextConfig;
