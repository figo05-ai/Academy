import fs from "fs";
import path from "path";
import type { Metadata } from "next";
import IrrigationGallery, { type IrrigationImageItem } from "@/components/designs/IrrigationGallery";

export const metadata: Metadata = {
  title: "تصاميم شبكات الري | Landscape Technical Office",
  description: "معرض صور تصاميم شبكات الري - Landscape Technical Office",
};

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
