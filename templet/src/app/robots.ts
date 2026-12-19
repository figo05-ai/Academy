import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site";

const PRIVATE_PATHS = [
  "/admin/",
  "/api/",
  "/user/",
  "/signin",
  "/signup",
  "/forgot-password",
  "/invitation/",
  "/certificates/claim",
  "/certificates/verify/",
  "/autocad/authorize",
  "/autocad/approved",
  "/autocad/download",
  "/sketchup/authorize",
  "/sketchup/approved",
  "/sketchup/download",
  "/maxtree/download",
  "/tools/*/authorize",
  "/tools/*/activation",
  "/tools/*/authorized",
];

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: PRIVATE_PATHS,
    },
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
