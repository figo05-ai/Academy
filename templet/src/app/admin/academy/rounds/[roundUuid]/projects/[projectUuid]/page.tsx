"use client";

import { useEffect, useState, use } from "react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { apiRequest } from "@/lib/api";
import { PageHeader, PageShell } from "@/components/ui/PagePrimitives";
import { useAuth } from "@/lib/auth-context";

interface ProjectFile {
  uuid: string;
  file_type: string;
  slot_type: string;
  original_filename: string;
  mime_type: string;
  file_size_bytes: number;
  width?: number;
  height?: number;
  display_order: number;
  is_cover: boolean;
  is_approved_for_public: boolean;
  view_url: string;
}

interface ReviewLog {
  decision: string;
  admin_feedback?: string;
  reviewed_at?: string;
  reviewer?: {
    uuid?: string;
    name?: string;
  };
}

interface ProjectRevision {
  uuid: string;
  revision_number: number;
  project_title: string;
  student_notes?: string;
  is_late: boolean;
  submitted_at?: string;
  files?: ProjectFile[];
  review_logs?: ReviewLog[];
}

interface SubmissionDetail {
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
    uuid?: string;
    name?: string;
  } | null;
  first_submitted_at?: string;
  last_submitted_at?: string;
  latest_revision?: ProjectRevision;
  revisions?: ProjectRevision[];
}

export default function AdminProjectReviewPage({
  params,
}: {
  params: Promise<{ roundUuid: string; projectUuid: string }>;
}) {
  const { roundUuid, projectUuid } = use(params);
  const router = useRouter();
  const { user, loading: authLoading } = useAuth();

  const [loading, setLoading] = useState(true);
  const [submission, setSubmission] = useState<SubmissionDetail | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // Review Form State
  const [decision, setDecision] = useState<"approve_and_publish" | "approve_only" | "reject">("approve_and_publish");
  const [adminFeedback, setAdminFeedback] = useState("");
  const [selectedCoverUuid, setSelectedCoverUuid] = useState<string>("");
  const [reviewing, setReviewing] = useState(false);

  // Extension Form State
  const [showExtensionForm, setShowExtensionForm] = useState(false);
  const [extendedDeadline, setExtendedDeadline] = useState("");
  const [extensionReason, setExtensionReason] = useState("");
  const [extending, setExtending] = useState(false);

  // Lightbox Modal for Full View
  const [previewFile, setPreviewFile] = useState<ProjectFile | null>(null);

  const fetchSubmission = async () => {
    try {
      const res = await apiRequest(`/v1/admin/submissions/${projectUuid}`);
      if (res.ok && res.data) {
        const raw: any = res.data;
        const data: SubmissionDetail = raw.data || raw;
        setSubmission(data);

        // Auto-select existing cover file if present, or first file
        const latestFiles = data.latest_revision?.files || [];
        const currentCover = latestFiles.find((f) => f.is_cover);
        if (currentCover) {
          setSelectedCoverUuid(currentCover.uuid);
        } else if (latestFiles.length > 0 && !selectedCoverUuid) {
          setSelectedCoverUuid(latestFiles[0].uuid);
        }

        if (data.individual_deadline_extension) {
          setExtendedDeadline(data.individual_deadline_extension.slice(0, 16));
        }
        if (data.extension_reason) {
          setExtensionReason(data.extension_reason);
        }
      } else {
        setErrorMsg(res.message || "فشل تحميل تفاصيل المشروع.");
      }
    } catch (err: any) {
      setErrorMsg(err?.message || "فشل تحميل تفاصيل المشروع.");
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
        fetchSubmission();
      }
    }
  }, [user, authLoading, projectUuid]);

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    if (decision === "approve_and_publish" && !selectedCoverUuid) {
      setErrorMsg("يجب تحديد صورة الغلاف للمشروع عند الموافقة والنشر في المعرض العام.");
      return;
    }

    setReviewing(true);

    try {
      const res = await apiRequest(`/v1/admin/submissions/${projectUuid}/review`, {
        method: "POST",
        body: JSON.stringify({
          decision,
          admin_feedback: adminFeedback,
          cover_file_uuid: decision === "approve_and_publish" ? selectedCoverUuid : undefined,
        }),
      });

      if (!res.ok) {
        setErrorMsg(res.message || "فشل حفظ قرار المراجعة.");
        setReviewing(false);
        return;
      }

      setSuccessMsg("تم تسجيل قرار المراجعة والاعتماد بنجاح وتحديث حالة الطالب.");
      await fetchSubmission();
    } catch (err: any) {
      setErrorMsg(err?.message || "فشل حفظ قرار المراجعة.");
    } finally {
      setReviewing(false);
    }
  };

  const handleGrantExtension = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!extendedDeadline) {
      setErrorMsg("يرجى تحديد تاريخ ووقت التمديد الاستثنائي.");
      return;
    }

    setExtending(true);
    setErrorMsg(null);
    setSuccessMsg(null);

    try {
      const res = await apiRequest(`/v1/admin/submissions/${projectUuid}/extend`, {
        method: "POST",
        body: JSON.stringify({
          extended_deadline_at: extendedDeadline,
          reason: extensionReason || "تمديد استثنائي معتمد من المشرف الأكاديمي",
        }),
      });

      if (!res.ok) {
        setErrorMsg(res.message || "فشل منح التمديد الاستثنائي.");
        setExtending(false);
        return;
      }

      setSuccessMsg("تم منح التمديد الاستثنائي للطالب بنجاح.");
      setShowExtensionForm(false);
      await fetchSubmission();
    } catch (err: any) {
      setErrorMsg(err?.message || "فشل منح التمديد الاستثنائي.");
    } finally {
      setExtending(false);
    }
  };

  if (authLoading || loading) {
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

  if (!submission) {
    return (
      <main className="main-wrapper" dir="rtl">
        <Header />
        <div className="container py-5 text-center min-vh-50">
          <div className="alert alert-danger rounded-4 p-4 max-w-lg mx-auto">
            {errorMsg || "تعذر العثور على بيانات المشروع المطلوب."}
          </div>
          <Link href={`/admin/academy/rounds/${roundUuid}/projects`} className="btn btn-outline-success mt-3 rounded-pill px-4">
            العودة لقائمة المشاريع
          </Link>
        </div>
        <Footer />
      </main>
    );
  }

  const latest = submission.latest_revision;
  const isPending = ["submitted", "resubmitted", "under_review"].includes(submission.status);

  return (
    <main className="main-wrapper" dir="rtl">
      <Header />

      <PageShell className="admin-project-review-page">
        <PageHeader
          eyebrow={`الدفعة #${submission.round?.round_number || "الحالية"} • ${submission.round?.course?.title || "دورة تدريبية"}`}
          eyebrowIcon="fa-solid fa-laptop-code"
          title={latest?.project_title || "مشروع تخرج"}
          description={`مراجعة مشروع الطالب ${submission.student.name} واعتماده أو طلب التعديلات.`}
          meta={<>
            <span className={`badge ${submission.status === "approved" ? "bg-success-subtle text-success border border-success-subtle" : submission.status === "rejected" ? "bg-danger-subtle text-danger border border-danger-subtle" : "bg-info-subtle text-info border border-info"}`}>
              {submission.status === "approved" ? "معتمد ومقبول" : submission.status === "rejected" ? "مطلوب تعديلات" : "قيد المراجعة"}
            </span>
            <span className="badge bg-light text-dark border" dir="ltr">{submission.student.email}</span>
          </>}
          actions={<Link href={`/admin/academy/rounds/${roundUuid}/projects`} className="ui-btn ui-btn-secondary"><i className="fa-solid fa-arrow-right" aria-hidden="true" /> العودة للمشاريع</Link>}
        />

        {errorMsg && (
          <div className="alert alert-danger rounded-3 p-3 mb-4 d-flex align-items-center gap-2" role="alert">
            <i className="fa-solid fa-circle-exclamation fs-5" aria-hidden="true"></i>
            <div>{errorMsg}</div>
          </div>
        )}
        {successMsg && (
          <div className="alert alert-success rounded-3 p-3 mb-4 d-flex align-items-center gap-2" role="status">
            <i className="fa-solid fa-circle-check fs-5" aria-hidden="true"></i>
            <div>{successMsg}</div>
          </div>
        )}

        {/* Header Overview Card */}
        <div
          className="card border-0 shadow-sm p-4 p-md-5 rounded-4 mb-4"
          style={{ backgroundColor: "#ffffff", border: "1px solid var(--border-color)", borderRadius: "24px" }}
        >
          <div className="d-flex flex-column flex-md-row justify-content-between align-items-md-start gap-3">
            <div>
              <div className="d-flex align-items-center gap-2 mb-2">
                <span className="badge bg-light text-muted border px-3 py-1 rounded-pill">
                  الدفعة #{submission.round?.round_number}
                </span>
                <span className="text-muted small">{submission.round?.course?.title}</span>
              </div>
              <h2 className="fw-black mb-1" style={{ color: "var(--brand-primary)" }}>
                {latest?.project_title || "مشروع تخرج"}
              </h2>
              <div className="d-flex align-items-center gap-3 mt-2 text-muted small">
                <span><i className="fa-solid fa-user me-1 text-success"></i> {submission.student.name}</span>
                <span><i className="fa-solid fa-envelope me-1 text-muted"></i> {submission.student.email}</span>
                <span><i className="fa-solid fa-calendar me-1 text-muted"></i> تاريخ التسليم: {latest?.submitted_at?.slice(0, 16)}</span>
              </div>
            </div>

            {/* Status & Extension Actions */}
            <div className="text-md-end d-flex flex-column align-items-md-end gap-2">
              <div>
                {submission.status === "approved" ? (
                  <span className="badge bg-success fs-6 px-3 py-2 rounded-pill">
                    <i className="fa-solid fa-check-circle me-1"></i> معتمد ومقبول
                  </span>
                ) : submission.status === "rejected" ? (
                  <span className="badge bg-danger fs-6 px-3 py-2 rounded-pill">
                    <i className="fa-solid fa-triangle-exclamation me-1"></i> مرفوض (طلب تعديل)
                  </span>
                ) : (
                  <span className="badge bg-info-subtle text-info border border-info fs-6 px-3 py-2 rounded-pill">
                    <i className="fa-solid fa-clock me-1"></i> قيد المراجعة
                  </span>
                )}
                {submission.is_published_to_works && (
                  <div className="badge bg-warning-subtle text-warning-emphasis border border-warning fs-xs mt-1 d-block">
                    🌟 منشور في المعرض العام
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={() => setShowExtensionForm(!showExtensionForm)}
                className="btn btn-sm btn-outline-primary rounded-pill px-3 py-1 mt-1 small"
              >
                <i className="fa-solid fa-clock-rotate-left me-1"></i>
                {submission.individual_deadline_extension ? "تعديل التمديد الاستثنائي" : "منح تمديد استثنائي"}
              </button>
            </div>
          </div>

          {/* Student Notes */}
          {latest?.student_notes && (
            <div className="mt-4 p-3 bg-light rounded-3 border small text-dark">
              <strong>ملاحظات الطالب مع التسليم:</strong> {latest.student_notes}
            </div>
          )}

          {/* Individual Extension Details if Active */}
          {submission.individual_deadline_extension && (
            <div className="alert alert-info rounded-3 mt-3 mb-0 small d-flex align-items-center gap-2">
              <i className="fa-solid fa-clock-rotate-left fs-5"></i>
              <div>
                <strong>تمديد استثنائي نشط:</strong> حتى تاريخ {submission.individual_deadline_extension.slice(0, 16)}
                {submission.extension_reason && <span> — السبب: {submission.extension_reason}</span>}
                {submission.extended_by_admin && <span> (بواسطة: {submission.extended_by_admin.name})</span>}
              </div>
            </div>
          )}

          {/* Extension Form Drawer */}
          {showExtensionForm && (
            <div className="mt-4 p-4 rounded-3 border bg-light">
              <h5 className="fw-bold mb-3 small" style={{ color: "var(--brand-primary)" }}>
                منح أو تحديث التمديد الاستثنائي للطالب
              </h5>
              <form onSubmit={handleGrantExtension}>
                <div className="row g-3">
                  <div className="col-md-6">
                    <label className="form-label small text-muted fw-bold">تاريخ ووقت الموعد الجديد</label>
                    <input
                      type="datetime-local"
                      required
                      value={extendedDeadline}
                      onChange={(e) => setExtendedDeadline(e.target.value)}
                      className="form-control rounded-3 border"
                    />
                  </div>
                  <div className="col-md-6">
                    <label className="form-label small text-muted fw-bold">سبب التمديد (لأغراض التدقيق)</label>
                    <input
                      type="text"
                      value={extensionReason}
                      onChange={(e) => setExtensionReason(e.target.value)}
                      placeholder="مثال: ظرف طارئ معتمد من الإدارة"
                      className="form-control rounded-3 border"
                    />
                  </div>
                </div>
                <div className="d-flex justify-content-end gap-2 mt-3">
                  <button
                    type="button"
                    onClick={() => setShowExtensionForm(false)}
                    className="btn btn-sm btn-light border"
                  >
                    إلغاء
                  </button>
                  <button
                    type="submit"
                    disabled={extending}
                    className="btn btn-sm btn-primary rounded-pill px-4 fw-bold"
                  >
                    {extending ? "جاري الحفظ..." : "حفظ التمديد"}
                  </button>
                </div>
              </form>
            </div>
          )}
        </div>

        {/* Revision Files Gallery & Cover Selector */}
        <div
          className="card border-0 shadow-sm p-4 p-md-5 rounded-4 mb-4"
          style={{ backgroundColor: "#ffffff", border: "1px solid var(--border-color)", borderRadius: "24px" }}
        >
          <div className="d-flex flex-column flex-md-row justify-content-between align-items-md-center gap-2 mb-4">
            <div>
              <h3 className="fw-bold mb-1 d-flex align-items-center gap-2" style={{ color: "var(--brand-primary)" }}>
                <i className="fa-solid fa-images text-success"></i>
                معرض صور المشروع (الإصدار #{latest?.revision_number || 1})
              </h3>
              <p className="text-muted small mb-0">
                انقر على أي صورة لتكبيرها. اختر صورة الغلاف التي ستظهر في المعرض العام عند الاعتماد والنشر.
              </p>
            </div>
            <span className="badge bg-light text-muted border px-3 py-1.5 rounded-pill">
              {latest?.files?.length || 0} صور مرفوعة
            </span>
          </div>

          <div className="row g-4">
            {latest?.files?.map((f, idx) => {
              const isSelectedCover = selectedCoverUuid === f.uuid;
              return (
                <div className="col-sm-6 col-lg-4" key={f.uuid}>
                  <div
                    className={`card h-100 rounded-4 overflow-hidden shadow-sm transition-all border-2 ${
                      isSelectedCover ? "border-warning shadow" : "border-light"
                    }`}
                    style={{ cursor: "pointer" }}
                    onClick={() => setSelectedCoverUuid(f.uuid)}
                  >
                    <div className="position-relative bg-dark text-center" style={{ height: "220px" }}>
                      <img
                        src={`/api/v1/projects/files/${f.uuid}`}
                        alt={f.original_filename}
                        className="w-100 h-100 object-fit-cover"
                        loading="lazy"
                      />
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setPreviewFile(f);
                        }}
                        className="btn btn-dark btn-sm position-absolute top-0 end-0 m-2 rounded-circle p-2 opacity-75 hover-opacity-100"
                        title="تكبير الصورة"
                      >
                        <i className="fa-solid fa-magnifying-glass-plus"></i>
                      </button>

                      {isSelectedCover && (
                        <span className="position-absolute top-0 start-0 m-2 badge bg-warning text-dark fw-bold shadow-sm">
                          ⭐ صورة الغلاف المحددة
                        </span>
                      )}

                      <span className="position-absolute bottom-0 start-0 m-2 badge bg-dark bg-opacity-75 small">
                        {f.slot_type === "required" ? `مطلوبة #${idx + 1}` : "اختيارية"}
                      </span>
                    </div>

                    <div className="p-3 bg-white d-flex justify-content-between align-items-center">
                      <div className="form-check m-0">
                        <input
                          className="form-check-input"
                          type="radio"
                          name="coverRadio"
                          id={`cover_${f.uuid}`}
                          checked={isSelectedCover}
                          onChange={() => setSelectedCoverUuid(f.uuid)}
                        />
                        <label className="form-check-label small fw-bold text-dark cursor-pointer ms-1" htmlFor={`cover_${f.uuid}`}>
                          تعيين كغلاف للمعرض
                        </label>
                      </div>
                      <span className="text-muted small">{(f.file_size_bytes / (1024 * 1024)).toFixed(1)} MB</span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Review Action Card */}
        <div
          className="card border-0 shadow-sm p-4 p-md-5 rounded-4 mb-4"
          style={{ backgroundColor: "#ffffff", border: "1px solid var(--border-color)", borderRadius: "24px" }}
        >
          <div className="mb-4">
            <h3 className="fw-black mb-1" style={{ color: "var(--brand-primary)" }}>
              قرار المشرف الأكاديمي والاعتماد
            </h3>
            <p className="text-muted small mb-0">
              حدد القرار المطلوب مع إضافة توجيهات وملاحظات للطالب في حال طلب التعديل.
            </p>
          </div>

          <form onSubmit={handleReviewSubmit}>
            {/* Decision Radio Selection */}
            <div className="row g-3 mb-4">
              <div className="col-md-4">
                <div
                  className={`p-3 rounded-4 border-2 cursor-pointer transition-all ${
                    decision === "approve_and_publish" ? "border-success bg-success-subtle shadow-sm" : "border-light bg-light"
                  }`}
                  onClick={() => setDecision("approve_and_publish")}
                >
                  <div className="form-check">
                    <input
                      className="form-check-input"
                      type="radio"
                      name="decisionRadio"
                      id="dec_approve_publish"
                      checked={decision === "approve_and_publish"}
                      onChange={() => setDecision("approve_and_publish")}
                    />
                    <label className="form-check-label fw-bold text-success cursor-pointer" htmlFor="dec_approve_publish">
                      قبول ونشر في المعرض العام 🌟
                    </label>
                  </div>
                  <p className="small text-muted mt-2 mb-0">
                    اعتماد المشروع واستحقاق الشهادة وإبراز العمل في معرض مشاريع الأكاديمية العام.
                  </p>
                </div>
              </div>

              <div className="col-md-4">
                <div
                  className={`p-3 rounded-4 border-2 cursor-pointer transition-all ${
                    decision === "approve_only" ? "border-primary bg-primary-subtle shadow-sm" : "border-light bg-light"
                  }`}
                  onClick={() => setDecision("approve_only")}
                >
                  <div className="form-check">
                    <input
                      className="form-check-input"
                      type="radio"
                      name="decisionRadio"
                      id="dec_approve_only"
                      checked={decision === "approve_only"}
                      onChange={() => setDecision("approve_only")}
                    />
                    <label className="form-check-label fw-bold text-primary cursor-pointer" htmlFor="dec_approve_only">
                      قبول داخلي معتمد (بدون نشر)
                    </label>
                  </div>
                  <p className="small text-muted mt-2 mb-0">
                    اعتماد المشروع واستحقاق الشهادة مع إبقاء صور العمل داخلية دون نشرها عاماً.
                  </p>
                </div>
              </div>

              <div className="col-md-4">
                <div
                  className={`p-3 rounded-4 border-2 cursor-pointer transition-all ${
                    decision === "reject" ? "border-danger bg-danger-subtle shadow-sm" : "border-light bg-light"
                  }`}
                  onClick={() => setDecision("reject")}
                >
                  <div className="form-check">
                    <input
                      className="form-check-input"
                      type="radio"
                      name="decisionRadio"
                      id="dec_reject"
                      checked={decision === "reject"}
                      onChange={() => setDecision("reject")}
                    />
                    <label className="form-check-label fw-bold text-danger cursor-pointer" htmlFor="dec_reject">
                      رفض وطلب تعديل ⚠️
                    </label>
                  </div>
                  <p className="small text-muted mt-2 mb-0">
                    إعادة المشروع للطالب مع ملاحظات وتوجيهات لتطبيق التعديلات وإعادة الرفع.
                  </p>
                </div>
              </div>
            </div>

            {/* Admin Feedback Input */}
            <div className="mb-4">
              <label className="form-label fw-bold small text-muted">
                <span>ملاحظات وتوجيهات المشرف (اختياري)</span>
              </label>
              <textarea
                rows={4}
                value={adminFeedback}
                onChange={(e) => setAdminFeedback(e.target.value)}
                className="form-control rounded-3 border"
                placeholder={
                  decision === "reject"
                    ? "وضح للطالب التعديلات المعمارية أو الفنية المطلوبة، الإضاءة، الخامات..."
                    : "أي تهنئة أو تعليق فني يظهر للطالب مع الاعتماد..."
                }
              />
            </div>

            {/* Submit Review Button */}
            <div className="d-flex justify-content-between align-items-center pt-3 border-top">
              <div className="small text-muted">
                {decision === "approve_and_publish" && (
                  <span>
                    <i className="fa-solid fa-star text-warning me-1"></i>
                    سيتم نشر صور العمل فوراً في المعرض العام بغلاف مميز.
                  </span>
                )}
              </div>

              <button
                type="submit"
                disabled={reviewing}
                className="btn_1 px-5 py-2.5 fw-bold rounded-pill text-center shadow-sm"
                style={{
                  backgroundColor:
                    decision === "reject"
                      ? "#dc3545"
                      : "var(--brand-action)",
                }}
              >
                {reviewing ? (
                  <span>
                    <span className="spinner-border spinner-border-sm me-2" role="status" aria-hidden="true"></span>
                    جاري حفظ القرار...
                  </span>
                ) : (
                  <span>
                    <i className="fa-solid fa-check me-2"></i>
                    تأكيد واعتماد قرار المراجعة
                  </span>
                )}
              </button>
            </div>
          </form>
        </div>

        {/* Revision & Audit History */}
        {submission.revisions && submission.revisions.length > 0 && (
          <div
            className="card border-0 shadow-sm p-4 p-md-5 rounded-4 mb-4"
            style={{ backgroundColor: "#ffffff", border: "1px solid var(--border-color)", borderRadius: "24px" }}
          >
            <h4 className="fw-bold mb-4" style={{ color: "var(--brand-primary)" }}>
              سجل مراجعات وإصدارات المشروع
            </h4>

            <div className="d-flex flex-column gap-3">
              {submission.revisions.map((rev) => (
                <div key={rev.uuid} className="p-4 bg-light rounded-4 border">
                  <div className="d-flex justify-content-between align-items-center mb-2">
                    <span className="fw-bold text-dark fs-6">
                      الإصدار #{rev.revision_number} — {rev.project_title}
                    </span>
                    <span className="badge bg-white text-muted border">
                      {rev.submitted_at?.slice(0, 16)}
                    </span>
                  </div>

                  {rev.review_logs && rev.review_logs.length > 0 && (
                    <div className="mt-3 pt-3 border-top">
                      <div className="text-muted small fw-bold mb-1">قرارات المراجعة السابقة:</div>
                      {rev.review_logs.map((log, lIdx) => (
                        <div key={lIdx} className="p-3 bg-white rounded-3 border small mb-2">
                          <div className="d-flex justify-content-between align-items-center mb-1">
                            <span className="fw-bold text-dark">
                              بواسطة: {log.reviewer?.name || "المشرف"}
                            </span>
                            <span className="badge bg-light text-muted border">
                              {log.reviewed_at?.slice(0, 16)}
                            </span>
                          </div>
                          {log.admin_feedback && (
                            <div className="text-muted">{log.admin_feedback}</div>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
      </PageShell>

      {/* Lightbox Modal */}
      {previewFile && (
        <div
          className="position-fixed top-0 start-0 w-100 h-100 d-flex align-items-center justify-content-center bg-dark bg-opacity-90 z-index-modal"
          style={{ zIndex: 1050 }}
          onClick={() => setPreviewFile(null)}
        >
          <div className="position-relative max-w-4xl p-3" onClick={(e) => e.stopPropagation()}>
            <button
              type="button"
              onClick={() => setPreviewFile(null)}
              className="btn btn-light position-absolute top-0 end-0 m-4 rounded-circle p-2 shadow"
            >
              <i className="fa-solid fa-xmark fs-5"></i>
            </button>
            <img
              src={`/api/v1/projects/files/${previewFile.uuid}`}
              alt={previewFile.original_filename}
              className="img-fluid rounded-4 shadow-lg max-vh-80 object-fit-contain"
            />
            <div className="text-center text-white mt-2 small">
              {previewFile.original_filename}
            </div>
          </div>
        </div>
      )}

      <Footer />
    </main>
  );
}
