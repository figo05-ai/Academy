import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import ToolBackButton from "@/components/tools/ToolBackButton";
import ToolDetailHero from "@/components/tools/ToolDetailHero";
import ToolDetailContent from "@/components/tools/ToolDetailContent";
import { fetchPublicTool } from "@/lib/tools";

interface ToolDetailPageProps {
  params: Promise<{ slug: string }>;
}

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: ToolDetailPageProps): Promise<Metadata> {
  const { slug } = await params;
  const tool = await fetchPublicTool(slug);
  if (!tool) return { title: "الأداة غير موجودة — المكتب الفني لأعمال اللاندسكيب" };

  return {
    title: `${tool.title} (${tool.subtitle}) — المكتب الفني لأعمال اللاندسكيب`,
    description: tool.seo?.description || tool.description,
  };
}

export default async function ToolDetailPage({ params }: ToolDetailPageProps) {
  const { slug } = await params;
  const tool = await fetchPublicTool(slug);
  if (!tool) notFound();

  return (
    <main className="main-wrapper tool-detail-page-wrapper" dir="rtl">
      <Header />
      <div className="container pt-3">
        <ToolBackButton />
      </div>
      <ToolDetailHero tool={tool} />
      <ToolDetailContent tool={tool} />
      <Footer />
    </main>
  );
}
