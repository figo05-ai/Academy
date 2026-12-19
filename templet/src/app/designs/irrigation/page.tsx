import fs from "fs";
import path from "path";
import type { Metadata } from "next";
import { createPageMetadata } from "@/lib/seo";
import IrrigationGallery, { type IrrigationImageItem } from "@/components/designs/IrrigationGallery";

export const metadata: Metadata = createPageMetadata({
  title: "تصاميم شبكات الري",
  description:
    "معرض تصاميم شبكات الري من المكتب الفني لأعمال اللآندسكيب — حلول ري عملية ومخططات تنفيذية للمشروعات السكنية والتجارية.",
  path: "/designs/irrigation",
  keywords: [
    "تصاميم شبكات الري",
    "Irrigation Design Gallery",
    "Landscape Technical Office",
    "RainCAD",
  ],
});

const SUPPORTED_EXTENSIONS = new Set([".webp", ".png", ".jpg", ".jpeg", ".avif", ".gif"]);

function getIrrigationImages(): IrrigationImageItem[] {
  const imagesDir = path.join(process.cwd(), "public", "images", "Irrigation_Images");
  if (!fs.existsSync(imagesDir)) {
    return [];
  }

  const files = fs
    .readdirSync(imagesDir, { withFileTypes: true })
    .filter((entry) => entry.isFile() && SUPPORTED_EXTENSIONS.has(path.extname(entry.name).toLowerCase()))
    .map((entry) => entry.name)
    .sort((a, b) => a.localeCompare(b, undefined, { numeric: true, sensitivity: "base" }));

  return files.map((filename) => ({
    src: `/images/Irrigation_Images/${encodeURIComponent(filename)}`,
    filename,
  }));
}

export default function IrrigationDesignsPage() {
  const images = getIrrigationImages();
  return <IrrigationGallery images={images} />;
}
