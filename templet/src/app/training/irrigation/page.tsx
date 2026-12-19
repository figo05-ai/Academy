import type { Metadata } from "next";
import { createPageMetadata } from "@/lib/seo";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import PathwayHero from "@/components/training/PathwayHero";
import PathwayNav from "@/components/training/PathwayNav";
import IrrigationSection from "@/components/training/IrrigationSection";
import TrainingCta from "@/components/training/TrainingCta";
import TraineeWorkShowcase from "@/components/training/TraineeWorkShowcase";
import { traineeWorkByProgram, traineeWorkGalleries } from "@/data/traineeWork";

export const metadata: Metadata = createPageMetadata({
  title: "مسارات تصميم شبكات الري",
  description:
    "دبلومة تصميم شبكات الري مع م. خضر شعراوي: الأساسيات والاحترافية، الحسابات الهيدروليكية، محطات الرفع وأنظمة التحكم.",
  path: "/training/irrigation",
  keywords: [
    "دورات تصميم شبكات الري",
    "Irrigation Design Courses",
    "RainCAD",
    "WaterGEMS",
    "م. خضر شعراوي",
    "Eng. Khedr Shaarawy",
  ],
});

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
      <TraineeWorkShowcase
        id="trainee-work-irrigation"
        heading={traineeWorkByProgram.irrigation.pathwayHeading}
        subtitle={traineeWorkByProgram.irrigation.pathwaySubtitle}
        rows={traineeWorkGalleries.irrigation.rows}
      />
      <TrainingCta />
      <Footer />
    </main>
  );
}
