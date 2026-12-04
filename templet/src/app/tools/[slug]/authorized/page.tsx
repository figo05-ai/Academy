import Link from "next/link";
import Header from "@/components/Header";
import Footer from "@/components/Footer";

export default async function ToolAuthorizedPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  return (
    <main className="main-wrapper" dir="rtl">
      <Header />
      <section className="section_padding" style={{ minHeight: "65vh", background: "var(--bg-page)" }}>
        <div className="container text-center" style={{ maxWidth: 620 }}>
          <div className="tool-detail-icon-wrap mx-auto mb-4 d-inline-flex align-items-center justify-content-center" style={{ background: "var(--accent-mint)", color: "var(--brand-action)" }}>
            <i className="fas fa-check-circle"></i>
          </div>
          <h1 className="h3 fw-bold mb-3" style={{ color: "var(--brand-primary)" }}>تم تفويض الجهاز بنجاح</h1>
          <p className="text-muted">يمكنك العودة إلى الأداة واستكمال تسجيل الدخول. لا تغلق صفحة التطبيق حتى ينتهي التحقق.</p>
          <Link href={`/tools/${slug}`} className="tool-action-btn d-inline-flex align-items-center gap-2 mt-3"><i className="fas fa-arrow-right"></i> العودة إلى الأداة</Link>
        </div>
      </section>
      <Footer />
    </main>
  );
}
