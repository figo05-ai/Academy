"use client";

import { useEffect, useState, use } from "react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { apiRequest } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import { EmptyState, PageHeader, PageShell } from "@/components/ui/PagePrimitives";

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
        setErrorMsg("هذه الصفحة مخصصة لمشرفي الأكاديمية فقط. يرجى تسجيل الدخول بحساب لديه الصلاحية.");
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
            <h4>ليست لديك صلاحية الوصول</h4>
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
    <main className="main-wrapper" dir="rtl">
      <Header />

      <PageShell className="admin-projects-page">
        <PageHeader
          eyebrow={`الدفعة #${roundInfo?.round_number || "الحالية"}`}
          eyebrowIcon="fa-solid fa-laptop-code"
          title={`مشاريع تخرج الطلاب (${submissions.length})`}
          description={`${roundInfo?.course?.title || "كورس الأكاديمية"} — فحص واعتماد التصاميم وإبداء الملاحظات والتوجيهات.`}
          actions={<Link href={`/admin/academy/rounds/${roundUuid}`} className="ui-btn ui-btn-secondary"><i className="fa-solid fa-arrow-right" aria-hidden="true"></i> العودة لمركز الدفعة</Link>}
        />

        {errorMsg && (
          <div className="alert alert-danger rounded-3 p-3 mb-4" role="alert">
            {errorMsg}
          </div>
        )}

        <div className="auth-card">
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
                className={`btn px-3 py-2 rounded-pill small fw-bold ${
                  filterStatus === tab.id ? "btn-success text-white shadow-sm" : "btn-light text-muted border"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="auth-card">
          {loading ? (
            <div className="auth-state">
              <span className="auth-spinner" aria-hidden="true" />
              <p>جارٍ تحميل مشاريع التخرج...</p>
            </div>
          ) : submissions.length === 0 ? (
            <EmptyState title="لا توجد مشاريع مسجلة في هذا التصنيف" description="لم يقم الطلاب برفع مشاريع مطابقة لحالة الفلتر المحددة بعد." icon="fa-folder-open" />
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
                            className="btn btn-sm btn-success rounded-pill px-3 py-1.5 fw-bold"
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
      </PageShell>

      <Footer />
    </main>
  );
}
