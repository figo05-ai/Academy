import type { Metadata } from "next";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import PathwayHero from "@/components/training/PathwayHero";
import PathwayNav from "@/components/training/PathwayNav";
import TechnicalOfficeSection from "@/components/training/TechnicalOfficeSection";
import DiplomaBrochureSection from "@/components/training/DiplomaBrochureSection";
import TrainingCta from "@/components/training/TrainingCta";

export const metadata: Metadata = {
  title: "دبلومة المكتب الفني الشاملة (TOD) | المكتب الفني لأعمال اللآندسكيب",
  description:
    "دبلومة المكتب الفني الشاملة مع م. إسلام الشاعر: ثمانية محاور في الأوتوكاد، المخططات التنفيذية، الحصر، المقايسات، المناقصات والعقود.",
};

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
      <TrainingCta />
      <Footer />
    </main>
  );
}
