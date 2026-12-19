import type { Metadata } from "next";
import { createPageMetadata } from "@/lib/seo";

export const metadata: Metadata = createPageMetadata({
  title: "دليل الدورات والبرامج التدريبية",
  description:
    "استكشف الدورات والبرامج التدريبية المعتمدة في المكتب الفني لأعمال اللآندسكيب: تصميم اللآندسكيب، شبكات الري، ودبلومة المكتب الفني الشاملة.",
  path: "/course-list",
  keywords: [
    "دورات المكتب الفني",
    "دورة تصميم اللآندسكيب",
    "دورة شبكات الري",
    "دبلومة المكتب الفني الشاملة",
    "Landscape Technical Office Courses",
  ],
});

export default function CourseListLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
