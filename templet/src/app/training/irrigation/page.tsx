import type { Metadata } from "next";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import PathwayHero from "@/components/training/PathwayHero";
import PathwayNav from "@/components/training/PathwayNav";
import IrrigationSection from "@/components/training/IrrigationSection";
import TrainingCta from "@/components/training/TrainingCta";

export const metadata: Metadata = {
  title: "مسارات تصميم شبكات الري | المكتب الفني لأعمال اللآندسكيب",
  description:
    "دبلومة تصميم شبكات الري مع م. خضر شعراوي: الأساسيات والاحترافية، الحسابات الهيدروليكية، محطات الرفع وأنظمة التحكم.",
};

export default function IrrigationPathwayPage() {
  return (
    <main className="main-wrapper training-page-wrapper" dir="rtl">
      <Header />
      <PathwayHero
        eyebrow="المسار التدريبي"
        title="تصميم شبكات الري"
        description="برنامج متكامل لتصميم شبكات الري الرئيسية والفرعية، الحسابات الهيدروليكية، محطات الرفع وأنظمة التحكم بالتطبيق العملي."
      />
      <PathwayNav active="irrigation" />
      <IrrigationSection />
      <TrainingCta />
      <Footer />
    </main>
  );
}
