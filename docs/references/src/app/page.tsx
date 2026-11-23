import Header from "@/components/Header";
import HeroSection from "@/components/HeroSection";
import CategoriesSection from "@/components/CategoriesSection";
import BestSellingSection from "@/components/BestSellingSection";
import TestimonialsSection from "@/components/TestimonialsSection";
import RecentCoursesSection from "@/components/RecentCoursesSection";
import EarningStepsSection from "@/components/EarningStepsSection";
import TopInstructorsSection from "@/components/TopInstructorsSection";
import NewsletterSection from "@/components/NewsletterSection";
import Footer from "@/components/Footer";

export default function Home() {
  return (
    <main className="main-wrapper">
      <Header />
      <HeroSection />
      <CategoriesSection />
      <BestSellingSection />
      <TestimonialsSection />
      <RecentCoursesSection />
      <EarningStepsSection />
      <TopInstructorsSection />
      <NewsletterSection />
      <Footer />
    </main>
  );
}
