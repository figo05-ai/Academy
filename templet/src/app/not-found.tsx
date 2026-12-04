import Header from "@/components/Header";
import Footer from "@/components/Footer";
import Link from "next/link";

export default function NotFound() {
  return (
    <main className="main-wrapper" dir="rtl">
      <Header />
      <section
        className="section_padding d-flex align-items-center justify-content-center"
        style={{
          minHeight: "70vh",
          background: "radial-gradient(ellipse 50% 60% at 50% 45%, rgba(201, 150, 58, 0.08) 0%, transparent 80%)",
        }}
      >
        <div className="container text-center">
          <div
            className="card mx-auto p-4 p-md-5 border-0 shadow-lg"
            style={{
              maxWidth: "540px",
              borderRadius: "24px",
              backgroundColor: "rgba(14, 20, 38, 0.95)",
              border: "1px solid rgba(201, 150, 58, 0.25)",
              backdropFilter: "blur(12px)",
            }}
          >
            <div
              className="fw-bold mb-2"
              style={{
                fontSize: "100px",
                lineHeight: "1",
                fontFamily: "var(--font-cairo, sans-serif)",
                background: "linear-gradient(135deg, #f0c76a, #c9963a)",
                WebkitBackgroundClip: "text",
                WebkitTextFillColor: "transparent",
                filter: "drop-shadow(0 0 25px rgba(201, 150, 58, 0.35))",
              }}
            >
              404
            </div>

            <h2 className="text-white fw-bold mb-3 fs-3">الصفحة غير موجودة</h2>
            <p className="text-muted mb-4 fs-6" style={{ color: "#94a3b8" }}>
              عذراً، الصفحة التي تبحث عنها غير موجودة أو ربما تم نقلها لمسار آخر في الأكاديمية.
            </p>

            <div>
              <Link
                href="/"
                className="btn px-4 py-2 fw-bold text-dark d-inline-flex align-items-center gap-2"
                style={{
                  background: "linear-gradient(135deg, #f0c76a, #c9963a)",
                  borderRadius: "12px",
                  fontSize: "15px",
                  boxShadow: "0 4px 15px rgba(201, 150, 58, 0.3)",
                }}
              >
                <i className="fa-solid fa-house"></i>
                <span>العودة للرئيسية</span>
              </Link>
            </div>
          </div>
        </div>
      </section>
      <Footer />
    </main>
  );
}
