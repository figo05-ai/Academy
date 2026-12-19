import type { Metadata } from "next";
import { createPageMetadata } from "@/lib/seo";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import AboutHero from "@/components/about/AboutHero";
import AboutSubNav from "@/components/about/AboutSubNav";
import AboutWhoWeAre from "@/components/about/AboutWhoWeAre";
import AboutVision from "@/components/about/AboutVision";
import AboutMission from "@/components/about/AboutMission";
import AboutServices from "@/components/about/AboutServices";
import WhyChooseUsSection from "@/components/about/WhyChooseUsSection";
import AboutLegal from "@/components/about/AboutLegal";
import AboutContact from "@/components/about/AboutContact";
import AboutHashScroll from "@/components/about/AboutHashScroll";

export const metadata: Metadata = createPageMetadata({
  title: "عن الشركة",
  description:
    "تعرّف على المكتب الفني لأعمال اللآندسكيب (Landscape Technical Office): رؤيتنا الاستراتيجية 2030، رسالتنا، خدمات التدريب والتصميم، أوراقنا القانونية وقنوات التواصل الرسمية.",
  path: "/about",
  keywords: [
    "عن المكتب الفني لأعمال اللآندسكيب",
    "Landscape Technical Office",
    "رؤية 2030",
    "خدمات تصميم اللآندسكيب",
    "التدريب الهندسي",
  ],
});

export default function AboutPage() {
  return (
    <main className="main-wrapper about-page-wrapper" dir="rtl">
      {/* Global Navigation Header */}
      <Header />

      {/* Internal Page Compact Hero */}
      <AboutHero />

      {/* Local Section Sticky Navigation */}
      <AboutSubNav />

      {/* Section 01: من نحن */}
      <AboutWhoWeAre />

      {/* Section 02: رؤيتنا */}
      <AboutVision />

      {/* Section 03: رسالتنا */}
      <AboutMission />

      {/* Section 04: خدماتنا */}
      <AboutServices />

      {/* Section 04.5: لماذا تختارنا؟ */}
      <WhyChooseUsSection />

      {/* Section 05: أوراقنا القانونية */}
      <AboutLegal />

      {/* Section 06: تواصل معنا */}
      <AboutContact />

      {/* Global Footer */}
      <Footer />

      {/* Client Hash Scroll Handler */}
      <AboutHashScroll />
    </main>
  );
}
