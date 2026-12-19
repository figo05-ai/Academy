import type { Metadata } from "next";
import { createPageMetadata } from "@/lib/seo";

export const metadata: Metadata = createPageMetadata({
  title: "تفاصيل الدورة التدريبية",
  description:
    "تعرّف على محتوى الدورة التدريبية، المحاور، المحاضرين، وتفاصيل التسجيل في المكتب الفني لأعمال اللآندسكيب.",
  keywords: [
    "تفاصيل الدورة التدريبية",
    "دورات المكتب الفني",
    "Landscape Technical Office Course",
  ],
});

export default function SingleCourseLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
