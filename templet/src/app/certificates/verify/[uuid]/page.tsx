import Header from "@/components/Header";
import Footer from "@/components/Footer";
import Image from "next/image";
import Link from "next/link";
import { Metadata } from "next";

interface CertificateVerifyData {
  is_verified: boolean;
  certificate_number: string;
  student_name_english: string;
  student_name_arabic: string;
  course_title: string;
  round_title?: string;
  issue_date: string;
  issuance_year: number;
  is_historical: boolean;
}

export const metadata: Metadata = {
  title: "التحقق من صحة الشهادة",
  description:
    "بوابة التحقق الرسمية من صحة واعتماد شهادات التخرج والتدريب الصادرة من المكتب الفني لأعمال اللآندسكيب.",
  robots: { index: false, follow: true },
};

async function getCertificate(uuid: string): Promise<CertificateVerifyData | null> {
  const apiUrl = process.env.BACKEND_INTERNAL_URL
    ? `${process.env.BACKEND_INTERNAL_URL.replace(/\/+$/, "")}/api`
    : (process.env.LARAVEL_API_URL || "http://127.0.0.1:8000/api");
  try {
    const res = await fetch(`${apiUrl}/v1/certificates/verify/${uuid}`, {
      cache: "no-store",
    });
    if (!res.ok) return null;
    const json = await res.json();
    return json?.data || null;
  } catch {
    return null;
  }
}

export default async function CertificateVerifyPage({
  params,
}: {
  params: Promise<{ uuid: string }>;
}) {
  const { uuid } = await params;
  const cert = await getCertificate(uuid);

  return (
    <main className="main-wrapper" dir="rtl">
      <Header />

      <section className="section_padding" style={{ backgroundColor: "var(--bg-page)", minHeight: "80vh" }}>
        <div className="container">
          <div className="row justify-content-center">
            <div className="col-lg-7 col-md-9">
              {cert && cert.is_verified ? (
                <div
                  className="card border-0 shadow-sm p-4 p-md-5 text-center position-relative overflow-hidden"
                  style={{
                    borderRadius: "24px",
                    backgroundColor: "#ffffff",
                    border: "1px solid var(--border-color)",
                  }}
                >
                  {/* Top brand accent bar */}
                  <div
                    style={{
                      position: "absolute",
                      top: 0,
                      left: 0,
                      right: 0,
                      height: "8px",
                      backgroundColor: "var(--brand-action)",
                    }}
                  />

                  {/* Official Crest Logo */}
                  <div className="mb-4">
                    <Image
                      src="/images/logo.webp"
                      alt="المكتب الفني لأعمال اللآندسكيب"
                      width={120}
                      height={90}
                      className="mx-auto"
                      style={{ objectFit: "contain" }}
                      priority
                    />
                  </div>

                  {/* Verified Badge */}
                  <div className="mb-3">
                    <span
                      className="d-inline-flex align-items-center gap-2 px-3 py-2 rounded-pill fw-bold"
                      style={{
                        backgroundColor: "var(--bg-alt)",
                        color: "var(--brand-action)",
                        fontSize: "13px",
                        border: "1px solid var(--accent-mint)",
                      }}
                    >
                      <i className="fa-solid fa-circle-check text-success"></i>
                      شهادة رسمية معتمدة وموثقة
                    </span>
                  </div>

                  <h2 className="fw-black mb-1" style={{ color: "var(--brand-primary)" }}>
                    المكتب الفني لأعمال اللآندسكيب
                  </h2>
                  <p className="text-muted small mb-4">
                    Landscape Technical Office — Engineering Academy
                  </p>

                  {/* Certificate Metadata Card */}
                  <div
                    className="p-4 rounded-4 mb-4 text-end"
                    style={{
                      backgroundColor: "var(--bg-page)",
                      border: "1px solid var(--border-color)",
                    }}
                  >
                    <div className="d-flex justify-content-between align-items-center py-2 border-bottom">
                      <span className="text-muted small fw-bold">الرقم التسلسلي الموحد (Serial No.)</span>
                      <span className="font-monospace fw-bold" style={{ color: "var(--brand-primary)" }}>
                        {cert.certificate_number}
                      </span>
                    </div>

                    <div className="d-flex justify-content-between align-items-center py-2 border-bottom">
                      <span className="text-muted small fw-bold">اسم المتدرب (عربي)</span>
                      <span className="fw-bold" style={{ color: "var(--brand-primary)" }}>
                        {cert.student_name_arabic}
                      </span>
                    </div>

                    <div className="d-flex justify-content-between align-items-center py-2 border-bottom">
                      <span className="text-muted small fw-bold">اسم المتدرب (English)</span>
                      <span className="fw-bold font-monospace" style={{ color: "var(--brand-primary)" }}>
                        {cert.student_name_english}
                      </span>
                    </div>

                    <div className="d-flex justify-content-between align-items-center py-2 border-bottom">
                      <span className="text-muted small fw-bold">الكورس التدريبي</span>
                      <span className="fw-bold" style={{ color: "var(--brand-action)" }}>
                        {cert.course_title}
                      </span>
                    </div>

                    {cert.round_title && (
                      <div className="d-flex justify-content-between align-items-center py-2 border-bottom">
                        <span className="text-muted small fw-bold">الدفعة التدريبية</span>
                        <span className="fw-bold text-muted small">{cert.round_title}</span>
                      </div>
                    )}

                    <div className="d-flex justify-content-between align-items-center py-2">
                      <span className="text-muted small fw-bold">تاريخ التوثيق والإصدار</span>
                      <span className="text-muted small fw-bold">{cert.issue_date}</span>
                    </div>
                  </div>

                  <p className="text-muted small mb-0">
                    هذه الشهادة مسجلة وموثقة إلكترونياً بقواعد بيانات المكتب الفني لأعمال اللآندسكيب، ومحمية برمز استجابة سريعة مشفر فريد.
                  </p>
                </div>
              ) : (
                <div
                  className="card border-0 shadow-sm p-4 p-md-5 text-center position-relative overflow-hidden"
                  style={{
                    borderRadius: "24px",
                    backgroundColor: "#ffffff",
                    border: "1px solid var(--border-color)",
                  }}
                >
                  <div
                    style={{
                      position: "absolute",
                      top: 0,
                      left: 0,
                      right: 0,
                      height: "8px",
                      backgroundColor: "#dc3545",
                    }}
                  />

                  <div
                    className="mx-auto mb-4 d-flex align-items-center justify-content-center rounded-circle"
                    style={{
                      width: "80px",
                      height: "80px",
                      backgroundColor: "#fdf2f2",
                      color: "#dc3545",
                      fontSize: "36px",
                      border: "1px solid #f8b4b4",
                    }}
                  >
                    <i className="fa-solid fa-triangle-exclamation"></i>
                  </div>

                  <h3 className="fw-black text-danger mb-2">No Valid Certificate Found</h3>
                  <p className="text-muted mb-4 small">
                    لم يتم العثور على شهادة صالحة أو معتمدة بهذا الرمز الرقمي، أو ربما تم إلغاؤها من قِبل إدارة الأكاديمية.
                  </p>

                  <Link href="/" className="btn_1 mx-auto">
                    العودة للرئيسية
                  </Link>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      <Footer />
    </main>
  );
}
