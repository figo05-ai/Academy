import fs from "fs";
import path from "path";
import type { Metadata } from "next";
import { createPageMetadata } from "@/lib/seo";
import PortfolioClient from "@/components/portfolio/PortfolioClient";
import type { PortfolioImageItem } from "@/components/portfolio/PortfolioLightbox";

export const metadata: Metadata = createPageMetadata({
  title: "سابقة أعمالنا",
  description:
    "اكتشف سابقة أعمال المكتب الفني لأعمال اللآندسكيب (Landscape Technical Office) في تصميم اللآندسكيب وشبكات الري وتصميم المساحات الخارجية.",
  path: "/portfolio",
  keywords: [
    "سابقة أعمال المكتب الفني",
    "Landscape Technical Office Portfolio",
    "تصميم اللآندسكيب",
    "تصميم شبكات الري",
    "Landscape Design Projects",
  ],
});

const SUPPORTED_EXTENSIONS = new Set([".webp", ".png", ".jpg", ".jpeg", ".avif", ".gif"]);

function discoverImages(folderName: string): PortfolioImageItem[] {
  const dir = path.join(process.cwd(), "public", "images", folderName);
  if (!fs.existsSync(dir)) return [];

  const files = fs
    .readdirSync(dir, { withFileTypes: true })
    .filter((entry) => entry.isFile() && SUPPORTED_EXTENSIONS.has(path.extname(entry.name).toLowerCase()))
    .map((entry) => entry.name)
    .sort((a, b) => a.localeCompare(b, undefined, { numeric: true, sensitivity: "base" }));

  return files.map((filename) => ({
    src: `/images/${folderName}/${encodeURIComponent(filename)}`,
    filename,
  }));
}

export default function PortfolioPage() {
  const landscapeImages = discoverImages("projects");
  const irrigationImages = discoverImages("Irrigation_Images");

  return (
    <PortfolioClient
      landscapeImages={landscapeImages}
      irrigationImages={irrigationImages}
    />
  );
}
