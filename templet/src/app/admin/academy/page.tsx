"use client";

import { useEffect, useState } from "react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { apiRequest } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import AdminNavigation from "@/components/admin/AdminNavigation";
import { useFeedback } from "@/components/ui/FeedbackProvider";
import { ErrorState, LoadingState, PageHeader, PageShell } from "@/components/ui/PagePrimitives";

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
  system_health?: {
    database: {
      status: string;
      name: string;
      latency_ms: number;
    };
    storage: {
      status: string;
      disk: string;
    };
    queue_worker: {
      status: string;
      pending_jobs: number;
      failed_jobs: number;
    };
    cad_licensing: {
      status: string;
      active_licenses: {
        autocad: number;
        sketchup: number;
        maxtree: number;
      };
      expired_licenses?: {
        autocad: number;
        sketchup: number;
        maxtree: number;
      };
      total_licenses?: {
        autocad: number;
        sketchup: number;
        maxtree: number;
      };
    };
    runtime: {
      php_version: string;
      laravel_version: string;
      memory_usage_mb: number;
    };
  };
}

export default function AdminAcademyOverviewPage() {
  const router = useRouter();
  const { user, loading: authLoading } = useAuth();
  const feedback = useFeedback();
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<AdminOverviewData | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Queue & Failed Jobs Modal State
  const [queueModalOpen, setQueueModalOpen] = useState(false);
  const [queueLoading, setQueueLoading] = useState(false);
  const [queueActionRunning, setQueueActionRunning] = useState(false);
  const [failedJobs, setFailedJobs] = useState<Array<{
    id: number;
    uuid: string;
    queue: string;
    name: string;
    exception_summary: string;
    exception_full: string;
    failed_at: string;
  }>>([]);
  const [queueSuccessMsg, setQueueSuccessMsg] = useState<string | null>(null);
  const [queueErrorMsg, setQueueErrorMsg] = useState<string | null>(null);

  const loadFailedJobs = async () => {
    setQueueLoading(true);
    setQueueErrorMsg(null);
    try {
      const res = await apiRequest<{ data: { failed_jobs: any[] } }>("/v1/admin/queue/failed-jobs");
      if (res.ok && res.data?.data?.failed_jobs) {
        setFailedJobs(res.data.data.failed_jobs);
      }
    } catch {
      // ignore
    }
    setQueueLoading(false);
  };

  const handleOpenQueueModal = () => {
    setQueueModalOpen(true);
    setQueueSuccessMsg(null);
    setQueueErrorMsg(null);
    loadFailedJobs();
  };

  const handleRetryJob = async (id: number) => {
    setQueueActionRunning(true);
    setQueueErrorMsg(null);
    const res = await apiRequest(`/v1/admin/queue/failed-jobs/${id}/retry`, { method: "POST" });
    if (res.ok) {
      setQueueSuccessMsg(`تمت إعادة جدولة المهمة [#${id}] بنجاح.`);
      await loadFailedJobs();
      await loadOverview();
    } else {
      setQueueErrorMsg(res.message || "تعذر إعادة جدولة المهمة.");
    }
    setQueueActionRunning(false);
  };

  const handleForgetJob = async (id: number) => {
    const accepted = await feedback.confirm({
      title: "حذف المهمة المتعثرة",
      message: `سيتم حذف المهمة [#${id}] نهائياً من سجل المهام المتعثرة. لا يمكن التراجع عن هذا الإجراء.`,
      confirmLabel: "حذف المهمة",
      destructive: true,
    });
    if (!accepted) return;
    setQueueActionRunning(true);
    setQueueErrorMsg(null);
    const res = await apiRequest(`/v1/admin/queue/failed-jobs/${id}`, { method: "DELETE" });
    if (res.ok) {
      setQueueSuccessMsg(`تم حذف المهمة [#${id}] بنجاح.`);
      await loadFailedJobs();
      await loadOverview();
    } else {
      setQueueErrorMsg(res.message || "تعذر حذف المهمة.");
    }
    setQueueActionRunning(false);
  };

  const handleRetryAllJobs = async () => {
    setQueueActionRunning(true);
    setQueueErrorMsg(null);
    const res = await apiRequest("/v1/admin/queue/failed-jobs/retry-all", { method: "POST" });
    if (res.ok) {
      setQueueSuccessMsg("تمت إعادة جدولة جميع المهام الفاشلة بنجاح.");
      await loadFailedJobs();
      await loadOverview();
    } else {
      setQueueErrorMsg(res.message || "تعذر إعادة جدولة المهام.");
    }
    setQueueActionRunning(false);
  };

  const handleFlushJobs = async () => {
    const accepted = await feedback.confirm({
      title: "تفريغ جميع المهام المتعثرة",
      message: "سيتم حذف جميع المهام المتعثرة نهائياً من الطابور. لا يمكن التراجع عن هذا الإجراء.",
      confirmLabel: "تفريغ الطابور",
      destructive: true,
    });
    if (!accepted) return;
    setQueueActionRunning(true);
    setQueueErrorMsg(null);
    const res = await apiRequest("/v1/admin/queue/failed-jobs/flush", { method: "POST" });
    if (res.ok) {
      setQueueSuccessMsg("تم تفريغ وحذف جميع المهام المتعثرة بنجاح.");
      await loadFailedJobs();
      await loadOverview();
    } else {
      setQueueErrorMsg(res.message || "تعذر تفريغ المهام المتعثرة.");
    }
    setQueueActionRunning(false);
  };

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
        setErrorMsg("لا تملك صلاحية المشرف للوصول إلى لوحة إدارة الأكاديمية. يرجى استخدام حساب إداري مخوّل.");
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
      session_created: "إضافة محاضرة جديدة",
      session_updated: "تعديل محاضرة",
      session_deleted: "حذف محاضرة",
      official_english_name_corrected: "تصحيح الاسم الإنجليزي المعتمد",
      project_submitted: "تسليم مشروع تخرج",
      project_resubmitted: "إعادة تسليم مشروع التخرج",
      project_reviewed: "مراجعة مشروع تخرج",
      project_published_to_gallery: "نشر المشروع في المعرض",
      project_unpublished_from_gallery: "إلغاء نشر المشروع من المعرض",
      student_enrolled_via_link: "تسجيل متدرب عبر رابط دعوة",
      certificate_request_created: "إنشاء طلب استحقاق شهادة",
    };
    return map[action] || "عملية إدارية موثقة";
  };

  const getEntityLabel = (entityType: string) => {
    const map: Record<string, string> = {
      Round: "دفعة تدريبية",
      Course: "دورة تدريبية",
      RoundEnrollment: "اشتراك متدرب",
      Certificate: "شهادة",
      CertificateRequest: "طلب استحقاق شهادة",
      StudentProjectSubmission: "مشروع تخرج",
      RoundInvitationLink: "رابط دعوة",
      User: "حساب مستخدم",
      Tool: "أداة هندسية",
      Session: "محاضرة",
    };
    return map[entityType] || "عنصر داخل المنصة";
  };

  return (
    <main className="main-wrapper" dir="rtl">
      <Header />

      <PageShell className="admin-overview-page">
          {/* Navigation Bar */}
          <AdminNavigation
            currentSection="overview"
            breadcrumbs={[{ label: "لوحة التحكم الرئيسية" }]}
          />

          {loading ? (
            <LoadingState message="جارٍ تحميل منظومة إدارة الأكاديمية..." />
          ) : errorMsg && !data ? (
            <ErrorState title="تعذر الوصول لمنظومة الإدارة" message={errorMsg} actionHref="/signin" actionLabel="تسجيل الدخول كمشرف" />
          ) : data ? (
            <div>
              <PageHeader
                eyebrow="المكتب الفني لأعمال اللآندسكيب • مركز الإدارة الموحد"
                eyebrowIcon="fa-solid fa-shield-halved"
                title="مركز قيادة وإدارة الأكاديمية"
                description="متابعة مؤشرات الأداء، الدفعات الجارية، طلبات الشهادات، ومراجعات مشاريع التخرج المستخرجة من قاعدة البيانات."
                meta={<>
                  <span className="badge bg-light text-dark border">الكورسات: {data.stats.total_courses}</span>
                  <span className="badge bg-success-subtle text-success border border-success-subtle">الدفعات الجارية: {data.stats.active_rounds}</span>
                </>}
                actions={<>
                    <Link
                      href="/admin/academy/courses"
                      className="ui-btn ui-btn-secondary"
                      style={{ border: "1px solid var(--brand-action)", color: "var(--brand-action)" }}
                    >
                      <i className="fa-solid fa-book-bookmark" aria-hidden="true"></i>
                      إدارة الكورسات والمحتوى
                    </Link>

                    <Link
                      href="/admin/academy/certificates"
                      className="ui-btn ui-btn-secondary"
                      style={{ border: "1px solid #f59e0b" }}
                    >
                      <i className="fa-solid fa-award text-warning" aria-hidden="true"></i>
                      الشهادات والاعتمادات
                    </Link>
                </>}
              />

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
                            {course.description || "برنامج تدريبي متخصص في أعمال اللآندسكيب والمكتب الفني."}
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

              {/* SYSTEM HEALTH & OPERATIONAL MONITORING */}
              {data.system_health && (
                <div
                  className="card border-0 shadow-sm p-4 p-md-5 rounded-4 mb-5"
                  style={{
                    backgroundColor: "#ffffff",
                    border: "1px solid var(--border-color)",
                    borderRadius: "24px",
                  }}
                >
                  <div className="d-flex justify-content-between align-items-center mb-4">
                    <div>
                      <h4 className="fw-black mb-1 d-flex align-items-center gap-2" style={{ color: "var(--brand-primary)" }}>
                        <i className="fa-solid fa-heart-pulse text-success"></i>
                        المراقبة التشغيلية وحالة النظام
                      </h4>
                      <p className="text-muted small mb-0">مؤشرات الجاهزية التحتية للخادم، اتصالات MySQL، وسير عمل التراخيص.</p>
                    </div>
                    <span className="badge bg-success-subtle text-success px-3 py-2 rounded-pill small fw-bold">
                      <i className="fa-solid fa-circle-check me-1"></i> النظام يعمل بكفاءة
                    </span>
                  </div>

                  <div className="row g-3">
                    {/* Database Health Card */}
                    <div className="col-md-6 col-lg-3">
                      <div className="p-3 rounded-4 border bg-light h-100">
                        <div className="d-flex justify-content-between align-items-center mb-2">
                          <span className="text-muted small fw-bold">قاعدة البيانات</span>
                          <span className="badge bg-success rounded-pill px-2 py-0.5" style={{ fontSize: "11px" }}>
                            {data.system_health.database.status === "healthy" ? "متصلة" : "منقطعة"}
                          </span>
                        </div>
                        <div className="fw-bold text-dark fs-6 mb-1 text-truncate">
                          قاعدة البيانات الرئيسية
                        </div>
                        <div className="small text-muted">
                          زمن الاستجابة: <span className="fw-bold text-success">{data.system_health.database.latency_ms} ms</span>
                        </div>
                      </div>
                    </div>

                    {/* Storage Health Card */}
                    <div className="col-md-6 col-lg-3">
                      <div className="p-3 rounded-4 border bg-light h-100">
                        <div className="d-flex justify-content-between align-items-center mb-2">
                          <span className="text-muted small fw-bold">نظام التخزين والملفات</span>
                          <span className="badge bg-success rounded-pill px-2 py-0.5" style={{ fontSize: "11px" }}>
                            {data.system_health.storage.status === "healthy" ? "جاهز للكتابة" : "للقراءة فقط"}
                          </span>
                        </div>
                        <div className="fw-bold text-dark fs-6 mb-1">
                          قرص {data.system_health.storage.disk}
                        </div>
                        <div className="small text-muted">
                          تخزين الشهادات والمشاريع: <span className="fw-bold text-success">متاح</span>
                        </div>
                      </div>
                    </div>

                    {/* Queue Worker Health Card */}
                    <div className="col-md-6 col-lg-3">
                      <div className="p-3 rounded-4 border bg-light h-100 d-flex flex-column justify-content-between">
                        <div>
                          <div className="d-flex justify-content-between align-items-center mb-2">
                            <span className="text-muted small fw-bold">طابور المهام (Queue)</span>
                            <span
                              className={`badge rounded-pill px-2 py-0.5 ${
                                data.system_health.queue_worker.failed_jobs > 0 ? "bg-danger" : "bg-success"
                              }`}
                              style={{ fontSize: "11px" }}
                            >
                              {data.system_health.queue_worker.failed_jobs > 0 ? "تحذير" : "سليم"}
                            </span>
                          </div>
                          <div className="fw-bold text-dark fs-6 mb-1">
                            {data.system_health.queue_worker.pending_jobs} مهام قيد الانتظار
                          </div>
                          <div className="small text-muted mb-2">
                            المهام المتعثرة: <span className="fw-bold text-danger">{data.system_health.queue_worker.failed_jobs}</span>
                          </div>
                        </div>
                        <button
                          onClick={handleOpenQueueModal}
                          className="btn btn-sm btn-outline-dark rounded-pill px-3 py-1 small fw-bold w-100 d-flex align-items-center justify-content-center gap-1.5"
                        >
                          <i className="fa-solid fa-server"></i>
                          إدارة ومعالجة الطابور
                        </button>
                      </div>
                    </div>

                    {/* CAD Licensing Overview Card */}
                    <div className="col-md-6 col-lg-3">
                      <div className="p-3 rounded-4 border bg-light h-100">
                        <div className="d-flex justify-content-between align-items-center mb-2">
                          <span className="text-muted small fw-bold">تراخيص CAD السارية</span>
                          <span
                            className={`badge rounded-pill px-2 py-0.5 ${
                              data.system_health.cad_licensing.status === "operational"
                                ? "bg-success"
                                : data.system_health.cad_licensing.status === "degraded"
                                  ? "bg-warning text-dark"
                                  : "bg-danger"
                            }`}
                            style={{ fontSize: "11px" }}
                          >
                            {data.system_health.cad_licensing.status === "operational"
                              ? "مفعلة"
                              : data.system_health.cad_licensing.status === "degraded"
                                ? "تحذير"
                                : "متوقفة"}
                          </span>
                        </div>
                        <div className="d-flex justify-content-between small text-muted mb-1">
                          <span>AutoCAD: <strong className="text-dark">{data.system_health.cad_licensing.active_licenses.autocad}</strong></span>
                          <span>SketchUp: <strong className="text-dark">{data.system_health.cad_licensing.active_licenses.sketchup}</strong></span>
                          <span>Maxtree: <strong className="text-dark">{data.system_health.cad_licensing.active_licenses.maxtree}</strong></span>
                        </div>
                        <div className="small text-muted mb-1">
                          منتهية:{" "}
                          <span className="fw-semibold">
                            AutoCAD {data.system_health.cad_licensing.expired_licenses?.autocad ?? 0} •{" "}
                            SketchUp {data.system_health.cad_licensing.expired_licenses?.sketchup ?? 0} •{" "}
                            Maxtree {data.system_health.cad_licensing.expired_licenses?.maxtree ?? 0}
                          </span>
                        </div>
                        <div className="small text-muted">
                          PHP {data.system_health.runtime.php_version} • Laravel {data.system_health.runtime.laravel_version}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )}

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
                        سجل العمليات والتدقيق الأخير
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
                                {getEntityLabel(log.entity_type)}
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
      </PageShell>

      {/* Queue Worker & Failed Jobs Modal */}
      {queueModalOpen && (
        <div className="modal show d-block" style={{ backgroundColor: "rgba(0, 0, 0, 0.6)", zIndex: 1050 }} tabIndex={-1}>
          <div className="modal-dialog modal-dialog-centered modal-xl">
            <div className="modal-content border-0 rounded-4 shadow-lg overflow-hidden" dir="rtl">
              <div className="modal-header p-4 bg-dark text-white">
                <div className="d-flex align-items-center gap-2">
                  <i className="fa-solid fa-server text-warning fs-5"></i>
                  <div>
                    <h5 className="modal-title fw-bold mb-0">إدارة طابور المعالجة والمهام المتعثرة (Queue Worker)</h5>
                    <div className="small text-muted" style={{ fontSize: "12px" }}>
                      معالجة مهام توليد الشهادات، إرسال الإشعارات، والعمليات الخلفية للمنصة
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  className="btn-close btn-close-white"
                  onClick={() => setQueueModalOpen(false)}
                  disabled={queueActionRunning}
                ></button>
              </div>

              <div className="modal-body p-4">
                {/* Feedback Alerts */}
                {queueSuccessMsg && (
                  <div className="alert alert-success d-flex align-items-center justify-content-between rounded-3 p-3 mb-3 small">
                    <div className="d-flex align-items-center gap-2">
                      <i className="fa-solid fa-circle-check fs-5"></i>
                      <span>{queueSuccessMsg}</span>
                    </div>
                    <button type="button" className="btn-close" onClick={() => setQueueSuccessMsg(null)}></button>
                  </div>
                )}

                {queueErrorMsg && (
                  <div className="alert alert-danger d-flex align-items-center justify-content-between rounded-3 p-3 mb-3 small">
                    <div className="d-flex align-items-center gap-2">
                      <i className="fa-solid fa-triangle-exclamation fs-5"></i>
                      <span>{queueErrorMsg}</span>
                    </div>
                    <button type="button" className="btn-close" onClick={() => setQueueErrorMsg(null)}></button>
                  </div>
                )}

                {/* Queue Summary Banner */}
                <div className="d-flex justify-content-between align-items-center p-3 rounded-4 bg-light border mb-4 flex-wrap gap-2">
                  <div className="d-flex align-items-center gap-3">
                    <div>
                      <span className="text-muted small">المهام في الانتظار: </span>
                      <strong className="text-dark">{data?.system_health?.queue_worker?.pending_jobs ?? 0}</strong>
                    </div>
                    <span className="text-muted">|</span>
                    <div>
                      <span className="text-muted small">المهام المتعثرة (Failed): </span>
                      <strong className={failedJobs.length > 0 ? "text-danger" : "text-success"}>
                        {failedJobs.length}
                      </strong>
                    </div>
                    <span className="text-muted">|</span>
                    <div className="text-muted small">
                      المهلة الزمنية للعملية: <strong>60s (Timeout)</strong>
                    </div>
                  </div>

                  <div className="d-flex gap-2">
                    <button
                      onClick={loadFailedJobs}
                      disabled={queueLoading || queueActionRunning}
                      className="btn btn-sm btn-outline-secondary rounded-pill px-3"
                    >
                      <i className="fa-solid fa-rotate me-1"></i> تحديث
                    </button>
                    {failedJobs.length > 0 && (
                      <>
                        <button
                          onClick={handleRetryAllJobs}
                          disabled={queueActionRunning}
                          className="btn btn-sm btn-primary rounded-pill px-3 fw-bold"
                        >
                          <i className="fa-solid fa-play me-1"></i> إعادة محاولة الكل
                        </button>
                        <button
                          onClick={handleFlushJobs}
                          disabled={queueActionRunning}
                          className="btn btn-sm btn-outline-danger rounded-pill px-3 fw-bold"
                        >
                          <i className="fa-solid fa-trash me-1"></i> تفريغ السجل
                        </button>
                      </>
                    )}
                  </div>
                </div>

                {/* Failed Jobs Table */}
                {queueLoading ? (
                  <div className="text-center p-5">
                    <div className="spinner-border text-primary mb-2" role="status"></div>
                    <p className="text-muted small">جاري تحميل المهام المتعثرة...</p>
                  </div>
                ) : failedJobs.length === 0 ? (
                  <div className="card border-0 shadow-sm p-5 text-center rounded-4" style={{ backgroundColor: "#f8fafc" }}>
                    <i className="fa-solid fa-circle-check text-success fs-1 mb-2"></i>
                    <h5 className="fw-bold text-dark mb-1">لا توجد مهام متعثرة حالياً</h5>
                    <p className="text-muted small mb-0">جميع مهام طابور المعالجة والـ Queue Workers تعمل بنجاح واستقرار.</p>
                  </div>
                ) : (
                  <div className="table-responsive rounded-4 border overflow-hidden">
                    <table className="table table-hover align-middle mb-0 text-start" style={{ fontSize: "13px" }}>
                      <thead className="table-light">
                        <tr>
                          <th className="py-2.5 ps-3"># المعرف</th>
                          <th className="py-2.5">المهمة (Job)</th>
                          <th className="py-2.5">الطابور</th>
                          <th className="py-2.5">سبب الخطأ (Exception)</th>
                          <th className="py-2.5">وقت الفشل</th>
                          <th className="py-2.5 text-end pe-3">الإجراء</th>
                        </tr>
                      </thead>
                      <tbody>
                        {failedJobs.map((job) => (
                          <tr key={job.id}>
                            <td className="ps-3 py-3 fw-bold text-muted">#{job.id}</td>
                            <td>
                              <div className="fw-bold text-dark">{job.name}</div>
                              <div className="text-muted small" style={{ fontSize: "11px" }}>{job.uuid}</div>
                            </td>
                            <td>
                              <span className="badge bg-light text-dark border px-2 py-0.5 rounded-pill">
                                {job.queue}
                              </span>
                            </td>
                            <td style={{ maxWidth: "320px" }}>
                              <div className="text-danger small font-monospace text-truncate" title={job.exception_summary}>
                                {job.exception_summary}
                              </div>
                            </td>
                            <td className="text-muted small">{job.failed_at}</td>
                            <td className="text-end pe-3">
                              <div className="d-flex justify-content-end gap-1.5">
                                <button
                                  onClick={() => handleRetryJob(job.id)}
                                  disabled={queueActionRunning}
                                  className="btn btn-sm btn-outline-primary rounded-pill px-2.5 py-1"
                                  title="إعادة جدولة المهمة"
                                >
                                  <i className="fa-solid fa-rotate-right me-1"></i> إعادة
                                </button>
                                <button
                                  onClick={() => handleForgetJob(job.id)}
                                  disabled={queueActionRunning}
                                  className="btn btn-sm btn-outline-danger rounded-pill px-2.5 py-1"
                                  title="حذف المهمة من السجل"
                                >
                                  <i className="fa-solid fa-trash"></i>
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              <div className="modal-footer p-3 bg-light d-flex justify-content-end">
                <button
                  type="button"
                  className="btn btn-secondary rounded-pill px-4 small"
                  onClick={() => setQueueModalOpen(false)}
                  disabled={queueActionRunning}
                >
                  إغلاق
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      <Footer />
    </main>
  );
}
