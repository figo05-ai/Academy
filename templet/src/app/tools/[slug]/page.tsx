import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import ToolBackButton from "@/components/tools/ToolBackButton";
import ToolDetailHero from "@/components/tools/ToolDetailHero";
import ToolDetailContent from "@/components/tools/ToolDetailContent";
import { createPageMetadata } from "@/lib/seo";
import { fetchPublicTool } from "@/lib/tools";

interface ToolDetailPageProps {
  params: Promise<{ slug: string }>;
}

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: ToolDetailPageProps): Promise<Metadata> {
  const { slug } = await params;
  const tool = await fetchPublicTool(slug);
  if (!tool) {
    return createPageMetadata({
      title: "الأداة غير موجودة",
      description: "الصفحة المطلوبة غير موجودة في منصة المكتب الفني لأعمال اللآندسكيب.",
      noIndex: true,
    });
  }

  return createPageMetadata({
    title: `${tool.title} (${tool.subtitle})`,
    description: tool.seo?.description || tool.description,
    path: `/tools/${tool.slug}`,
    image: tool.coverUrl || tool.logoUrl || undefined,
    imageAlt: `${tool.title} — ${tool.subtitle}`,
    keywords: [
      tool.title,
      tool.subtitle,
      tool.category,
      "أدوات المكتب الفني",
      "Landscape Technical Office Tools",
    ],
  });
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
