import Header from "@/components/Header";
import Footer from "@/components/Footer";
import Breadcrumb from "@/components/Breadcrumb";
import CategoriesSection from "@/components/CategoriesSection";
import BestSellingSection from "@/components/BestSellingSection";

export const metadata = {
  title: "Course Categories - Educat",
  description: "Browse all top learning categories on Educat.",
};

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
