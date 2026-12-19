import type { Metadata } from "next";
import {
  SITE_DEFAULT_DESCRIPTION,
  SITE_LOGO_HEIGHT,
  SITE_LOGO_PATH,
  SITE_LOGO_WIDTH,
  SITE_NAME_AR,
  absoluteUrl,
} from "./site";

const DEFAULT_OG_IMAGE = SITE_LOGO_PATH;

export function truncateSeoText(value: string, maxLength = 158): string {
  const normalized = value.replace(/\s+/g, " ").trim();
  if (normalized.length <= maxLength) return normalized;

  const cut = normalized.slice(0, maxLength - 1);
  const lastSpace = cut.lastIndexOf(" ");
  const trimmed = (
    lastSpace > Math.floor(maxLength * 0.6) ? cut.slice(0, lastSpace) : cut
  ).trim();

  return `${trimmed}…`;
}

export interface PageMetadataOptions {
  title: string;
  description?: string;
  path?: string;
  image?: string;
  imageAlt?: string;
  type?: "website" | "profile" | "article";
  keywords?: string[];
  absoluteTitle?: boolean;
  noIndex?: boolean;
}

export function createPageMetadata({
  title,
  description = SITE_DEFAULT_DESCRIPTION,
  path,
  image = DEFAULT_OG_IMAGE,
  imageAlt,
  type = "website",
  keywords,
  absoluteTitle = false,
  noIndex = false,
}: PageMetadataOptions): Metadata {
  const metaDescription = truncateSeoText(description);
  const fullTitle = absoluteTitle ? title : `${title} | ${SITE_NAME_AR}`;
  const canonicalUrl = path ? absoluteUrl(path) : undefined;
  const imageUrl = absoluteUrl(image);
  const isDefaultImage = image === DEFAULT_OG_IMAGE;

  return {
    title: absoluteTitle ? { absolute: title } : title,
    description: metaDescription,
    keywords,
    alternates: canonicalUrl ? { canonical: canonicalUrl } : undefined,
    openGraph: {
      title: fullTitle,
      description: metaDescription,
      siteName: SITE_NAME_AR,
      locale: "ar_EG",
      type,
      url: canonicalUrl,
      images: [
        {
          url: imageUrl,
          alt: imageAlt ?? title,
          ...(isDefaultImage
            ? { width: SITE_LOGO_WIDTH, height: SITE_LOGO_HEIGHT }
            : {}),
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: fullTitle,
      description: metaDescription,
      images: [imageUrl],
    },
    ...(noIndex ? { robots: { index: false, follow: true } } : {}),
  };
}
