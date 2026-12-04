"use client";

import { useEffect, useState, use, useRef } from "react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { apiRequest } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";

interface RoundInfo {
  uuid: string;
  round_number: number;
  title: string;
  status: string;
  start_date?: string;
  end_date?: string;
  is_project_required: boolean;
  allows_submissions: boolean;
  course?: {
    uuid: string;
    title: string;
  };
}

interface ProjectRequirement {
  title: string;
  description?: string;
  required_images_count: number;
  max_optional_images_count: number;
  max_resubmissions: number;
  submissions_close_at?: string;
  grace_period_ends_at?: string;
  is_grace_period_active: boolean;
}

interface EnrollmentInfo {
  status: string;
  individual_deadline_extension?: string;
  extension_reason?: string;
}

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

interface ProjectSubmission {
  uuid: string;
  status: "submitted" | "resubmitted" | "under_review" | "approved" | "rejected";
  is_published_to_works: boolean;
  published_at?: string;
  current_revision_number: number;
  max_allowed_revisions: number;
  can_resubmit: boolean;
  remaining_resubmissions: number;
  individual_deadline_extension?: string;
  extension_reason?: string;
  first_submitted_at?: string;
  last_submitted_at?: string;
  latest_revision?: ProjectRevision;
  revisions?: ProjectRevision[];
}

interface ProjectPageData {
  round: RoundInfo;
  requirement: ProjectRequirement | null;
  enrollment: EnrollmentInfo;
  submission: ProjectSubmission | null;
  can_submit: boolean;
}

interface SelectedFileItem {
  id: string;
  file: File;
  previewUrl: string;
  sizeMb: number;
  error?: string;
}

const MAX_FILE_SIZE_BYTES = 20 * 1024 * 1024; // 20 MB

export default function StudentProjectPage({
  params,
}: {
  params: Promise<{ roundUuid: string }>;
}) {
  const { roundUuid } = use(params);
  const router = useRouter();
  const { user, loading: authLoading } = useAuth();

  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<ProjectPageData | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // Form State
  const [projectTitle, setProjectTitle] = useState("");
  const [studentNotes, setStudentNotes] = useState("");
  const [selectedFiles, setSelectedFiles] = useState<SelectedFileItem[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const fetchProjectData = async () => {
    try {
      const res = await apiRequest<ProjectPageData>(`/v1/rounds/${roundUuid}/project`);
      if (res.ok && res.data) {
        const pageData = res.data;
        setData(pageData);
        if (pageData.requirement && !projectTitle) {
          const previousTitle = pageData.submission?.latest_revision?.project_title;
          setProjectTitle(previousTitle || pageData.requirement.title || "مشروع التخرج المعتمد");
        }
        if (!studentNotes && pageData.submission?.latest_revision?.student_notes) {
          setStudentNotes(pageData.submission.latest_revision.student_notes);
        }
      } else {
        setErrorMsg(res.message || "فشل تحميل تفاصيل مشروع التخرج.");
      }
    } catch (err: any) {
      setErrorMsg(err?.message || "فشل تحميل تفاصيل مشروع التخرج.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!authLoading) {
      if (!user) {
        router.push("/signin");
      } else {
        fetchProjectData();
      }
    }
  }, [user, authLoading, roundUuid]);

  // Clean up blob object URLs on unmount
  useEffect(() => {
    return () => {
      selectedFiles.forEach((f) => URL.revokeObjectURL(f.previewUrl));
    };
  }, [selectedFiles]);

  const handleFilesChosen = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files) return;
    const files = Array.from(e.target.files);
    const validExtensions = ["image/jpeg", "image/png", "image/webp"];

    const newItems: SelectedFileItem[] = files.map((file) => {
      const sizeMb = file.size / (1024 * 1024);
      let error: string | undefined = undefined;

      if (!validExtensions.includes(file.type)) {
        error = "نوع الملف غير مدعوم. الصيغ المقبولة: JPG, PNG, WEBP.";
      } else if (file.size > MAX_FILE_SIZE_BYTES) {
        error = `حجم الملف (${sizeMb.toFixed(1)} MB) يتجاوز الحد الأقصى المسموح به (20 MB).`;
      }

      return {
        id: Math.random().toString(36).substring(2, 9),
        file,
        previewUrl: URL.createObjectURL(file),
        sizeMb,
        error,
      };
    });

    setSelectedFiles((prev) => [...prev, ...newItems]);
    // Reset file input so same file can be selected again if removed
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const removeFile = (id: string) => {
    setSelectedFiles((prev) => {
      const item = prev.find((f) => f.id === id);
      if (item) URL.revokeObjectURL(item.previewUrl);
      return prev.filter((f) => f.id !== id);
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!data?.requirement) return;

    setErrorMsg(null);
    setSuccessMsg(null);

    const requiredCount = data.requirement.required_images_count;
    const maxTotalAllowed = requiredCount + data.requirement.max_optional_images_count;

    // Validate errors in files
    const hasInvalidFiles = selectedFiles.some((f) => f.error);
    if (hasInvalidFiles) {
      setErrorMsg("يرجى إزالة الملفات غير الصالحة أو التي تتجاوز 20 ميجابايت قبل الإرسال.");
      return;
    }

    if (selectedFiles.length < requiredCount) {
      setErrorMsg(`يجب رفع ما لا يقل عن ${requiredCount} صور مطلوبة لمشروع التخرج. الحالي: ${selectedFiles.length}.`);
      return;
    }

    if (selectedFiles.length > maxTotalAllowed) {
      setErrorMsg(`الحد الأقصى المسموح به هو ${maxTotalAllowed} صور (${requiredCount} إلزامي + ${data.requirement.max_optional_images_count} اختياري). الحالي: ${selectedFiles.length}.`);
      return;
    }

    setSubmitting(true);

    try {
      const formData = new FormData();
      formData.append("project_title", projectTitle || data.requirement.title);
      if (studentNotes) formData.append("student_notes", studentNotes);

      selectedFiles.forEach((item) => {
        formData.append("images[]", item.file);
      });

      const res = await apiRequest(`/v1/rounds/${roundUuid}/projects`, {
        method: "POST",
        body: formData,
      });

      if (!res.ok) {
        setErrorMsg(res.message || "فشل تسليم المشروع. يرجى مراجعة المتطلبات.");
        setSubmitting(false);
        return;
      }

      setSuccessMsg("تم تسليم مشروع التخرج بنجاح وهو الآن قيد مراجعة المشرف الأكاديمي.");
      setSelectedFiles([]);
      // Reload round project data
      await fetchProjectData();
    } catch (err: any) {
      setErrorMsg(err?.message || "فشل تسليم المشروع. يرجى المحاولة مرة أخرى.");
    } finally {
      setSubmitting(false);
    }
  };

  if (loading || authLoading) {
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

  if (!data) {
    return (
      <main className="main-wrapper" dir="rtl">
        <Header />
        <div className="container py-5 text-center min-vh-50">
          <div className="alert alert-danger rounded-4 p-4 max-w-lg mx-auto">
            {errorMsg || "تعذر العثور على بيانات مشروع التخرج لهذه الدفعة."}
          </div>
          <Link href="/user/dashboard" className="btn btn-outline-success mt-3 rounded-pill px-4">
            العودة إلى لوحة التحكم
          </Link>
        </div>
        <Footer />
      </main>
    );
  }

  const { round, requirement, enrollment, submission, can_submit } = data;
  const isGracePeriodActive = requirement?.is_grace_period_active;
  const hasExtension = !!enrollment.individual_deadline_extension;
  const status = submission?.status;

  return (
    <main className="main-wrapper" dir="rtl" style={{ backgroundColor: "var(--bg-page)", minHeight: "100vh" }}>
      <Header />

      <div className="container py-4 py-lg-5">
        {/* Navigation Breadcrumb */}
        <div className="d-flex align-items-center gap-2 mb-4 text-muted small">
          <Link href="/user/dashboard" className="text-decoration-none text-muted">
            لوحة الطالب
          </Link>
          <i className="fa-solid fa-chevron-left fs-xs"></i>
          <span className="text-dark fw-bold">مشروع التخرج: {round.title}</span>
        </div>

        {/* Alerts */}
        {errorMsg && (
          <div className="alert alert-danger rounded-4 p-3 mb-4 d-flex align-items-center gap-2">
            <i className="fa-solid fa-circle-exclamation fs-5"></i>
            <div>{errorMsg}</div>
          </div>
        )}
        {successMsg && (
          <div className="alert alert-success rounded-4 p-3 mb-4 d-flex align-items-center gap-2">
            <i className="fa-solid fa-circle-check fs-5"></i>
            <div>{successMsg}</div>
          </div>
        )}

        {/* Top Header Card */}
        <div
          className="card border-0 shadow-sm p-4 p-md-5 rounded-4 mb-4"
          style={{ backgroundColor: "#ffffff", border: "1px solid var(--border-color)", borderRadius: "24px" }}
        >
          <div className="d-flex flex-column flex-md-row justify-content-between align-items-md-center gap-3">
            <div>
              <div className="d-flex align-items-center gap-2 mb-2">
                <span
                  className="badge px-3 py-1.5 rounded-pill fw-bold"
                  style={{ backgroundColor: "var(--bg-alt)", color: "var(--brand-primary)" }}
                >
                  الدفعة #{round.round_number}
                </span>
                <span className="text-muted small">{round.course?.title}</span>
              </div>
              <h1 className="fw-black mb-1" style={{ color: "var(--brand-primary)" }}>
                {requirement?.title || "مشروع التخرج المعتمد"}
              </h1>
              <p className="text-muted mb-0 small">
                {requirement?.description || "المشروع التطبيقي النهائي المعتمد للتخرج واستحقاق شهادة الدبلومة."}
              </p>
            </div>

            {/* Current Submission Status Badge */}
            <div className="text-md-end">
              {status === "approved" ? (
                <div>
                  <span className="badge bg-success fs-6 px-4 py-2 rounded-pill shadow-sm">
                    <i className="fa-solid fa-circle-check me-1"></i> معتمد ومقبول
                  </span>
                  {submission?.is_published_to_works && (
                    <div className="badge bg-warning-subtle text-warning-emphasis border border-warning mt-2 d-block py-1">
                      🌟 منشور في معرض الأعمال
                    </div>
                  )}
                </div>
              ) : status === "rejected" ? (
                <span className="badge bg-danger fs-6 px-4 py-2 rounded-pill shadow-sm">
                  <i className="fa-solid fa-triangle-exclamation me-1"></i> مطلوب تعديل وإعادة تقديم
                </span>
              ) : status === "submitted" || status === "resubmitted" || status === "under_review" ? (
                <span className="badge bg-info-subtle text-info border border-info fs-6 px-4 py-2 rounded-pill">
                  <i className="fa-solid fa-clock me-1"></i> قيد مراجعة المشرف
                </span>
              ) : (
                <span className="badge bg-secondary-subtle text-secondary border fs-6 px-4 py-2 rounded-pill">
                  لم يتم التسليم بعد
                </span>
              )}
            </div>
          </div>

          <hr className="my-4" style={{ borderColor: "var(--border-color)" }} />

          {/* Key Requirement Metrics */}
          <div className="row g-3 text-center">
            <div className="col-6 col-md-3">
              <div className="p-3 rounded-3 bg-light border">
                <div className="text-muted small mb-1">الصور المطلوبة</div>
                <div className="fw-black fs-5" style={{ color: "var(--brand-primary)" }}>
                  {requirement?.required_images_count} صور إجبارية
                </div>
              </div>
            </div>

            <div className="col-6 col-md-3">
              <div className="p-3 rounded-3 bg-light border">
                <div className="text-muted small mb-1">الصور الاختيارية</div>
                <div className="fw-black fs-5 text-success">
                  حتى {requirement?.max_optional_images_count} صور إضافية
                </div>
              </div>
            </div>

            <div className="col-6 col-md-3">
              <div className="p-3 rounded-3 bg-light border">
                <div className="text-muted small mb-1">الموعد النهائي للتسليم</div>
                <div className="fw-bold small" style={{ color: "var(--brand-primary)" }}>
                  {requirement?.submissions_close_at ? requirement.submissions_close_at.slice(0, 16) : "محدد بالجدول"}
                </div>
              </div>
            </div>

            <div className="col-6 col-md-3">
              <div className="p-3 rounded-3 bg-light border">
                <div className="text-muted small mb-1">محاولات الإعادة</div>
                <div className="fw-black fs-5" style={{ color: "var(--brand-action)" }}>
                  {!requirement
                    ? "غير مطلوب لهذه الدفعة"
                    : submission
                    ? `${submission.remaining_resubmissions} متبقية من ${requirement.max_resubmissions}`
                    : `${requirement.max_resubmissions} محاولات مسموحة`}
                </div>
              </div>
            </div>
          </div>

          {/* Grace Period & Extension Notice Banners */}
          {hasExtension && (
            <div className="alert alert-info rounded-3 mt-3 mb-0 d-flex align-items-center gap-2 small">
              <i className="fa-solid fa-clock-rotate-left fs-5"></i>
              <div>
                <strong>تمديد استثنائي خاص معتمد للطالب:</strong> متاح لك التسليم حتى تاريخ{" "}
                <span className="fw-bold">{enrollment.individual_deadline_extension?.slice(0, 16)}</span>
                {enrollment.extension_reason && <span> (السبب: {enrollment.extension_reason})</span>}
              </div>
            </div>
          )}

          {isGracePeriodActive && !hasExtension && (
            <div className="alert alert-warning rounded-3 mt-3 mb-0 d-flex align-items-center gap-2 small">
              <i className="fa-solid fa-hourglass-half fs-5"></i>
              <div>
                <strong>فترة سماح نشطة:</strong> انتهى الموعد الأساسي ولكن باب التسليم متاح حالياً ضمن فترة السماح حتى{" "}
                <span className="fw-bold">{requirement?.grace_period_ends_at?.slice(0, 16)}</span>.
              </div>
            </div>
          )}
        </div>

        {/* Rejection Feedback Box if Rejected */}
        {status === "rejected" && (
          <div className="card border-0 shadow-sm p-4 rounded-4 mb-4 border-start border-danger border-4" style={{ backgroundColor: "#fff5f5" }}>
            <h4 className="fw-bold text-danger mb-2 d-flex align-items-center gap-2">
              <i className="fa-solid fa-triangle-exclamation"></i>
              ملاحظات وتوجيهات المشرف الأكاديمي للنسخة الحالية:
            </h4>
            <div className="p-3 bg-white rounded-3 border text-dark fw-medium mb-3">
              {submission?.latest_revision?.review_logs?.[0]?.admin_feedback || "يرجى تعديل الصور ومراجعة الملاحظات وإعادة رفع المشروع."}
            </div>
            <div className="small text-muted d-flex justify-content-between align-items-center">
              <span>المشرف: {submission?.latest_revision?.review_logs?.[0]?.reviewer?.name || "المكتب الأكاديمي"}</span>
              <span className="text-danger fw-bold">
                المحاولات المتبقية لإعادة التقديم: {submission?.remaining_resubmissions ?? 0}
              </span>
            </div>
          </div>
        )}

        {/* Existing Submission Details & Image Gallery */}
        {submission && submission.latest_revision && (
          <div
            className="card border-0 shadow-sm p-4 p-md-5 rounded-4 mb-4"
            style={{ backgroundColor: "#ffffff", border: "1px solid var(--border-color)", borderRadius: "24px" }}
          >
            <div className="d-flex justify-content-between align-items-center mb-4">
              <h3 className="fw-bold mb-0 d-flex align-items-center gap-2" style={{ color: "var(--brand-primary)" }}>
                <i className="fa-solid fa-images text-success"></i>
                ملفات المشروع المرفوعة (الإصدار #{submission.latest_revision.revision_number})
              </h3>
              <span className="badge bg-light text-muted border px-3 py-1.5 rounded-pill">
                تم التسليم: {submission.latest_revision.submitted_at?.slice(0, 16)}
              </span>
            </div>

            {submission.latest_revision.student_notes && (
              <div className="p-3 rounded-3 bg-light border small text-muted mb-4">
                <strong>ملاحظاتك مع التسليم:</strong> {submission.latest_revision.student_notes}
              </div>
            )}

            {/* Gallery Grid */}
            <div className="row g-3">
              {submission.latest_revision.files?.map((f, idx) => (
                <div className="col-sm-6 col-lg-4" key={f.uuid}>
                  <div className="card border h-100 rounded-3 overflow-hidden shadow-sm">
                    <div className="position-relative bg-dark text-center" style={{ minHeight: "200px" }}>
                      <img
                        src={`/api/v1/projects/files/${f.uuid}`}
                        alt={f.original_filename}
                        className="img-fluid w-100 h-100 object-fit-cover"
                        style={{ maxHeight: "240px" }}
                        loading="lazy"
                      />
                      {f.is_cover && (
                        <span className="position-absolute top-0 start-0 m-2 badge bg-warning text-dark shadow-sm">
                          ⭐ صورة الغلاف المعتمدة
                        </span>
                      )}
                      <span className="position-absolute bottom-0 end-0 m-2 badge bg-dark bg-opacity-75 small">
                        {f.slot_type === "required" ? `مطلوبة #${idx + 1}` : "اختيارية"}
                      </span>
                    </div>
                    <div className="p-2.5 small d-flex justify-content-between align-items-center bg-white">
                      <span className="text-truncate" style={{ maxWidth: "160px" }}>
                        {f.original_filename}
                      </span>
                      <span className="text-muted">{(f.file_size_bytes / (1024 * 1024)).toFixed(1)} MB</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Revision History Collapsible */}
            {submission.revisions && submission.revisions.length > 1 && (
              <div className="mt-4 pt-4 border-top">
                <h5 className="fw-bold mb-3 small text-muted">سجل الإصدارات السابقة ({submission.revisions.length} إصدارات):</h5>
                <div className="d-flex flex-column gap-2">
                  {submission.revisions.map((rev) => (
                    <div key={rev.uuid} className="p-3 bg-light rounded-3 border d-flex justify-content-between align-items-center small">
                      <div>
                        <strong>الإصدار #{rev.revision_number}</strong> — {rev.project_title} ({rev.submitted_at?.slice(0, 16)})
                      </div>
                      <span className="badge bg-secondary-subtle text-secondary border">
                        {rev.files?.length || 0} صور
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Upload & Submission Form (shown if can_submit is true) */}
        {can_submit ? (
          <div
            className="card border-0 shadow-sm p-4 p-md-5 rounded-4 mb-4"
            style={{ backgroundColor: "#ffffff", border: "1px solid var(--border-color)", borderRadius: "24px" }}
          >
            <div className="mb-4">
              <h3 className="fw-black mb-1" style={{ color: "var(--brand-primary)" }}>
                {submission ? "إعادة تقديم المشروع (إصدار معدل)" : "رفع وتسليم مشروع التخرج"}
              </h3>
              <p className="text-muted small mb-0">
                يرجى رفع صور المشروع بدقة عالية (الحد الأقصى لكل صورة 20 ميجابايت). التسليم نهائي وفوري بمجرد الإرسال.
              </p>
            </div>

            <form onSubmit={handleSubmit}>
              <div className="mb-3">
                <label className="form-label fw-bold small text-muted">عنوان المشروع</label>
                <input
                  type="text"
                  required
                  value={projectTitle}
                  onChange={(e) => setProjectTitle(e.target.value)}
                  className="form-control py-2.5 rounded-3 border"
                  placeholder="مثال: مشروع تصميم حديقة سكنية متكاملة"
                />
              </div>

              <div className="mb-4">
                <label className="form-label fw-bold small text-muted">ملاحظات توضيحية للمشرف (اختياري)</label>
                <textarea
                  rows={3}
                  value={studentNotes}
                  onChange={(e) => setStudentNotes(e.target.value)}
                  className="form-control rounded-3 border"
                  placeholder="أي تفاصيل خاصة برؤية التصميم، البرامج المستخدمة، أو التعديلات المطبقة..."
                />
              </div>

              {/* Multi-image Dropzone / Upload Area */}
              <div className="mb-4">
                <label className="form-label fw-bold small text-muted d-flex justify-content-between align-items-center">
                  <span>صور المشروع (إلزامية واختيارية)</span>
                  <span className="badge bg-light text-dark border">
                    المطلوب: {requirement?.required_images_count} | الحد الأقصى: {(requirement?.required_images_count || 0) + (requirement?.max_optional_images_count || 0)}
                  </span>
                </label>

                <div
                  className="border-2 border-dashed rounded-4 p-4 p-md-5 text-center"
                  style={{
                    backgroundColor: "var(--bg-page)",
                    borderColor: "var(--brand-action)",
                    cursor: "pointer",
                  }}
                  onClick={() => fileInputRef.current?.click()}
                >
                  <i className="fa-solid fa-cloud-arrow-up fs-1 mb-3" style={{ color: "var(--brand-action)" }}></i>
                  <h5 className="fw-bold mb-1" style={{ color: "var(--brand-primary)" }}>
                    اضغط هنا لاختيار صور المشروع
                  </h5>
                  <p className="text-muted small mb-0">
                    يدعم JPG, PNG, WEBP — الحد الأقصى 20 MB لكل ملف
                  </p>
                  <input
                    ref={fileInputRef}
                    type="file"
                    multiple
                    accept=".jpg,.jpeg,.png,.webp"
                    className="d-none"
                    onChange={handleFilesChosen}
                  />
                </div>
              </div>

              {/* File Previews List */}
              {selectedFiles.length > 0 && (
                <div className="mb-4">
                  <div className="d-flex justify-content-between align-items-center mb-3">
                    <span className="fw-bold small text-muted">
                      الملفات المختارة ({selectedFiles.length} ملف)
                    </span>
                    <button
                      type="button"
                      onClick={() => setSelectedFiles([])}
                      className="btn btn-sm btn-link text-danger p-0 text-decoration-none small"
                    >
                      إلغاء تحديد الكل
                    </button>
                  </div>

                  <div className="row g-3">
                    {selectedFiles.map((item, index) => {
                      const isRequiredSlot = index < (requirement?.required_images_count || 0);

                      return (
                        <div className="col-sm-6 col-md-4 col-lg-3" key={item.id}>
                          <div className={`card h-100 rounded-3 overflow-hidden border ${item.error ? "border-danger" : "border-success-subtle"}`}>
                            <div className="position-relative bg-dark" style={{ height: "140px" }}>
                              <img
                                src={item.previewUrl}
                                alt={item.file.name}
                                className="w-100 h-100 object-fit-cover"
                              />
                              <button
                                type="button"
                                onClick={() => removeFile(item.id)}
                                className="btn btn-danger btn-sm position-absolute top-0 end-0 m-1 rounded-circle p-1 d-flex align-items-center justify-content-center"
                                style={{ width: "24px", height: "24px" }}
                                title="إزالة الملف"
                              >
                                <i className="fa-solid fa-xmark fs-xs"></i>
                              </button>
                              <span className="position-absolute bottom-0 start-0 m-1 badge bg-dark bg-opacity-75 small">
                                {isRequiredSlot ? `مطلوبة #${index + 1}` : `اختيارية`}
                              </span>
                            </div>
                            <div className="p-2 small">
                              <div className="text-truncate fw-medium">{item.file.name}</div>
                              <div className="d-flex justify-content-between text-muted fs-xs mt-1">
                                <span>{item.sizeMb.toFixed(1)} MB</span>
                                {item.error ? (
                                  <span className="text-danger fw-bold">خطأ في الملف</span>
                                ) : (
                                  <span className="text-success fw-bold">جاهز للرفع</span>
                                )}
                              </div>
                              {item.error && (
                                <div className="text-danger fs-xs mt-1 fw-bold">{item.error}</div>
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Submit Action */}
              <div className="d-flex flex-column flex-sm-row justify-content-between align-items-center gap-3 pt-3 border-top">
                <div className="small text-muted">
                  <i className="fa-solid fa-shield-halved text-success me-1"></i>
                  يتم التحقق من الصور وتأمين حفظها سحابياً بصورة فورية.
                </div>

                <button
                  type="submit"
                  disabled={submitting || selectedFiles.length === 0}
                  className="btn_1 px-5 py-3 fw-bold rounded-pill text-center shadow-sm"
                  style={{ backgroundColor: "var(--brand-action)" }}
                >
                  {submitting ? (
                    <span>
                      <span className="spinner-border spinner-border-sm me-2" role="status" aria-hidden="true"></span>
                      جاري فحص ورفع الصور...
                    </span>
                  ) : (
                    <span>
                      <i className="fa-solid fa-paper-plane me-2"></i>
                      تأكيد تسليم المشروع نهائياً
                    </span>
                  )}
                </button>
              </div>
            </form>
          </div>
        ) : (
          /* Submission Not Allowed Notice */
          <div className="card border-0 shadow-sm p-4 rounded-4 text-center mb-4 bg-white">
            {status === "submitted" || status === "resubmitted" || status === "under_review" ? (
              <div className="py-3">
                <i className="fa-solid fa-clock-rotate-left fs-1 text-info mb-3"></i>
                <h4 className="fw-bold" style={{ color: "var(--brand-primary)" }}>
                  مشروعك قيد مراجعة المشرف الأكاديمي
                </h4>
                <p className="text-muted small max-w-lg mx-auto mb-0">
                  تم استلام ملفات مشروعك وتتم مراجعتها حالياً. ستظهر لك الملاحظات والاعتماد فور صدور قرار المشرف.
                </p>
              </div>
            ) : status === "approved" ? (
              <div className="py-3">
                <i className="fa-solid fa-circle-check fs-1 text-success mb-3"></i>
                <h4 className="fw-bold text-success">تم اعتماد واجتياز مشروع التخرج بنجاح</h4>
                <p className="text-muted small max-w-lg mx-auto mb-0">
                  أكملت بنجاح متطلبات المشروع، ويمكنك الآن متابعة استحقاق وإصدار شهادتك المعتمدة.
                </p>
              </div>
            ) : (
              <div className="py-3">
                <i className="fa-solid fa-lock fs-1 text-muted mb-3"></i>
                <h4 className="fw-bold text-muted">باب التسليم مغلق حالياً</h4>
                <p className="text-muted small max-w-lg mx-auto mb-0">
                  انتهت فترة التسليم المحددة لهذه الدفعة أو تم استنفاد الحد الأقصى لمحاولات إعادة التقديم.
                </p>
              </div>
            )}
          </div>
        )}
      </div>

      <Footer />
    </main>
  );
}
