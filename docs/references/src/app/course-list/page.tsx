import Header from "@/components/Header";
import Footer from "@/components/Footer";
import Breadcrumb from "@/components/Breadcrumb";
import BestSellingSection from "@/components/BestSellingSection";
import RecentCoursesSection from "@/components/RecentCoursesSection";

export const metadata = {
  title: "Course List - Educat",
  description: "Explore all available courses and tutorials.",
};

export default function CourseListPage() {
  return (
    <main className="main-wrapper">
      <Header />
      <Breadcrumb title="Course List" items={[{ label: "Course" }]} />
      <BestSellingSection />
      <RecentCoursesSection />
      <Footer />
    </main>
  );
}
