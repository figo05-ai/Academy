import type { Metadata } from "next";
import { createPageMetadata } from "@/lib/seo";

export const metadata: Metadata = createPageMetadata({
  title: "معرض مشاريع المتدربين",
  description:
    "معرض مشاريع ومستجدات متدربي المكتب الفني لأعمال اللآندسكيب — أعمال تطبيقية من الدورات والبرامج الهندسية في تصميم اللآندسكيب وشبكات الري.",
  path: "/gallery",
  keywords: [
    "مشاريع المتدربين",
    "معرض أعمال المكتب الفني",
    "Landscape Technical Office Gallery",
    "Student Projects",
  ],
});

export default function GalleryLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
