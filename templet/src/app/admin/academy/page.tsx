"use client";

import { useEffect, useState } from "react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { apiRequest } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";

interface CourseItem {
  uuid: string;
  title: string;
  description?: string;
  rounds_count: number;
  active_rounds_count: number;
  draft_rounds_count: number;
}

interface AdminOverviewData {
  stats: {
    total_rounds: number;
    active_rounds: number;
    draft_rounds: number;
    closed_rounds: number;
    total_students: number;
    occupancy_pct: number;
  };
  courses: CourseItem[];
}

export default function AdminAcademyOverviewPage() {
  const router = useRouter();
  const { user, loading: authLoading } = useAuth();
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<AdminOverviewData | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const loadOverview = async () => {
    setLoading(true);
    setErrorMsg(null);
    const res = await apiRequest<AdminOverviewData>("/v1/admin/academy/overview");
    if (res.ok && res.data) {
      setData(res.data);
    } else {
      if (res.status === 401) {
        router.push("/signin?redirect=/admin/academy");
        return;
      }
      setErrorMsg(res.message || "تعذر تحميل بيانات لوحة الإدارة.");
    }
    setLoading(false);
  };

  useEffect(() => {
    if (!authLoading) {
      if (!user) {
        router.push("/signin?redirect=/admin/academy");
      } else if (!user.is_admin) {
        setLoading(false);
        setErrorMsg("عفواً، لا تملك صلاحية المشرف للوصول إلى لوحة إدارة الأكاديمية (403 Forbidden).");
      } else {
        loadOverview();
      }
    }
  }, [user, authLoading]);

  return (
    <main className="main-wrapper" dir="rtl">
      <Header />

      <section className="section_padding" style={{ backgroundColor: "var(--bg-page)", minHeight: "85vh" }}>
        <div className="container">
          {loading ? (
            <div className="card border-0 shadow-sm p-5 text-center rounded-4 mx-auto" style={{ maxWidth: "600px" }}>
              <div className="spinner-border text-success mx-auto mb-3" role="status"></div>
              <p className="text-muted small">جاري تحميل منظومة إدارة الأكاديمية...</p>
            </div>
          ) : errorMsg && !data ? (
            <div className="card border-0 shadow-sm p-5 text-center rounded-4 mx-auto" style={{ maxWidth: "600px" }}>
              <i className="fa-solid fa-triangle-exclamation text-danger fs-1 mb-3"></i>
              <h4 className="fw-bold text-danger mb-2">تعذر الوصول لمنظومة الإدارة</h4>
              <p className="text-muted small mb-4">{errorMsg}</p>
              <Link href="/signin" className="btn_1 mx-auto">
                تسجيل الدخول كمشرف
              </Link>
            </div>
          ) : data ? (
            <div>
              {/* Header Banner */}
              <div
                className="card border-0 shadow-sm p-4 p-md-5 rounded-4 mb-4"
                style={{
                  backgroundColor: "#ffffff",
                  border: "1px solid var(--border-color)",
                  borderRadius: "24px",
                }}
              >
                <div className="d-flex flex-column flex-md-row justify-content-between align-items-md-center gap-3">
                  <div>
                    <span
                      className="d-inline-flex align-items-center gap-2 px-3 py-1.5 rounded-pill fw-bold mb-3"
                      style={{
                        backgroundColor: "var(--bg-alt)",
                        color: "var(--brand-action)",
                        fontSize: "12px",
                        border: "1px solid var(--accent-mint)",
                      }}
                    >
                      <i className="fa-solid fa-shield-halved"></i>
                      المكتب الفني لأعمال اللاندسكيب • إدارة الأكاديمية
                    </span>

                    <h1 className="fw-black mb-2" style={{ color: "var(--brand-primary)", fontSize: "2rem" }}>
                      منظومة الدفعات التدريبية والاشتراكات
                    </h1>
                    <p className="text-muted small mb-0">
                      إدارة الأفواج التدريبية لكل كورس، ومتابعة روابط الدعوة، وسعة المقاعد، وتراخيص المحتوى.
                    </p>
                  </div>

                  <div className="d-flex align-items-center gap-2 flex-wrap">
                    <Link
                      href="/admin/academy/certificates"
                      className="btn btn-outline-warning rounded-pill px-3.5 py-2 small fw-bold text-dark d-flex align-items-center gap-2 shadow-sm"
                      style={{ border: "1px solid #f59e0b" }}
                    >
                      <i className="fa-solid fa-award text-warning"></i>
                      إدارة الشهادات والاعتمادات
                    </Link>
                    <span className="badge px-3 py-2 rounded-pill fw-bold" style={{ backgroundColor: "#ede9fe", color: "#6d28d9" }}>
                      <i className="fa-solid fa-crown me-1"></i> مشرف عام (SUPERVISOR)
                    </span>
                  </div>
                </div>
              </div>

              {/* 6 Key Stats Cards */}
              <div className="row g-3 mb-5">
                <div className="col-6 col-lg-2">
                  <div className="card border-0 shadow-sm p-3 rounded-4 text-center h-100" style={{ backgroundColor: "#ffffff", border: "1px solid var(--border-color)" }}>
                    <div className="text-muted small fw-bold mb-1">إجمالي الدفعات</div>
                    <div className="fs-3 fw-black" style={{ color: "var(--brand-primary)" }}>{data.stats.total_rounds}</div>
                    <div className="text-muted small"><i className="fa-solid fa-layer-group text-muted"></i> كل الأفواج</div>
                  </div>
                </div>

                <div className="col-6 col-lg-2">
                  <div className="card border-0 shadow-sm p-3 rounded-4 text-center h-100" style={{ backgroundColor: "#ffffff", border: "1px solid var(--border-color)" }}>
                    <div className="text-muted small fw-bold mb-1">دفعات نشطة</div>
                    <div className="fs-3 fw-black text-success">{data.stats.active_rounds}</div>
                    <div className="text-success small fw-bold"><i className="fa-solid fa-circle text-success" style={{ fontSize: "8px" }}></i> جارية الآن</div>
                  </div>
                </div>

                <div className="col-6 col-lg-2">
                  <div className="card border-0 shadow-sm p-3 rounded-4 text-center h-100" style={{ backgroundColor: "#ffffff", border: "1px solid var(--border-color)" }}>
                    <div className="text-muted small fw-bold mb-1">قيد الإعداد (مسودة)</div>
                    <div className="fs-3 fw-black text-warning">{data.stats.draft_rounds}</div>
                    <div className="text-warning small fw-bold"><i className="fa-solid fa-clock"></i> حجز مسبق</div>
                  </div>
                </div>

                <div className="col-6 col-lg-2">
                  <div className="card border-0 shadow-sm p-3 rounded-4 text-center h-100" style={{ backgroundColor: "#ffffff", border: "1px solid var(--border-color)" }}>
                    <div className="text-muted small fw-bold mb-1">دفعات مكتملة</div>
                    <div className="fs-3 fw-black text-muted">{data.stats.closed_rounds}</div>
                    <div className="text-muted small"><i className="fa-solid fa-lock"></i> مغلقة</div>
                  </div>
                </div>

                <div className="col-6 col-lg-2">
                  <div className="card border-0 shadow-sm p-3 rounded-4 text-center h-100" style={{ backgroundColor: "#ffffff", border: "1px solid var(--border-color)" }}>
                    <div className="text-muted small fw-bold mb-1">الطلاب بالدفعات</div>
                    <div className="fs-3 fw-black" style={{ color: "var(--brand-action)" }}>{data.stats.total_students}</div>
                    <div className="text-muted small"><i className="fa-solid fa-users"></i> متدربون مسجلون</div>
                  </div>
                </div>

                <div className="col-6 col-lg-2">
                  <div className="card border-0 shadow-sm p-3 rounded-4 text-center h-100" style={{ backgroundColor: "#ffffff", border: "1px solid var(--border-color)" }}>
                    <div className="text-muted small fw-bold mb-1">نسبة الإشغال</div>
                    <div className="fs-3 fw-black text-primary">{data.stats.occupancy_pct}%</div>
                    <div className="text-muted small">من السعة الكلية</div>
                  </div>
                </div>
              </div>

              {/* Courses Grid Section */}
              <div className="card border-0 shadow-sm p-4 p-md-5 rounded-4" style={{ backgroundColor: "#ffffff", border: "1px solid var(--border-color)", borderRadius: "24px" }}>
                <div className="d-flex justify-content-between align-items-center mb-4">
                  <div>
                    <h3 className="fw-black mb-1 d-flex align-items-center gap-2" style={{ color: "var(--brand-primary)" }}>
                      <i className="fa-solid fa-book-bookmark text-success"></i>
                      الكورسات والأفواج التابعة
                    </h3>
                    <p className="text-muted small mb-0">اختر الكورس لإدارة دفعاته، وإنشاء روابط الدعوة، وتحديد متطلبات المشاريع.</p>
                  </div>
                </div>

                <div className="row g-4">
                  {data.courses.map((course) => (
                    <div className="col-md-6 col-lg-4" key={course.uuid}>
                      <div
                        className="card border-0 shadow-sm p-4 rounded-4 h-100 d-flex flex-column justify-content-between"
                        style={{ backgroundColor: "var(--bg-page)", border: "1px solid var(--border-color)", borderRadius: "20px" }}
                      >
                        <div>
                          <div className="d-flex justify-content-between align-items-start mb-2">
                            <span className="badge bg-light text-muted border px-2.5 py-1 rounded-3">
                              {course.rounds_count} دفعة مسجلة
                            </span>
                          </div>

                          <h5 className="fw-bold mb-2" style={{ color: "var(--brand-primary)" }}>
                            {course.title}
                          </h5>
                          <p className="text-muted small mb-3 text-truncate-2">
                            {course.description || "برنامج تدريبي متخصص في أعمال اللاندسكيب والمكتب الفني."}
                          </p>

                          <div className="d-flex gap-2 text-muted small mb-3">
                            <span className="badge bg-success-subtle text-success border border-success-subtle">
                              نشط: {course.active_rounds_count}
                            </span>
                            <span className="badge bg-warning-subtle text-warning-emphasis border border-warning">
                              مسودة: {course.draft_rounds_count}
                            </span>
                          </div>
                        </div>

                        <Link
                          href={`/admin/academy/courses/${course.uuid}/rounds`}
                          className="btn_1 w-100 text-center py-2.5 small fw-bold"
                          style={{ backgroundColor: "var(--brand-action)" }}
                        >
                          <i className="fa-solid fa-gear me-1"></i> إدارة الدفعات والروابط
                        </Link>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          ) : null}
        </div>
      </section>

      <Footer />
    </main>
  );
}
