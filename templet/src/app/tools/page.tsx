import type { Metadata } from "next";
import { createPageMetadata } from "@/lib/seo";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import ToolsHero from "@/components/tools/ToolsHero";
import ToolCardsSection from "@/components/tools/ToolCardsSection";
import ToolsActivationNotice from "@/components/tools/ToolsActivationNotice";
import ToolsHashScroll from "@/components/tools/ToolsHashScroll";
import { fetchPublicTools } from "@/lib/tools";

export const metadata: Metadata = createPageMetadata({
  title: "الأدوات الهندسية",
  description:
    "استكشف الأدوات والبرمجيات الهندسية للمكتب الفني لأعمال اللآندسكيب: أدوات AutoCAD، أدوات SketchUp، وأدوات 3ds Max مع التحميل والتفعيل الآمن.",
  path: "/tools",
  keywords: [
    "أدوات المكتب الفني",
    "أدوات AutoCAD",
    "أدوات SketchUp",
    "أدوات 3ds Max",
    "Landscape Technical Office Tools",
  ],
});

export default async function ToolsPage() {
  const tools = await fetchPublicTools();

  return (
    <main className="main-wrapper tools-page-wrapper" dir="rtl">
      <Header />
      <ToolsHero />
      <ToolCardsSection tools={tools} />
      <ToolsActivationNotice />
      <Footer />
      <ToolsHashScroll />
    </main>
  );
}
