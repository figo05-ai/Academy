import type React from "react";
import { notFound } from "next/navigation";
import { cookies } from "next/headers";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import ToolDetailHero from "@/components/tools/ToolDetailHero";
import ToolDetailContent from "@/components/tools/ToolDetailContent";
import { ToolItem } from "@/lib/tools";

export const dynamic = "force-dynamic";

export default async function AdminToolPreviewPage({ params }: { params: Promise<{ toolUuid: string }> }) {
  const { toolUuid } = await params;
  const cookieStore = await cookies();
  const token = cookieStore.get("academy_session")?.value;
  const backend = (process.env.BACKEND_INTERNAL_URL || process.env.LARAVEL_API_URL || "http://127.0.0.1:8000").replace(/\/+$/, "");

  const res = await fetch(`${backend}/api/v1/admin/tools/${toolUuid}`, {
    headers: { Accept: "application/json", ...(token ? { Authorization: `Bearer ${decodeURIComponent(token)}` } : {}) },
    cache: "no-store",
  });
  if (!res.ok) {
    if (res.status === 401 || res.status === 403) notFound();
    notFound();
  }

  const data = await res.json();
  const source = data.tool;
  const current = (source.versions ?? []).find((v: any) => v.is_current) ?? null;
  const tool: ToolItem = {
    id: source.uuid,
    slug: source.slug,
    anchorId: source.slug,
    href: `/tools/${source.slug}`,
    title: source.name_en,
    subtitle: source.name_ar,
    badge: source.badge ?? "",
    category: source.category ?? "",
    version: current?.version_number ?? "",
    fileName: current?.installer_filename ?? "",
    fileSize: current ? `${(current.file_size / 1024 / 1024).toFixed(1)} MB` : "",
    fileType: current?.architecture ?? "",
    compatibility: current?.compatible_versions ?? "",
    description: source.short_description_ar ?? "",
    detailedDescription: source.description_ar ?? "",
    instructions: source.instructions_ar ?? "",
    licenseRequirement: source.activation?.license_requirements_ar ?? "",
    ctaText: "تحميل الأداة",
    ctaType: "download",
    downloadUrl: null,
    logoUrl: source.logo_url ?? null,
    coverUrl: source.cover_url ?? null,
    iconBg: source.icon_bg ?? "rgba(21, 74, 48, 0.1)",
    iconColor: source.icon_color ?? "#154a30",
    features: (source.features ?? []).filter((f: any) => f.is_visible !== false).map((f: any) => ({ id: f.id, title: f.title_ar, description: f.description_ar, icon: f.icon })),
    specs: (source.specifications ?? []).filter((s: any) => s.is_visible !== false).map((s: any) => ({ label: s.label_ar, value: s.value_ar, dir: s.direction })),
    installationSteps: (source.installation_steps ?? []).filter((s: any) => s.is_visible !== false).map((s: any, i: number) => ({ step: i + 1, title: s.title_ar, description: s.instructions_ar, video_url: s.video_url })),
    licensingGuide: [source.activation?.license_requirements_ar, source.activation?.device_limitations_ar, source.activation?.activation_instructions_ar, source.activation?.troubleshooting_ar].filter(Boolean),
    activationProvider: source.activation?.provider ?? "none",
    activationEnabled: Boolean(source.activation?.activation_enabled),
    faqs: (source.faqs ?? []).filter((f: any) => f.is_visible !== false).map((f: any) => ({ question: f.question_ar, answer: f.answer_ar })),
    sections: (source.content_sections ?? []).filter((s: any) => s.is_visible !== false).map((s: any) => ({ key: s.section_key, title: s.title_ar, body: s.body_ar, icon: s.icon })),
  };

  return (
    <main className="main-wrapper tool-detail-page-wrapper" dir="rtl" style={{ "--tool-sticky-offset": "164px" } as React.CSSProperties}>
      <Header />
      <div className="alert alert-warning text-center small mb-0 rounded-0" style={{ marginTop: 96 }}>
        <i className="fas fa-eye ms-1" /> معاينة إدارية لمسودة غير منشورة — هذا المحتوى لا يظهر للزوار.
      </div>
      <ToolDetailHero tool={tool} />
      <ToolDetailContent tool={tool} />
      <Footer />
    </main>
  );
}
