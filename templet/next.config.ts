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
    const privateNoIndexPaths = [
      "/admin/:path*",
      "/user/:path*",
      "/api/:path*",
      "/signin",
      "/signup",
      "/forgot-password",
      "/invitation/:path*",
      "/certificates/claim",
      "/autocad/authorize",
      "/autocad/approved",
      "/autocad/download",
      "/sketchup/authorize",
      "/sketchup/approved",
      "/sketchup/download",
      "/maxtree/download",
      "/tools/:slug/authorize",
      "/tools/:slug/activation",
      "/tools/:slug/authorized",
    ];
    return [
      { source: "/:path*", headers },
      ...privateNoIndexPaths.map((source) => ({
        source,
        headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow, noarchive" }],
      })),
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
