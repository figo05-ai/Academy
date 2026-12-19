import type { Metadata } from "next";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import Breadcrumb from "@/components/Breadcrumb";
import CategoriesSection from "@/components/CategoriesSection";
import BestSellingSection from "@/components/BestSellingSection";
import { createPageMetadata } from "@/lib/seo";

export const metadata: Metadata = createPageMetadata({
  title: "تصنيفات الدورات التدريبية",
  description:
    "تصنيفات الدورات والبرامج التدريبية في المكتب الفني لأعمال اللآندسكيب — استكشف مسارات تصميم اللآندسكيب وشبكات الري والمكتب الفني.",
  path: "/category",
  keywords: [
    "تصنيفات الدورات",
    "دورات المكتب الفني",
    "Landscape Technical Office Courses",
  ],
});

export default function CategoryPage() {
  return (
    <main className="main-wrapper">
      <Header />
      <Breadcrumb title="Categories" items={[{ label: "Pages" }]} />
      <CategoriesSection />
      <BestSellingSection />
      <Footer />
    </main>
  );
}
