import type { Metadata } from "next";
import Header from "@/components/Header";
import { createPageMetadata } from "@/lib/seo";
import { SITE_DEFAULT_TITLE } from "@/lib/site";
import HeroSection from "@/components/HeroSection";
import CategoriesSection from "@/components/CategoriesSection";
import BestSellingSection from "@/components/BestSellingSection";
import EarningStepsSection from "@/components/EarningStepsSection";
import TopInstructorsSection from "@/components/TopInstructorsSection";
import NewsletterSection from "@/components/NewsletterSection";
import Footer from "@/components/Footer";

export const metadata: Metadata = createPageMetadata({
  title: SITE_DEFAULT_TITLE,
  absoluteTitle: true,
  path: "/",
  keywords: [
    "المكتب الفني لأعمال اللآندسكيب",
    "Landscape Technical Office",
    "دورات تصميم اللآندسكيب",
    "دورات شبكات الري",
    "دبلومة المكتب الفني",
    "م. إسلام الشاعر",
    "Eng. Eslam Elshaer",
  ],
});

export default function Home() {
  return (
    <main className="main-wrapper">
      <Header />
      <HeroSection />
      <CategoriesSection />
      <BestSellingSection />
      <EarningStepsSection />
      <TopInstructorsSection />
      <NewsletterSection />
      <Footer />
    </main>
  );
}
