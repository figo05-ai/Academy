import type { MetadataRoute } from "next";
import { getAllInstructorSlugs } from "@/data/instructors";
import { getAllToolSlugs } from "@/data/tools";
import { SITE_URL } from "@/lib/site";

type SitemapEntry = MetadataRoute.Sitemap[number];

const STATIC_PUBLIC_ROUTES: Array<{
  path: string;
  changeFrequency: NonNullable<SitemapEntry["changeFrequency"]>;
  priority: number;
}> = [
  { path: "/", changeFrequency: "weekly", priority: 1 },
  { path: "/training", changeFrequency: "weekly", priority: 0.9 },
  { path: "/training/landscape", changeFrequency: "weekly", priority: 0.8 },
  { path: "/training/technical-office", changeFrequency: "weekly", priority: 0.8 },
  { path: "/training/irrigation", changeFrequency: "weekly", priority: 0.8 },
  { path: "/course-list", changeFrequency: "weekly", priority: 0.8 },
  { path: "/tools", changeFrequency: "weekly", priority: 0.8 },
  { path: "/about", changeFrequency: "monthly", priority: 0.7 },
  { path: "/volunteer", changeFrequency: "weekly", priority: 0.7 },
  { path: "/gallery", changeFrequency: "weekly", priority: 0.6 },
  { path: "/portfolio", changeFrequency: "monthly", priority: 0.6 },
  { path: "/designs/irrigation", changeFrequency: "monthly", priority: 0.5 },
  { path: "/contact", changeFrequency: "monthly", priority: 0.5 },
];

function absoluteUrl(path: string): string {
  return path === "/" ? SITE_URL : `${SITE_URL}${path}`;
}

export default function sitemap(): MetadataRoute.Sitemap {
  const staticRoutes: MetadataRoute.Sitemap = STATIC_PUBLIC_ROUTES.map((route) => ({
    url: absoluteUrl(route.path),
    changeFrequency: route.changeFrequency,
    priority: route.priority,
  }));

  const instructorRoutes: MetadataRoute.Sitemap = getAllInstructorSlugs().map((slug) => ({
    url: absoluteUrl(`/instructors/${encodeURIComponent(slug)}`),
    changeFrequency: "monthly",
    priority: 0.7,
  }));

  const toolRoutes: MetadataRoute.Sitemap = getAllToolSlugs().map((slug) => ({
    url: absoluteUrl(`/tools/${encodeURIComponent(slug)}`),
    changeFrequency: "monthly",
    priority: 0.6,
  }));

  return [...staticRoutes, ...instructorRoutes, ...toolRoutes];
}
