import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import ToolBackButton from "@/components/tools/ToolBackButton";
import ToolDetailHero from "@/components/tools/ToolDetailHero";
import ToolDetailContent from "@/components/tools/ToolDetailContent";
import { getAllToolSlugs, getToolBySlug } from "@/data/tools";

interface ToolDetailPageProps {
  params: Promise<{
    slug: string;
  }>;
}

export function generateStaticParams() {
  return getAllToolSlugs().map((slug) => ({
    slug,
  }));
}

export async function generateMetadata({
  params,
}: ToolDetailPageProps): Promise<Metadata> {
  const { slug } = await params;
  const tool = getToolBySlug(slug);

  if (!tool) {
    return {
      title: "الأداة غير موجودة — المكتب الفني لأعمال اللاندسكيب",
    };
  }

  return {
    title: `${tool.title} (${tool.subtitle}) — المكتب الفني لأعمال اللاندسكيب`,
    description: tool.description,
  };
}

export default async function ToolDetailPage({ params }: ToolDetailPageProps) {
  const { slug } = await params;
  const tool = getToolBySlug(slug);

  if (!tool) {
    notFound();
  }

  return (
    <main className="main-wrapper tool-detail-page-wrapper" dir="rtl">
      {/* Global Navigation Header */}
      <Header />

      {/* Back Link Bar */}
      <div className="container pt-3">
        <ToolBackButton />
      </div>

      {/* Dedicated Tool Hero */}
      <ToolDetailHero tool={tool} />

      {/* Dedicated Tool Content & Specs */}
      <ToolDetailContent tool={tool} />

      {/* Global Footer */}
      <Footer />
    </main>
  );
}
