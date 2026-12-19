import type { Metadata } from "next";
import { createPageMetadata } from "@/lib/seo";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import PathwayHero from "@/components/training/PathwayHero";
import PathwayNav from "@/components/training/PathwayNav";
import LandscapeCourses from "@/components/training/LandscapeCourses";
import TrainingCta from "@/components/training/TrainingCta";
import TraineeWorkShowcase from "@/components/training/TraineeWorkShowcase";
import { traineeWorkByProgram, traineeWorkGalleries } from "@/data/traineeWork";

export const metadata: Metadata = createPageMetadata({
  title: "مسارات تصميم اللآندسكيب",
  description:
    "كورسات تصميم اللآندسكيب ثنائي وثلاثي الأبعاد مع م. جورج ألكسندر وم. ميادة إبراهيم: التصميم اليدوي، AutoCAD، SketchUp، Lumion، 3ds Max والإظهار المعماري الواقعي.",
  path: "/training/landscape",
  keywords: [
    "دورات تصميم اللآندسكيب",
    "Landscape Design Courses",
    "AutoCAD للآندسكيب",
    "SketchUp للآندسكيب",
    "3ds Max",
    "الإظهار المعماري",
  ],
});

export default function LandscapePathwayPage() {
  return (
    <main className="main-wrapper training-page-wrapper" dir="rtl">
      <Header />
      <PathwayHero
        eyebrow="المسار التدريبي"
        title="تصميم اللآندسكيب"
        description="مسار متكامل يبدأ من أسس التصميم والرسم اليدوي والمخططات الهندسية، وصولًا إلى النمذجة والإظهار المعماري الواقعي."
      />
      <PathwayNav active="landscape" />
      <LandscapeCourses />
      <TraineeWorkShowcase
        id="trainee-work-landscape"
        heading={traineeWorkByProgram.landscape_design.pathwayHeading}
        subtitle={traineeWorkByProgram.landscape_design.pathwaySubtitle}
        rows={traineeWorkGalleries.landscape.rows}
      />
      <TrainingCta />
      <Footer />
    </main>
  );
}
