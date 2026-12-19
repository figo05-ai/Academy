import type { Metadata } from "next";
import { createPageMetadata } from "@/lib/seo";

export const metadata: Metadata = createPageMetadata({
  title: "تواصل معنا",
  description:
    "تواصل مع المكتب الفني لأعمال اللآندسكيب (Landscape Technical Office) عبر واتساب، البريد الإلكتروني، أو نموذج التواصل الرسمي للمتدربين والشركات.",
  path: "/contact",
  keywords: [
    "تواصل مع المكتب الفني",
    "Landscape Technical Office Contact",
    "واتساب المكتب الفني",
    "info@landscape-tech-office.com",
  ],
});

export default function ContactLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
