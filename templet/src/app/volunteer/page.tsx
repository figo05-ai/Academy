import type { Metadata } from "next";
import { createPageMetadata } from "@/lib/seo";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import PathwayNav from "@/components/training/PathwayNav";
import VolunteerHero from "@/components/volunteer/VolunteerHero";
import VolunteerFeatured from "@/components/volunteer/VolunteerFeatured";
import VolunteerLibrary from "@/components/volunteer/VolunteerLibrary";
import VolunteerLearningFlow from "@/components/volunteer/VolunteerLearningFlow";
import VolunteerChannelCta from "@/components/volunteer/VolunteerChannelCta";

export const metadata: Metadata = createPageMetadata({
  title: "البرامج التطوعية المجانية",
  description:
    "استكشف كورسات وبرامج المكتب الفني لأعمال اللآندسكيب المجانية على يوتيوب، بما يشمل اللآندسكيب وورقيات المكتب الفني والأوتوكاد والبرامج التعريفية.",
  path: "/volunteer",
  keywords: [
    "البرامج التطوعية المجانية",
    "كورسات لآندسكيب مجانية",
    "المكتب الفني لأعمال اللآندسكيب",
    "Landscape Technical Office",
    "Free Landscape Courses",
  ],
});

export default function VolunteerPage() {
  return (
    <main className="main-wrapper training-page-wrapper" dir="rtl">
      <Header />

      <VolunteerHero />

      <PathwayNav active="volunteer" />

      <VolunteerFeatured />

      <VolunteerLibrary />

      <VolunteerLearningFlow />

      <VolunteerChannelCta />

      <Footer />
    </main>
  );
}
