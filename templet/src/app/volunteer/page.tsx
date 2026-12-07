import type { Metadata } from "next";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import PathwayNav from "@/components/training/PathwayNav";
import VolunteerHero from "@/components/volunteer/VolunteerHero";
import VolunteerFeatured from "@/components/volunteer/VolunteerFeatured";
import VolunteerLibrary from "@/components/volunteer/VolunteerLibrary";
import VolunteerLearningFlow from "@/components/volunteer/VolunteerLearningFlow";
import VolunteerChannelCta from "@/components/volunteer/VolunteerChannelCta";

const pageTitle =
  "البرامج التطوعية المجانية | المكتب الفني لأعمال اللآندسكيب";
const pageDescription =
  "استكشف كورسات وبرامج المكتب الفني لأعمال اللآندسكيب المجانية على يوتيوب، بما يشمل اللآندسكيب وورقيات المكتب الفني والأوتوكاد والبرامج التعريفية.";

export const metadata: Metadata = {
  title: pageTitle,
  description: pageDescription,
  openGraph: {
    title: pageTitle,
    description: pageDescription,
    type: "website",
    siteName: "المكتب الفني لأعمال اللآندسكيب",
    locale: "ar_EG",
  },
};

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
