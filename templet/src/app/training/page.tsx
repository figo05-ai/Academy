import type { Metadata } from "next";
import { createPageMetadata } from "@/lib/seo";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import TrainingHero from "@/components/training/TrainingHero";
import TrainingSubNav from "@/components/training/TrainingSubNav";
import TrainingPrograms from "@/components/training/TrainingPrograms";
import LandscapeCourses from "@/components/training/LandscapeCourses";
import TechnicalOfficeSection from "@/components/training/TechnicalOfficeSection";
import IrrigationSection from "@/components/training/IrrigationSection";
import TraineeWorkSection from "@/components/training/TraineeWorkSection";
import TrainingTeamSection from "@/components/training/TrainingTeamSection";
import WhyUsSection from "@/components/training/WhyUsSection";
import ReviewsSection from "@/components/training/ReviewsSection";
import TrainingCta from "@/components/training/TrainingCta";
import TrainingHashScroll from "@/components/training/TrainingHashScroll";

export const metadata: Metadata = createPageMetadata({
  title: "برامج التدريب والتطوير المهني",
  description:
    "دبلومات وكورسات هندسية متخصصة في تصميم اللآندسكيب ثنائي وثلاثي الأبعاد، تصميم شبكات الري، ودبلومة المكتب الفني الشاملة (TOD) بالتطبيق العملي المباشر.",
  path: "/training",
  keywords: [
    "برامج التدريب الهندسي",
    "دورات اللآندسكيب",
    "دورات شبكات الري",
    "دبلومة المكتب الفني الشاملة",
    "TOD",
    "Landscape Training",
  ],
});

export default function TrainingPage() {
  return (
    <main className="main-wrapper training-page-wrapper" dir="rtl">
      {/* Global Morphing Header */}
      <Header />

      {/* Hero Section */}
      <TrainingHero />

      {/* In-page Anchor Navigation (Normal Flow - Non Sticky) */}
      <TrainingSubNav />

      {/* Section 01: الكورسات والبرامج */}
      <TrainingPrograms />

      {/* Section 02: تصميم اللآندسكيب */}
      <LandscapeCourses />

      {/* Section 03: دبلومة المكتب الفني الشاملة */}
      <TechnicalOfficeSection />

      {/* Section 04: تصميم شبكات الري */}
      <IrrigationSection />

      {/* Section 05: أعمال المتدربين */}
      <TraineeWorkSection />

      {/* Section 06: فريقنا */}
      <TrainingTeamSection />

      {/* Section 07: لماذا تختارنا؟ */}
      <WhyUsSection />

      {/* Section 08: تقييمات العملاء */}
      <ReviewsSection />

      {/* Final Training CTA */}
      <TrainingCta />

      {/* Global Footer */}
      <Footer />

      {/* Client Hash Scroll Handler */}
      <TrainingHashScroll />
    </main>
  );
}
