"use client";

import Header from "@/components/Header";
import Footer from "@/components/Footer";
import AdminNavigation from "@/components/admin/AdminNavigation";
import ToolEditor from "@/components/admin/tools/ToolEditor";
import { PageHeader, PageShell } from "@/components/ui/PagePrimitives";

export default function NewToolPage() {
  return (
    <main className="main-wrapper" dir="rtl">
      <Header />
      <PageShell className="admin-tools-page">
        <AdminNavigation currentSection="tools" breadcrumbs={[{ label: "إدارة الأدوات", href: "/admin/academy/tools" }, { label: "أداة جديدة" }]} />
        <PageHeader eyebrow="إنشاء محتوى" eyebrowIcon="fa-solid fa-plus" title="إضافة أداة جديدة" description="أنشئ بطاقة الأداة وبياناتها الأساسية ثم أكمل الإصدارات والوسائط." />
        <ToolEditor />
      </PageShell>
      <Footer />
    </main>
  );
}
