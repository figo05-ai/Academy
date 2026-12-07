import type { NextConfig } from "next";
import path from "path";

const nextConfig: NextConfig = {
  // Production needs the traced node server and dependencies for a small immutable image.
  output: "standalone",
  poweredByHeader: false,
  // TypeScript checked separately with tsc --noEmit in CI.
  typescript: {
    ignoreBuildErrors: true,
  },
  distDir: process.env.NEXT_DIST_DIR || ".next",
  turbopack: {
    root: path.resolve(__dirname),
  },
  images: {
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
  async redirects() {
    // Legacy local-development course UUIDs that were previously hardcoded in
    // the static homepage cards. Production uses different UUIDs, so these
    // bookmarks are routed to the stable pathway pages instead of a 404 state.
    return [
      {
        source: "/single-course",
        has: [{ type: "query", key: "id", value: "b806ac83-fbea-4bc6-a936-4d6b1545a30f" }],
        destination: "/training/technical-office",
        permanent: false,
      },
      {
        source: "/single-course",
        has: [{ type: "query", key: "id", value: "ff718322-608c-435e-a050-2a49c1912712" }],
        destination: "/training/landscape",
        permanent: false,
      },
      {
        source: "/single-course",
        has: [{ type: "query", key: "id", value: "dbdb3b82-596c-4873-a203-5e4afc24c964" }],
        destination: "/training/irrigation",
        permanent: false,
      },
      {
        source: "/single-course",
        has: [{ type: "query", key: "id", value: "ace32a20-3171-4629-a5a0-27b89300d5bd" }],
        destination: "/training/irrigation",
        permanent: false,
      },
    ];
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
