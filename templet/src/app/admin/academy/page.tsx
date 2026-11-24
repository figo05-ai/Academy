"use client";

import { useEffect, useState } from "react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { apiRequest } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import AdminNavigation from "@/components/admin/AdminNavigation";

interface CourseItem {
  uuid: string;
  title: string;
  description?: string;
  price: number;
  image_url?: string | null;
  rounds_count: number;
  active_rounds_count: number;
  draft_rounds_count: number;
  closed_rounds_count: number;
  archived_rounds_count: number;
  sessions_count: number;
  legacy_students_count: number;
  round_students_count: number;
  total_students_count: number;
}

interface OperationalWarning {
  type: "warning" | "info" | "notice";
  severity: "high" | "medium";
  icon: string;
  title: string;
  description: string;
  count: number;
  link: string;
}

interface RecentAuditLog {
  uuid: string;
  action: string;
  entity_type: string;
  admin_name: string;
  created_at: string;
  created_at_human: string;
}

interface AdminOverviewData {
  is_supervisor: boolean;
  stats: {
    // Rounds
    total_rounds: number;
    active_rounds: number;
    draft_rounds: number;
    closed_rounds: number;
    archived_rounds: number;
    // Courses
    total_courses: number;
    courses_with_active_rounds: number;
    courses_without_rounds: number;
    // Students & Capacity
    round_students_count: number;
    legacy_students_count: number;
    total_students: number;
    total_registered_students: number;
    total_capacity: number;
    active_enrolled: number;
    occupancy_pct: number;
    // Projects
    pending_project_reviews: number;
    approved_projects: number;
    published_projects: number;
    changes_requested_projects: number;
    // Certificates
    pending_certificate_requests: number;
    issued_certificates: number;
    pending_historical_claims: number;
    approved_historical_claims: number;
    // Questionnaires
    total_questionnaire_submissions: number;
  };
  warnings: OperationalWarning[];
  recent_audit_logs: RecentAuditLog[];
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

  // Readable Arabic mapping for audit actions
  const getActionLabel = (action: string) => {
    const map: Record<string, string> = {
      round_created: "إنشاء دفعة تدريبية جديدة",
      round_updated: "تحديث بيانات دفعة تدريبية",
      round_activated: "تفعيل الدفعة التدريبية",
      round_closed: "إغلاق الدفعة التدريبية",
      round_archived: "أرشفة الدفعة التدريبية",
      round_reopened: "إعادة فتح الدفعة التدريبية",
      student_enrolled_manually: "تسجيل يدوي لمتدرب في دفعة",
      enrollment_cancelled: "إلغاء اشتراك متدرب في دفعة",
      enrollment_reactivated: "إعادة تفعيل اشتراك متدرب",
      course_created: "إنشاء دورة تدريبية جديدة",
      course_updated: "تعديل دورة تدريبية",
      course_deleted: "حذف دورة تدريبية",
      certificate_issued: "إصدار شهادة تخرج معتمدة",
      historical_certificate_imported: "استيراد شهادة تاريخية",
      claim_reviewed: "مراجعة مطالبة شهادة سابقة",
      project_reviewed: "مراجعة مشروع تخرج",
      session_created: "إضافة محاضرة جديدة",
      session_updated: "تعديل محاضرة",
      session_deleted: "حذف محاضرة",
      official_english_name_corrected: "تصحيح الاسم الإنجليزي المعتمد",
    };
    return map[action] || action;
  };

  return (
    <main className="main-wrapper" dir="rtl">
      <Header />

      <section className="section_padding" style={{ backgroundColor: "var(--bg-page)", minHeight: "85vh" }}>
        <div className="container">
          {/* Navigation Bar */}
          <AdminNavigation
            currentSection="overview"
            breadcrumbs={[{ label: "لوحة التحكم الرئيسية" }]}
          />

          {loading ? (
            <div className="card border-0 shadow-sm p-5 text-center rounded-4 mx-auto" style={{ maxWidth: "600px" }}>
              <div className="spinner-border text-success mx-auto mb-3" role="status"></div>
              <p className="text-muted small">جاري تحميل منظومة إدارة الأكاديمية وسجلات قاعدة البيانات...</p>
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
                      المكتب الفني لأعمال اللاندسكيب • مركز الإدارة الموحد
                    </span>

                    <h1 className="fw-black mb-2" style={{ color: "var(--brand-primary)", fontSize: "2.1rem" }}>
                      مركز قيادة وإدارة الأكاديمية
                    </h1>
                    <p className="text-muted small mb-0">
                      متابعة مؤشرات الأداء الحقيقية، الدفعات الجارية، طلبات الشهادات، ومراجعات مشاريع التخرج المستخرجة من قاعدة البيانات.
                    </p>
                  </div>

                  <div className="d-flex align-items-center gap-2 flex-wrap">
                    <Link
                      href="/admin/academy/courses"
                      className="btn btn-outline-success rounded-pill px-3.5 py-2 small fw-bold d-flex align-items-center gap-2 shadow-sm"
                      style={{ border: "1px solid var(--brand-action)", color: "var(--brand-action)" }}
                    >
                      <i className="fa-solid fa-book-bookmark"></i>
                      إدارة الكورسات والمحتوى
                    </Link>

                    <Link
                      href="/admin/academy/certificates"
                      className="btn btn-outline-warning rounded-pill px-3.5 py-2 small fw-bold text-dark d-flex align-items-center gap-2 shadow-sm"
                      style={{ border: "1px solid #f59e0b" }}
                    >
                      <i className="fa-solid fa-award text-warning"></i>
                      الشهادات والاعتمادات
                    </Link>
                  </div>
                </div>
              </div>

              {/* OPERATIONAL WARNINGS SECTION */}
              {data.warnings && data.warnings.length > 0 && (
                <div className="mb-4">
                  <h5 className="fw-bold mb-3 d-flex align-items-center gap-2" style={{ color: "var(--brand-primary)", fontSize: "1.1rem" }}>
                    <i className="fa-solid fa-bell text-warning"></i>
                    تنبيهات تشغيلية تتطلب المتابعة الفورية ({data.warnings.length})
                  </h5>

                  <div className="row g-3">
                    {data.warnings.map((w, idx) => (
                      <div key={idx} className="col-md-6 col-lg-4">
                        <Link
                          href={w.link}
                          className="card border-0 p-3 rounded-4 shadow-sm text-decoration-none h-100 d-flex flex-column justify-content-between transition-all"
                          style={{
                            backgroundColor: w.type === "warning" ? "#fffbeb" : "#eff6ff",
                            border: w.type === "warning" ? "1px solid #fde68a" : "1px solid #bfdbfe",
                          }}
                        >
                          <div>
                            <div className="d-flex justify-content-between align-items-center mb-2">
                              <span
                                className={`badge rounded-pill px-2.5 py-1 fw-bold ${
                                  w.type === "warning" ? "bg-warning text-dark" : "bg-primary text-white"
                                }`}
                              >
                                {w.count} معلق
                              </span>
                              <i className={`fa-solid ${w.icon} text-muted`}></i>
                            </div>
                            <h6 className="fw-bold mb-1 text-dark">{w.title}</h6>
                            <p className="text-muted small mb-0" style={{ fontSize: "12.5px" }}>
                              {w.description}
                            </p>
                          </div>
                          <div className="pt-2 mt-2 border-top text-end small fw-bold" style={{ color: "var(--brand-action)" }}>
                            اتخاذ إجراء الآن <i className="fa-solid fa-arrow-left ms-1"></i>
                          </div>
                        </Link>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* 6 MAIN METRICS CLUSTERS */}
              <div className="row g-3 mb-4">
                {/* 1. Courses Cluster */}
                <div className="col-12 col-md-6 col-lg-4">
                  <div className="card border-0 shadow-sm p-4 rounded-4 h-100" style={{ backgroundColor: "#ffffff", border: "1px solid var(--border-color)" }}>
                    <div className="d-flex justify-content-between align-items-center mb-3">
                      <span className="fw-bold small text-muted">الكورسات التدريبية</span>
                      <div className="p-2 rounded-circle bg-light text-success">
                        <i className="fa-solid fa-book-bookmark"></i>
                      </div>
                    </div>
                    <div className="d-flex align-items-baseline gap-2 mb-2">
                      <span className="fs-2 fw-black" style={{ color: "var(--brand-primary)" }}>{data.stats.total_courses}</span>
                      <span className="text-muted small">دورة مسجلة</span>
                    </div>
                    <div className="d-flex flex-wrap gap-2 text-muted small mt-auto pt-2 border-top">
                      <span className="badge bg-success-subtle text-success border border-success-subtle">
                        نشطة: {data.stats.courses_with_active_rounds}
                      </span>
                      <span className="badge bg-secondary-subtle text-secondary border">
                        بدون دفعات: {data.stats.courses_without_rounds}
                      </span>
                    </div>
                  </div>
                </div>

                {/* 2. Rounds Cluster */}
                <div className="col-12 col-md-6 col-lg-4">
                  <div className="card border-0 shadow-sm p-4 rounded-4 h-100" style={{ backgroundColor: "#ffffff", border: "1px solid var(--border-color)" }}>
                    <div className="d-flex justify-content-between align-items-center mb-3">
                      <span className="fw-bold small text-muted">الأفواج والدفعات</span>
                      <div className="p-2 rounded-circle bg-light text-primary">
                        <i className="fa-solid fa-layer-group"></i>
                      </div>
                    </div>
                    <div className="d-flex align-items-baseline gap-2 mb-2">
                      <span className="fs-2 fw-black text-success">{data.stats.active_rounds}</span>
                      <span className="text-muted small">جارية من إجمالي {data.stats.total_rounds}</span>
                    </div>
                    <div className="d-flex flex-wrap gap-1.5 text-muted small mt-auto pt-2 border-top">
                      <span className="badge bg-warning-subtle text-warning-emphasis border border-warning">
                        مسودة: {data.stats.draft_rounds}
                      </span>
                      <span className="badge bg-secondary-subtle text-secondary border">
                        مكتملة: {data.stats.closed_rounds}
                      </span>
                      <span className="badge bg-dark-subtle text-dark border">
                        مؤرشفة: {data.stats.archived_rounds}
                      </span>
                    </div>
                  </div>
                </div>

                {/* 3. Students & Capacity Cluster */}
                <div className="col-12 col-md-6 col-lg-4">
                  <div className="card border-0 shadow-sm p-4 rounded-4 h-100" style={{ backgroundColor: "#ffffff", border: "1px solid var(--border-color)" }}>
                    <div className="d-flex justify-content-between align-items-center mb-3">
                      <span className="fw-bold small text-muted">المتدربون ونسبة الإشغال</span>
                      <div className="p-2 rounded-circle bg-light text-info">
                        <i className="fa-solid fa-users"></i>
                      </div>
                    </div>
                    <div className="d-flex align-items-baseline gap-2 mb-2">
                      <span className="fs-2 fw-black" style={{ color: "var(--brand-action)" }}>{data.stats.total_students}</span>
                      <span className="text-muted small">طالب نشط ({data.stats.occupancy_pct}% إشغال)</span>
                    </div>
                    <div className="d-flex flex-wrap gap-2 text-muted small mt-auto pt-2 border-top">
                      <span className="badge bg-light text-dark border">
                        بالدفعات: {data.stats.round_students_count}
                      </span>
                      <span className="badge bg-light text-dark border">
                        سجلات قديمة: {data.stats.legacy_students_count}
                      </span>
                    </div>
                  </div>
                </div>

                {/* 4. Projects Cluster */}
                <div className="col-12 col-md-6 col-lg-4">
                  <div className="card border-0 shadow-sm p-4 rounded-4 h-100" style={{ backgroundColor: "#ffffff", border: "1px solid var(--border-color)" }}>
                    <div className="d-flex justify-content-between align-items-center mb-3">
                      <span className="fw-bold small text-muted">مشاريع التخرج والمعرض</span>
                      <div className="p-2 rounded-circle bg-light text-warning">
                        <i className="fa-solid fa-laptop-code"></i>
                      </div>
                    </div>
                    <div className="d-flex align-items-baseline gap-2 mb-2">
                      <span className="fs-2 fw-black text-warning">{data.stats.pending_project_reviews}</span>
                      <span className="text-muted small">بانتظار المراجعة</span>
                    </div>
                    <div className="d-flex flex-wrap gap-2 text-muted small mt-auto pt-2 border-top">
                      <span className="badge bg-success-subtle text-success border border-success-subtle">
                        معتمد: {data.stats.approved_projects}
                      </span>
                      <span className="badge bg-primary-subtle text-primary border border-primary-subtle">
                        منشور بالمعرض: {data.stats.published_projects}
                      </span>
                    </div>
                  </div>
                </div>

                {/* 5. Certificates Cluster */}
                <div className="col-12 col-md-6 col-lg-4">
                  <div className="card border-0 shadow-sm p-4 rounded-4 h-100" style={{ backgroundColor: "#ffffff", border: "1px solid var(--border-color)" }}>
                    <div className="d-flex justify-content-between align-items-center mb-3">
                      <span className="fw-bold small text-muted">الشهادات والاعتمادات</span>
                      <div className="p-2 rounded-circle bg-light text-warning">
                        <i className="fa-solid fa-award"></i>
                      </div>
                    </div>
                    <div className="d-flex align-items-baseline gap-2 mb-2">
                      <span className="fs-2 fw-black text-primary">{data.stats.issued_certificates}</span>
                      <span className="text-muted small">شهادة مصدرة</span>
                    </div>
                    <div className="d-flex flex-wrap gap-2 text-muted small mt-auto pt-2 border-top">
                      <span className="badge bg-warning-subtle text-warning-emphasis border border-warning">
                        طلبات معلقة: {data.stats.pending_certificate_requests}
                      </span>
                      <span className="badge bg-info-subtle text-info-emphasis border border-info">
                        مطالبات تاريخية: {data.stats.pending_historical_claims}
                      </span>
                    </div>
                  </div>
                </div>

                {/* 6. Questionnaires Cluster */}
                <div className="col-12 col-md-6 col-lg-4">
                  <div className="card border-0 shadow-sm p-4 rounded-4 h-100" style={{ backgroundColor: "#ffffff", border: "1px solid var(--border-color)" }}>
                    <div className="d-flex justify-content-between align-items-center mb-3">
                      <span className="fw-bold small text-muted">تقييمات واستبيانات الجودة</span>
                      <div className="p-2 rounded-circle bg-light text-success">
                        <i className="fa-solid fa-clipboard-question"></i>
                      </div>
                    </div>
                    <div className="d-flex align-items-baseline gap-2 mb-2">
                      <span className="fs-2 fw-black" style={{ color: "var(--brand-primary)" }}>{data.stats.total_questionnaire_submissions}</span>
                      <span className="text-muted small">استبيان مكتمل</span>
                    </div>
                    <div className="d-flex flex-wrap gap-2 text-muted small mt-auto pt-2 border-top">
                      <span className="badge bg-light text-muted border">
                        إلزامي قبل استلام الشهادة
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* COURSES & ROUNDS OVERVIEW TABLE / GRID */}
              <div
                className="card border-0 shadow-sm p-4 p-md-5 rounded-4 mb-5"
                style={{
                  backgroundColor: "#ffffff",
                  border: "1px solid var(--border-color)",
                  borderRadius: "24px",
                }}
              >
                <div className="d-flex flex-column flex-md-row justify-content-between align-items-md-center gap-3 mb-4">
                  <div>
                    <h3 className="fw-black mb-1 d-flex align-items-center gap-2" style={{ color: "var(--brand-primary)" }}>
                      <i className="fa-solid fa-book-bookmark text-success"></i>
                      الكورسات التدريبية والأفواج التابعة
                    </h3>
                    <p className="text-muted small mb-0">اختر الكورس لإدارة دفعاته، روابط الدعوة، والمحاضرات.</p>
                  </div>

                  <Link
                    href="/admin/academy/courses"
                    className="btn btn-outline-success rounded-pill px-4 py-2 small fw-bold text-nowrap"
                    style={{ border: "1px solid var(--brand-action)", color: "var(--brand-action)" }}
                  >
                    عرض وإدارة جميع الكورسات ({data.courses.length})
                  </Link>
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
                            <span className="badge bg-white text-dark border px-2 py-0.5 rounded-pill small">
                              {course.sessions_count} محاضرات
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
                            <span className="badge bg-info-subtle text-info-emphasis border border-info">
                              {course.total_students_count} طالب
                            </span>
                          </div>
                        </div>

                        <div className="d-grid gap-2">
                          <Link
                            href={`/admin/academy/courses/${course.uuid}/rounds`}
                            className="btn_1 text-center py-2.5 small fw-bold"
                            style={{ backgroundColor: "var(--brand-action)" }}
                          >
                            <i className="fa-solid fa-layer-group me-1"></i> إدارة الدفعات والروابط
                          </Link>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* RECENT ADMINISTRATIVE ACTIONS (AUDIT LOGS) */}
              {data.recent_audit_logs && data.recent_audit_logs.length > 0 && (
                <div
                  className="card border-0 shadow-sm p-4 p-md-5 rounded-4"
                  style={{
                    backgroundColor: "#ffffff",
                    border: "1px solid var(--border-color)",
                    borderRadius: "24px",
                  }}
                >
                  <div className="d-flex justify-content-between align-items-center mb-4">
                    <div>
                      <h4 className="fw-black mb-1 d-flex align-items-center gap-2" style={{ color: "var(--brand-primary)" }}>
                        <i className="fa-solid fa-clock-rotate-left text-primary"></i>
                        سجل العمليات والتدقيق الأخير (Audit Log)
                      </h4>
                      <p className="text-muted small mb-0">توثيق العمليات الحساسة وإجراءات المشرفين المسجلة في قاعدة البيانات.</p>
                    </div>
                  </div>

                  <div className="table-responsive">
                    <table className="table table-hover align-middle mb-0" style={{ fontSize: "13.5px" }}>
                      <thead className="table-light">
                        <tr>
                          <th className="py-2.5 ps-3">الإجراء المنفذ</th>
                          <th className="py-2.5">الكيان المستهدف</th>
                          <th className="py-2.5">المسؤول</th>
                          <th className="py-2.5">التوقيت</th>
                        </tr>
                      </thead>
                      <tbody>
                        {data.recent_audit_logs.map((log) => (
                          <tr key={log.uuid}>
                            <td className="ps-3 py-3 fw-bold" style={{ color: "var(--brand-primary)" }}>
                              <i className="fa-solid fa-circle-dot text-success me-2" style={{ fontSize: "8px" }}></i>
                              {getActionLabel(log.action)}
                            </td>
                            <td>
                              <span className="badge bg-light text-muted border px-2 py-1 rounded-2">
                                {log.entity_type}
                              </span>
                            </td>
                            <td>
                              <span className="fw-bold">{log.admin_name}</span>
                            </td>
                            <td className="text-muted small">
                              {log.created_at_human || new Date(log.created_at).toLocaleString("ar-EG")}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>
          ) : null}
        </div>
      </section>

      <Footer />
    </main>
  );
}
