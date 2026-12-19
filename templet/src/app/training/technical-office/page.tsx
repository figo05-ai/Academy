import type { Metadata } from "next";
import { createPageMetadata } from "@/lib/seo";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import PathwayHero from "@/components/training/PathwayHero";
import PathwayNav from "@/components/training/PathwayNav";
import TechnicalOfficeSection from "@/components/training/TechnicalOfficeSection";
import DiplomaBrochureSection from "@/components/training/DiplomaBrochureSection";
import TrainingCta from "@/components/training/TrainingCta";
import TraineeWorkShowcase from "@/components/training/TraineeWorkShowcase";
import { traineeWorkByProgram, traineeWorkGalleries } from "@/data/traineeWork";

export const metadata: Metadata = createPageMetadata({
  title: "دبلومة المكتب الفني الشاملة (TOD)",
  description:
    "دبلومة المكتب الفني الشاملة (TOD) مع م. إسلام الشاعر: ثمانية محاور عملية في الأوتوكاد، المخططات التنفيذية، الحصر، المقايسات، المناقصات والعقود.",
  path: "/training/technical-office",
  keywords: [
    "دبلومة المكتب الفني الشاملة",
    "Technical Office Diploma",
    "TOD",
    "م. إسلام الشاعر",
    "Eng. Eslam Elshaer",
    "المكتب الفني",
  ],
});

export default function TechnicalOfficePathwayPage() {
  return (
    <main className="main-wrapper training-page-wrapper" dir="rtl">
      <Header />
      <PathwayHero
        eyebrow="المسار التدريبي"
        title="دبلومة المكتب الفني الشاملة (TOD)"
        description="برنامج تأهيلي شامل لإعداد مهندس المكتب الفني، يغطي ثمانية محاور عملية من الأوتوكاد حتى إغلاق المشروع."
      />
      <PathwayNav active="technical-office" />
      <TechnicalOfficeSection />
      <DiplomaBrochureSection />
      <TraineeWorkShowcase
        id="trainee-work-technical-office"
        heading={traineeWorkByProgram.technical_office_diploma.pathwayHeading}
        subtitle={traineeWorkByProgram.technical_office_diploma.pathwaySubtitle}
        rows={traineeWorkGalleries["technical-office"].rows}
      />
      <TrainingCta />
      <Footer />
    </main>
  );
}
