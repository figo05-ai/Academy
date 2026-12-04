import Header from "@/components/Header";
import Footer from "@/components/Footer";
import Link from "next/link";

export default function AutocadApprovedPage() {
  return (
    <main className="main-wrapper" dir="rtl" style={{ minHeight: "100vh", backgroundColor: "#060911" }}>
      <Header />
      <section
        className="section_padding d-flex align-items-center justify-content-center"
        style={{
          minHeight: "70vh",
          background: "radial-gradient(ellipse 50% 60% at 50% 45%, rgba(34, 197, 94, 0.08) 0%, transparent 80%)",
        }}
      >
        <div className="container text-center">
          <div
            className="card mx-auto p-4 p-md-5 border-0 shadow-lg"
            style={{
              maxWidth: "540px",
              borderRadius: "24px",
              backgroundColor: "rgba(14, 20, 38, 0.95)",
              border: "1px solid rgba(34, 197, 94, 0.25)",
              backdropFilter: "blur(12px)",
            }}
          >
            <div
              className="d-inline-flex align-items-center justify-content-center mb-3 rounded-circle mx-auto"
              style={{
                width: "80px",
                height: "80px",
                backgroundColor: "rgba(34, 197, 94, 0.15)",
                color: "#22c55e",
                boxShadow: "0 0 25px rgba(34, 197, 94, 0.3)",
              }}
            >
              <i className="fa-solid fa-check fa-3x"></i>
            </div>

            <h2 className="text-white fw-bold mb-2 fs-3">تمت الموافقة بنجاح!</h2>
            <h5 className="text-success fw-semibold mb-3">تم ربط حسابك بإضافة AutoCAD</h5>

            <p className="text-muted mb-4 fs-6" style={{ color: "#94a3b8", lineHeight: "1.8" }}>
              ارجع إلى برنامج AutoCAD واضغط على <strong>&ldquo;التحقق من إذن الإدارة&rdquo;</strong>؛
              سيُفحص ترخيص مكتبة أدوات المكتب الفني تلقائياً. يمكنك الآن إغلاق هذه الصفحة بأمان.
            </p>

            <div className="d-flex flex-column flex-sm-row justify-content-center gap-2">
              <Link
                href="/user/dashboard"
                className="btn px-4 py-2 fw-bold text-dark d-inline-flex align-items-center justify-content-center gap-2"
                style={{
                  background: "linear-gradient(135deg, #f0c76a, #c9963a)",
                  borderRadius: "12px",
                  fontSize: "15px",
                }}
              >
                <i className="fa-solid fa-gauge-high"></i>
                <span>لوحة التحكم الشخصية</span>
              </Link>

              <Link
                href="/"
                className="btn btn-outline-secondary px-4 py-2 text-white"
                style={{ borderRadius: "12px", fontSize: "15px" }}
              >
                <span>الرئيسية</span>
              </Link>
            </div>
          </div>
        </div>
      </section>
      <Footer />
    </main>
  );
}
