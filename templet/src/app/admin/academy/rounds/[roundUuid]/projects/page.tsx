"use client";

import { useEffect, useState, use } from "react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { apiRequest } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";

interface SubmissionListItem {
  uuid: string;
  round: {
    uuid: string;
    round_number: number;
    title: string;
    status: string;
    course?: {
      uuid: string;
      title: string;
    };
  };
  student: {
    uuid: string;
    name: string;
    email: string;
  };
  status: "submitted" | "resubmitted" | "under_review" | "approved" | "rejected";
  is_published_to_works: boolean;
  published_at?: string;
  current_revision_number: number;
  max_allowed_revisions: number;
  can_resubmit: boolean;
  remaining_resubmissions: number;
  individual_deadline_extension?: string;
  extension_reason?: string;
  extended_by_admin?: {
    name: string;
  } | null;
  first_submitted_at?: string;
  last_submitted_at?: string;
  latest_revision?: {
    uuid: string;
    revision_number: number;
    project_title: string;
    student_notes?: string;
    is_late: boolean;
    submitted_at?: string;
    files?: Array<{
      uuid: string;
      original_filename: string;
      is_cover: boolean;
      file_size_bytes: number;
    }>;
  };
}

export default function AdminRoundProjectsPage({
  params,
}: {
  params: Promise<{ roundUuid: string }>;
}) {
  const { roundUuid } = use(params);
  const router = useRouter();
  const { user, loading: authLoading } = useAuth();

  const [loading, setLoading] = useState(true);
  const [submissions, setSubmissions] = useState<SubmissionListItem[]>([]);
  const [roundInfo, setRoundInfo] = useState<{
    round_number: number;
    title: string;
    course?: { title: string };
  } | null>(null);
  const [filterStatus, setFilterStatus] = useState<string>("all");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const fetchSubmissions = async (status: string) => {
    setLoading(true);
    try {
      const queryParam = status !== "all" ? `?status=${status}` : "";
      const res = await apiRequest(`/v1/admin/rounds/${roundUuid}/submissions${queryParam}`);
      if (res.ok && res.data) {
        const raw: any = res.data;
        const list: SubmissionListItem[] = Array.isArray(raw) ? raw : (raw.data || []);
        setSubmissions(list);

        if (list.length > 0 && !roundInfo) {
          setRoundInfo({
            round_number: list[0].round?.round_number,
            title: list[0].round?.title,
            course: list[0].round?.course,
          });
        }
      } else {
        setErrorMsg(res.message || "فشل تحميل مشاريع التخرج للدفعة.");
      }
    } catch (err: any) {
      setErrorMsg(err?.message || "فشل تحميل مشاريع التخرج للدفعة.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!authLoading) {
      if (!user) {
        router.push("/signin");
      } else if (!user.is_admin) {
        setErrorMsg("عذراً، هذه الصفحة مخصصة للمشرفين وإدارة الأكاديمية فقط (403 Forbidden).");
        setLoading(false);
      } else {
        fetchSubmissions(filterStatus);
      }
    }
  }, [user, authLoading, roundUuid, filterStatus]);

  if (authLoading || (loading && submissions.length === 0)) {
    return (
      <main className="main-wrapper" dir="rtl">
        <Header />
        <div className="container py-5 text-center min-vh-50 d-flex align-items-center justify-content-center">
          <div className="spinner-border text-success" role="status">
            <span className="visually-hidden">جاري التحميل...</span>
          </div>
        </div>
        <Footer />
      </main>
    );
  }

  if (user && !user.is_admin) {
    return (
      <main className="main-wrapper" dir="rtl">
        <Header />
        <div className="container py-5 text-center min-vh-50">
          <div className="alert alert-danger rounded-4 p-4 max-w-lg mx-auto">
            <i className="fa-solid fa-lock fs-1 mb-3"></i>
            <h4>غير مصرح بالدخول (403 Forbidden)</h4>
            <p className="mb-0">لا تملك صلاحيات إدارة ومراجعة مشاريع التخرج لهذه الدورة.</p>
          </div>
          <Link href="/user/dashboard" className="btn btn-outline-success mt-3 rounded-pill px-4">
            العودة إلى لوحة الطالب
          </Link>
        </div>
        <Footer />
      </main>
    );
  }

  return (
    <main className="main-wrapper" dir="rtl" style={{ backgroundColor: "var(--bg-page)", minHeight: "100vh" }}>
      <Header />

      <div className="container py-4 py-lg-5">
        {/* Navigation Breadcrumb */}
        <div className="d-flex align-items-center gap-2 mb-4 text-muted small">
          <Link href="/admin/academy" className="text-decoration-none text-muted">
            إدارة الأكاديمية
          </Link>
          <i className="fa-solid fa-chevron-left fs-xs"></i>
          <Link href={`/admin/academy/rounds/${roundUuid}`} className="text-decoration-none text-muted">
            مركز تحكم الدفعة #{roundInfo?.round_number || ""}
          </Link>
          <i className="fa-solid fa-chevron-left fs-xs"></i>
          <span className="text-dark fw-bold">مراجعة مشاريع التخرج</span>
        </div>

        {errorMsg && (
          <div className="alert alert-danger rounded-4 p-3 mb-4">
            {errorMsg}
          </div>
        )}

        {/* Header Card */}
        <div
          className="card border-0 shadow-sm p-4 p-md-5 rounded-4 mb-4"
          style={{ backgroundColor: "#ffffff", border: "1px solid var(--border-color)", borderRadius: "24px" }}
        >
          <div className="d-flex flex-column flex-md-row justify-content-between align-items-md-center gap-3">
            <div>
              <span
                className="badge px-3 py-1.5 rounded-pill fw-bold mb-2"
                style={{ backgroundColor: "var(--bg-alt)", color: "var(--brand-primary)" }}
              >
                الدفعة #{roundInfo?.round_number || "الحالية"}
              </span>
              <h2 className="fw-black mb-1" style={{ color: "var(--brand-primary)" }}>
                مشاريع تخرج الطلاب ({submissions.length})
              </h2>
              <p className="text-muted mb-0 small">
                {roundInfo?.course?.title || "كورس الأكاديمية"} — فحص واعتماد التصاميم وإبداء الملاحظات والتوجيهات.
              </p>
            </div>

            <Link
              href={`/admin/academy/rounds/${roundUuid}`}
              className="btn btn-outline-secondary px-4 py-2 rounded-pill small fw-bold"
            >
              <i className="fa-solid fa-arrow-right me-1"></i> العودة لمركز الدفعة
            </Link>
          </div>

          <hr className="my-4" style={{ borderColor: "var(--border-color)" }} />

          {/* Filter Status Tabs */}
          <div className="d-flex flex-wrap gap-2">
            {[
              { id: "all", label: "جميع المشاريع" },
              { id: "submitted", label: "مقدمة جديدة" },
              { id: "resubmitted", label: "معاد تقديمها" },
              { id: "under_review", label: "قيد المراجعة" },
              { id: "approved", label: "معتمدة ومقبولة" },
              { id: "rejected", label: "مطلوب تعديلات" },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setFilterStatus(tab.id)}
                className={`btn px-3 py-2 rounded-pill small fw-bold transition-all ${
                  filterStatus === tab.id
                    ? "btn-success text-white shadow-sm"
                    : "btn-light text-muted border"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* Submissions List Table / Cards */}
        <div
          className="card border-0 shadow-sm p-4 p-md-5 rounded-4 mb-4"
          style={{ backgroundColor: "#ffffff", border: "1px solid var(--border-color)", borderRadius: "24px" }}
        >
          {loading ? (
            <div className="py-5 text-center">
              <div className="spinner-border text-success" role="status">
                <span className="visually-hidden">جاري التحميل...</span>
              </div>
            </div>
          ) : submissions.length === 0 ? (
            <div className="py-5 text-center text-muted">
              <i className="fa-solid fa-folder-open fs-1 mb-3 text-muted opacity-50"></i>
              <h5 className="fw-bold">لا توجد مشاريع مسجلة في هذا التصنيف</h5>
              <p className="small mb-0">لم يقم الطلاب برفع مشاريع مطابقة لحالة الفلتر المحددة بعد.</p>
            </div>
          ) : (
            <div className="table-responsive">
              <table className="table align-middle">
                <thead>
                  <tr className="text-muted small border-bottom">
                    <th scope="col" className="pb-3">الطالب</th>
                    <th scope="col" className="pb-3">عنوان المشروع</th>
                    <th scope="col" className="pb-3 text-center">الإصدار</th>
                    <th scope="col" className="pb-3 text-center">الصور</th>
                    <th scope="col" className="pb-3 text-center">الحالة</th>
                    <th scope="col" className="pb-3 text-center">تاريخ التسليم</th>
                    <th scope="col" className="pb-3 text-end">الإجراءات</th>
                  </tr>
                </thead>
                <tbody>
                  {submissions.map((sub) => {
                    const latest = sub.latest_revision;
                    return (
                      <tr key={sub.uuid} className="border-bottom">
                        <td className="py-3">
                          <div className="fw-bold text-dark">{sub.student.name}</div>
                          <div className="text-muted small">{sub.student.email}</div>
                          {sub.individual_deadline_extension && (
                            <span className="badge bg-info-subtle text-info border fs-xs mt-1">
                              تمديد خاص حتى {sub.individual_deadline_extension.slice(0, 10)}
                            </span>
                          )}
                        </td>

                        <td className="py-3">
                          <span className="fw-medium text-dark">
                            {latest?.project_title || "مشروع تخرج"}
                          </span>
                          {latest?.is_late && (
                            <span className="badge bg-warning-subtle text-warning border ms-2 fs-xs">
                              تسليم متأخر
                            </span>
                          )}
                        </td>

                        <td className="py-3 text-center">
                          <span className="badge bg-light text-dark border">
                            #{sub.current_revision_number}
                          </span>
                        </td>

                        <td className="py-3 text-center">
                          <span className="fw-bold text-dark">
                            {latest?.files?.length || 0}
                          </span>
                        </td>

                        <td className="py-3 text-center">
                          {sub.status === "approved" ? (
                            <div>
                              <span className="badge bg-success-subtle text-success border border-success-subtle px-3 py-1.5 rounded-pill">
                                معتمد
                              </span>
                              {sub.is_published_to_works && (
                                <div className="badge bg-warning-subtle text-warning-emphasis border border-warning fs-xs mt-1 d-block">
                                  🌟 منشور بالمعرض
                                </div>
                              )}
                            </div>
                          ) : sub.status === "rejected" ? (
                            <span className="badge bg-danger-subtle text-danger border border-danger-subtle px-3 py-1.5 rounded-pill">
                              مرفوض (تعديلات)
                            </span>
                          ) : sub.status === "resubmitted" ? (
                            <span className="badge bg-primary-subtle text-primary border border-primary-subtle px-3 py-1.5 rounded-pill">
                              معاد تقديمه
                            </span>
                          ) : (
                            <span className="badge bg-info-subtle text-info border border-info-subtle px-3 py-1.5 rounded-pill">
                              قيد المراجعة
                            </span>
                          )}
                        </td>

                        <td className="py-3 text-center text-muted small">
                          {sub.last_submitted_at ? sub.last_submitted_at.slice(0, 16) : "—"}
                        </td>

                        <td className="py-3 text-end">
                          <Link
                            href={`/admin/academy/rounds/${roundUuid}/projects/${sub.uuid}`}
                            className="btn btn-sm btn_1 px-3 py-1.5 fw-bold"
                            style={{ backgroundColor: "var(--brand-action)" }}
                          >
                            <i className="fa-solid fa-magnifying-glass me-1"></i> مراجعة واعتماد
                          </Link>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      <Footer />
    </main>
  );
}
