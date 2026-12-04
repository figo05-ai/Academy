import type { Metadata } from "next";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import ToolsHero from "@/components/tools/ToolsHero";
import ToolCardsSection from "@/components/tools/ToolCardsSection";
import ToolsActivationNotice from "@/components/tools/ToolsActivationNotice";
import ToolsHashScroll from "@/components/tools/ToolsHashScroll";
import { fetchPublicTools } from "@/lib/tools";

export const metadata: Metadata = {
  title: "الأدوات الهندسية — المكتب الفني لأعمال اللاندسكيب",
  description:
    "استكشف الأدوات والبرمجيات الهندسية المتاحة للمساعدة في أعمال التصميم والمكتب الفني: أدوات AutoCAD، أدوات SketchUp، وأدوات 3ds Max.",
};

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
