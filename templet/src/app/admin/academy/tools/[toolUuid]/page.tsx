"use client";

import { useParams } from "next/navigation";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import AdminNavigation from "@/components/admin/AdminNavigation";
import ToolEditor from "@/components/admin/tools/ToolEditor";
import { PageHeader, PageShell } from "@/components/ui/PagePrimitives";

export default function EditToolPage() {
  const params = useParams<{ toolUuid: string }>();
  return (
    <main className="main-wrapper" dir="rtl">
      <Header />
      <PageShell className="admin-tools-page">
        <AdminNavigation currentSection="tools" breadcrumbs={[{ label: "إدارة الأدوات", href: "/admin/academy/tools" }, { label: "تحرير الأداة" }]} />
        <PageHeader eyebrow="تحرير المحتوى" eyebrowIcon="fa-solid fa-pen-to-square" title="تحرير الأداة" description="حدّث بيانات الأداة والوسائط والإصدارات المنشورة." />
        <ToolEditor toolUuid={params.toolUuid} />
      </PageShell>
      <Footer />
    </main>
  );
}
