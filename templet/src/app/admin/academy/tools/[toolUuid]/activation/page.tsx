"use client";

import { useParams } from "next/navigation";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import AdminNavigation from "@/components/admin/AdminNavigation";
import ToolActivationDashboard from "@/components/admin/tools/ToolActivationDashboard";
import { PageHeader, PageShell } from "@/components/ui/PagePrimitives";

export default function ToolActivationPage() {
  const params = useParams<{ toolUuid: string }>();
  return (
    <main className="main-wrapper" dir="rtl">
      <Header />
      <PageShell className="admin-tools-page">
        <AdminNavigation currentSection="tools" breadcrumbs={[{ label: "إدارة الأدوات", href: "/admin/academy/tools" }, { label: "التفعيل والتراخيص" }]} />
        <PageHeader eyebrow="التراخيص والأجهزة" eyebrowIcon="fa-solid fa-key" title="لوحة التفعيل والتراخيص" description="راجع طلبات الربط، أدر الأجهزة، وحدّث تراخيص المستخدمين." />
        <ToolActivationDashboard toolUuid={params.toolUuid} />
      </PageShell>
      <Footer />
    </main>
  );
}
