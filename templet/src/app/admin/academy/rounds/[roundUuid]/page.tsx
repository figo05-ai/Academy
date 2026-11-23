"use client";

import { useEffect, useState, use } from "react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { apiRequest } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";

interface RoundDetail {
  uuid: string;
  round_number: number;
  title: string;
  type: string;
  status: string;
  capacity: number;
  enrolled_count: number;
  start_date?: string;
  end_date?: string;
  is_project_required: boolean;
  is_draft: boolean;
  is_active: boolean;
  is_closed: boolean;
  is_archived: boolean;
  course?: {
    uuid: string;
    title: string;
  };
  project_requirement?: {
    title: string;
    required_images_count: number;
    max_optional_images_count: number;
    max_resubmissions: number;
    grace_period_ends_at?: string;
  } | null;
}

interface InvitationLinkItem {
  uuid: string;
  name: string;
  token?: string;
  raw_token?: string;
  max_uses: number;
  used_count: number;
  remaining_uses: number;
  expires_at?: string;
  status: string;
  is_revoked: boolean;
  is_suspended: boolean;
  is_expired: boolean;
}

interface EnrollmentItem {
  uuid: string;
  status: string;
  enrollment_type: string;
  enrolled_at?: string;
  cancellation_reason?: string | null;
  user?: {
    uuid: string;
    name: string;
    email: string;
  };
  enrolled_by_admin?: {
    name: string;
  } | null;
}

interface CandidateStudent {
  uuid: string;
  name: string;
  email: string;
}

export default function RoundHubPage({
  params,
}: {
  params: Promise<{ roundUuid: string }>;
}) {
  const { roundUuid } = use(params);
  const router = useRouter();
  const { user, loading: authLoading } = useAuth();

  const [loading, setLoading] = useState(true);
  const [round, setRound] = useState<RoundDetail | null>(null);
  const [links, setLinks] = useState<InvitationLinkItem[]>([]);
  const [enrollments, setEnrollments] = useState<EnrollmentItem[]>([]);
  const [candidateStudents, setCandidateStudents] = useState<CandidateStudent[]>([]);
  const [selectedStudentUuid, setSelectedStudentUuid] = useState<string>("");
  const [actionLoading, setActionLoading] = useState(false);
  const [message, setMessage] = useState<{ type: "success" | "danger"; text: string } | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // New link modal/form state
  const [showLinkModal, setShowLinkModal] = useState(false);
  const [newLinkData, setNewLinkData] = useState({
    name: "رابط متدربين جدد",
    max_uses: "20",
    expires_at: "",
  });
  const [generatedRawToken, setGeneratedRawToken] = useState<string | null>(null);

  const loadData = async () => {
    setLoading(true);
    setErrorMsg(null);
    const [roundRes, linksRes, enrollRes, studentsRes] = await Promise.all([
      apiRequest<{ data: RoundDetail }>(`/v1/admin/rounds/${roundUuid}`),
      apiRequest<{ data: InvitationLinkItem[] }>(`/v1/admin/rounds/${roundUuid}/invitation-links`),
      apiRequest<{ data: EnrollmentItem[] }>(`/v1/admin/rounds/${roundUuid}/enrollments`),
      apiRequest<{ students: CandidateStudent[] }>("/v1/admin/students"),
    ]);

    if (roundRes.status === 403) {
      setErrorMsg("عفواً، ليس لديك صلاحية لإدارة هذه الدفعة (403 Forbidden).");
      setLoading(false);
      return;
    }

    if (roundRes.status === 401) {
      router.push(`/signin?redirect=/admin/academy/rounds/${roundUuid}`);
      return;
    }

    if (roundRes.ok && roundRes.data) {
      setRound(roundRes.data.data || (roundRes.data as any));
    }
    if (linksRes.ok && linksRes.data) {
      setLinks(linksRes.data.data || (linksRes.data as any));
    }
    if (enrollRes.ok && enrollRes.data) {
      setEnrollments(enrollRes.data.data || (enrollRes.data as any));
    }
    if (studentsRes.ok && studentsRes.data) {
      setCandidateStudents(studentsRes.data.students || []);
    }
    setLoading(false);
  };

  useEffect(() => {
    if (!authLoading) {
      if (!user) {
        router.push(`/signin?redirect=/admin/academy/rounds/${roundUuid}`);
      } else if (!user.is_admin) {
        setLoading(false);
        setErrorMsg("عفواً، لا تملك صلاحية المشرف للوصول إلى إدارة الدفعة (403 Forbidden).");
      } else {
        loadData();
      }
    }
  }, [roundUuid, user, authLoading]);

  // Lifecycle actions
  const handleLifecycle = async (action: "activate" | "close" | "reopen" | "archive" | "restore") => {
    setActionLoading(true);
    setMessage(null);
    let body = {};
    if (action === "reopen") {
      const newEndDate = prompt("أدخل تاريخ الختام الجديد (YYYY-MM-DD HH:MM:SS):", new Date(Date.now() + 86400000 * 14).toISOString().slice(0, 19).replace("T", " "));
      if (!newEndDate) {
        setActionLoading(false);
        return;
      }
      body = { new_end_date: newEndDate };
    }

    const res = await apiRequest(`/v1/admin/rounds/${roundUuid}/${action}`, {
      method: "POST",
      body: JSON.stringify(body),
    });

    setActionLoading(false);
    if (res.ok) {
      setMessage({ type: "success", text: `تم تنفيذ الإجراء (${action}) بنجاح.` });
      loadData();
    } else {
      setMessage({ type: "danger", text: res.message || "تعذر تنفيذ الإجراء المطلوب." });
    }
  };

  // Create Invitation Link
  const handleCreateLink = async (e: React.FormEvent) => {
    e.preventDefault();
    setActionLoading(true);
    setMessage(null);

    const payload: any = {
      name: newLinkData.name,
      max_uses: parseInt(newLinkData.max_uses),
    };
    if (newLinkData.expires_at) {
      payload.expires_at = newLinkData.expires_at;
    }

    const res = await apiRequest(`/v1/admin/rounds/${roundUuid}/invitation-links`, {
      method: "POST",
      body: JSON.stringify(payload),
    });

    setActionLoading(false);
    if (res.ok) {
      const linkItem = res.data?.data || res.data;
      setGeneratedRawToken(linkItem?.raw_token || null);
      setMessage({ type: "success", text: "تم إنشاء رابط الدعوة بنجاح!" });
      loadData();
    } else {
      setMessage({ type: "danger", text: res.message || "تعذر إنشاء رابط الدعوة." });
    }
  };

  // Link actions
  const handleLinkAction = async (linkUuid: string, action: "suspend" | "reactivate" | "revoke") => {
    setActionLoading(true);
    const res = await apiRequest(`/v1/admin/invitation-links/${linkUuid}/${action}`, {
      method: "POST",
    });
    setActionLoading(false);
    if (res.ok) {
      setMessage({ type: "success", text: `تم تحديث حالة الرابط بنجاح.` });
      loadData();
    } else {
      setMessage({ type: "danger", text: res.message || "تعذر تحديث الرابط." });
    }
  };

  // Manual enrollment
  const handleManualEnroll = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedStudentUuid) return;

    setActionLoading(true);
    const res = await apiRequest(`/v1/admin/rounds/${roundUuid}/enrollments`, {
      method: "POST",
      body: JSON.stringify({ user_uuid: selectedStudentUuid }),
    });

    setActionLoading(false);
    if (res.ok) {
      setMessage({ type: "success", text: "تم قيد الطالب بالدفعة بنجاح." });
      setSelectedStudentUuid("");
      loadData();
    } else {
      setMessage({ type: "danger", text: res.message || "تعذر تسجيل الطالب." });
    }
  };

  // Cancel / Reactivate enrollment
  const handleCancelEnrollment = async (enrollmentUuid: string) => {
    const reason = prompt("أدخل سبب إلغاء القيد:", "طلب الطالب إلغاء الاشتراك لظروف خاصة");
    if (!reason) return;

    setActionLoading(true);
    const res = await apiRequest(`/v1/admin/enrollments/${enrollmentUuid}/cancel`, {
      method: "POST",
      body: JSON.stringify({ reason }),
    });
    setActionLoading(false);
    if (res.ok) {
      setMessage({ type: "success", text: "تم إلغاء قيد الطالب بنجاح." });
      loadData();
    } else {
      setMessage({ type: "danger", text: res.message || "تعذر إلغاء القيد." });
    }
  };

  const handleReactivateEnrollment = async (enrollmentUuid: string) => {
    setActionLoading(true);
    const res = await apiRequest(`/v1/admin/enrollments/${enrollmentUuid}/reactivate`, {
      method: "POST",
    });
    setActionLoading(false);
    if (res.ok) {
      setMessage({ type: "success", text: "تمت إعادة تفعيل قيد الطالب بنجاح." });
      loadData();
    } else {
      setMessage({ type: "danger", text: res.message || "تعذر إعادة التفعيل." });
    }
  };

  return (
    <main className="main-wrapper" dir="rtl">
      <Header />

      <section className="section_padding" style={{ backgroundColor: "var(--bg-page)", minHeight: "85vh" }}>
        <div className="container">
          {/* Breadcrumb Navigation */}
          <div className="mb-4">
            {round?.course?.uuid ? (
              <Link href={`/admin/academy/courses/${round.course.uuid}/rounds`} className="text-muted small fw-bold text-decoration-none">
                <i className="fa-solid fa-arrow-right me-1"></i> العودة لدفعات الكورس
              </Link>
            ) : (
              <Link href="/admin/academy" className="text-muted small fw-bold text-decoration-none">
                <i className="fa-solid fa-arrow-right me-1"></i> العودة لمنظومة الأكاديمية
              </Link>
            )}
          </div>

          {loading ? (
            <div className="card border-0 shadow-sm p-5 text-center rounded-4 mx-auto" style={{ maxWidth: "600px" }}>
              <div className="spinner-border text-success mx-auto mb-3" role="status"></div>
              <p className="text-muted small">جاري تحميل بيانات الدفعة ومحور الإدارة...</p>
            </div>
          ) : errorMsg && !round ? (
            <div className="card border-0 shadow-sm p-5 text-center rounded-4 mx-auto" style={{ maxWidth: "600px" }}>
              <i className="fa-solid fa-triangle-exclamation text-danger fs-1 mb-3"></i>
              <h4 className="fw-bold text-danger mb-2">تعذر الوصول إلى الدفعة</h4>
              <p className="text-muted small mb-4">{errorMsg}</p>
              <Link href="/admin/academy" className="btn_1 mx-auto">
                العودة للوحة الإدارة
              </Link>
            </div>
          ) : round ? (
            <div>
              {/* Round Hub Hero Card */}
              <div
                className="card border-0 shadow-sm p-4 p-md-5 rounded-4 mb-4"
                style={{ backgroundColor: "#ffffff", border: "1px solid var(--border-color)", borderRadius: "24px" }}
              >
                <div className="d-flex flex-column flex-md-row justify-content-between align-items-md-center gap-3">
                  <div>
                    <span
                      className="d-inline-flex align-items-center gap-2 px-3 py-1.5 rounded-pill fw-bold mb-3"
                      style={{ backgroundColor: "var(--bg-alt)", color: "var(--brand-action)", fontSize: "12px", border: "1px solid var(--accent-mint)" }}
                    >
                      الدفعة #{round.round_number} • {round.course?.title}
                    </span>

                    <h1 className="fw-black mb-2" style={{ color: "var(--brand-primary)", fontSize: "1.85rem" }}>
                      {round.title}
                    </h1>
                    <p className="text-muted small mb-0">
                      نوع التدريب: <strong>{round.type}</strong> | السعة: <strong>{round.capacity} مقعد</strong> | المسجلون: <strong className="text-success">{round.enrolled_count} طالب</strong>
                    </p>
                  </div>

                  <div className="d-flex flex-wrap gap-2">
                    <Link
                      href={`/admin/academy/rounds/${roundUuid}/edit`}
                      className="btn btn-outline-secondary px-3 py-2 rounded-pill small fw-bold"
                    >
                      <i className="fa-solid fa-pen-to-square me-1"></i> تعديل بيانات الدفعة
                    </Link>

                    {/* Lifecycle Action Buttons */}
                    {round.status === "draft" && (
                      <button
                        onClick={() => handleLifecycle("activate")}
                        disabled={actionLoading}
                        className="btn_1 px-4 py-2 small fw-bold"
                        style={{ backgroundColor: "var(--brand-action)" }}
                      >
                        <i className="fa-solid fa-play me-1"></i> تفعيل الدفعة رسمياً
                      </button>
                    )}

                    {round.status === "active" && (
                      <button
                        onClick={() => handleLifecycle("close")}
                        disabled={actionLoading}
                        className="btn btn-danger px-4 py-2 rounded-pill small fw-bold"
                      >
                        <i className="fa-solid fa-lock me-1"></i> إغلاق الدفعة
                      </button>
                    )}

                    {round.status === "closed" && (
                      <>
                        <button
                          onClick={() => handleLifecycle("reopen")}
                          disabled={actionLoading}
                          className="btn btn-outline-primary px-3 py-2 rounded-pill small fw-bold"
                        >
                          <i className="fa-solid fa-arrow-rotate-left me-1"></i> تمديد وإعادة فتح
                        </button>
                        <button
                          onClick={() => handleLifecycle("archive")}
                          disabled={actionLoading}
                          className="btn btn-secondary px-3 py-2 rounded-pill small fw-bold"
                        >
                          <i className="fa-solid fa-box-archive me-1"></i> أرشفة
                        </button>
                      </>
                    )}

                    {round.status === "archived" && (
                      <button
                        onClick={() => handleLifecycle("restore")}
                        disabled={actionLoading}
                        className="btn btn-outline-secondary px-3 py-2 rounded-pill small fw-bold"
                      >
                        <i className="fa-solid fa-trash-can-arrow-up me-1"></i> استعادة من الأرشيف
                      </button>
                    )}
                  </div>
                </div>
              </div>

              {message && (
                <div className={`alert alert-${message.type} rounded-3 text-center small mb-4`}>
                  {message.text}
                </div>
              )}

              {/* Status Alert Summary */}
              <div className="row g-3 mb-4">
                <div className="col-md-3">
                  <div className="card border-0 shadow-sm p-3 rounded-4 text-center" style={{ backgroundColor: "#ffffff", border: "1px solid var(--border-color)" }}>
                    <div className="text-muted small mb-1">حالة الدفعة</div>
                    <div className="fw-bold">
                      {round.status === "active" ? (
                        <span className="badge bg-success-subtle text-success border border-success-subtle px-3 py-1.5 rounded-pill">نشطة ومتاحة للطلاب</span>
                      ) : round.status === "draft" ? (
                        <span className="badge bg-warning-subtle text-warning-emphasis border border-warning px-3 py-1.5 rounded-pill">قيد الإعداد (مسودة)</span>
                      ) : round.status === "closed" ? (
                        <span className="badge bg-secondary-subtle text-secondary border px-3 py-1.5 rounded-pill">مغلقة ومكتملة</span>
                      ) : (
                        <span className="badge bg-info-subtle text-info border px-3 py-1.5 rounded-pill">مؤرشفة</span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="col-md-3">
                  <div className="card border-0 shadow-sm p-3 rounded-4 text-center" style={{ backgroundColor: "#ffffff", border: "1px solid var(--border-color)" }}>
                    <div className="text-muted small mb-1">الطلاب المسجلون</div>
                    <div className="fw-black fs-5" style={{ color: "var(--brand-primary)" }}>{round.enrolled_count} طالب</div>
                  </div>
                </div>

                <div className="col-md-3">
                  <div className="card border-0 shadow-sm p-3 rounded-4 text-center" style={{ backgroundColor: "#ffffff", border: "1px solid var(--border-color)" }}>
                    <div className="text-muted small mb-1">المقاعد المتبقية</div>
                    <div className="fw-black fs-5 text-success">{round.capacity - round.enrolled_count} مقعد شاغر</div>
                  </div>
                </div>

                <div className="col-md-3">
                  <div className="card border-0 shadow-sm p-3 rounded-4 text-center" style={{ backgroundColor: "#ffffff", border: "1px solid var(--border-color)" }}>
                    <div className="text-muted small mb-1">مشروع التخرج</div>
                    <div className="fw-bold small" style={{ color: "var(--brand-action)" }}>
                      {round.is_project_required ? `إلزامي (${round.project_requirement?.required_images_count || 4} صور)` : "بدون مشروع"}
                    </div>
                  </div>
                </div>
              </div>

              {/* Graduation Projects Management Banner */}
              {round.is_project_required && (
                <div
                  className="card border-0 shadow-sm p-4 p-md-5 rounded-4 mb-4"
                  style={{ backgroundColor: "#ffffff", border: "1px solid var(--border-color)", borderRadius: "24px" }}
                >
                  <div className="d-flex flex-column flex-md-row justify-content-between align-items-md-center gap-3">
                    <div>
                      <h3 className="fw-black mb-1 d-flex align-items-center gap-2" style={{ color: "var(--brand-primary)" }}>
                        <i className="fa-solid fa-graduation-cap text-success"></i>
                        مشاريع التخرج والتقييم الأكاديمي
                      </h3>
                      <p className="text-muted small mb-0">
                        متابعة تسليمات الطلاب، مراجعة واعتماد التصاميم، إرسال الملاحظات، والنشر في المعرض العام.
                      </p>
                    </div>

                    <Link
                      href={`/admin/academy/rounds/${roundUuid}/projects`}
                      className="btn_1 px-4 py-2.5 fw-bold rounded-pill text-center shadow-sm text-decoration-none"
                      style={{ backgroundColor: "var(--brand-action)" }}
                    >
                      <i className="fa-solid fa-folder-open me-2"></i>
                      مراجعة مشاريع الطلاب
                    </Link>
                  </div>
                </div>
              )}

              {/* Certificates & Accreditation Hub Banner */}
              <div
                className="card border-0 shadow-sm p-4 p-md-5 rounded-4 mb-4"
                style={{ backgroundColor: "#ffffff", border: "1px solid var(--border-color)", borderRadius: "24px" }}
              >
                <div className="d-flex flex-column flex-md-row justify-content-between align-items-md-center gap-3">
                  <div>
                    <h3 className="fw-black mb-1 d-flex align-items-center gap-2" style={{ color: "var(--brand-primary)" }}>
                      <i className="fa-solid fa-award text-warning"></i>
                      الشهادات واستحقاقات التخرج الرسمية
                    </h3>
                    <p className="text-muted small mb-0">
                      متابعة إصدار الشهادات المعتمدة، استحقاقات الطلاب، تصحيح الأسماء بالإنجليزية، وإدارة أذونات التحميل.
                    </p>
                  </div>

                  <Link
                    href="/admin/academy/certificates"
                    className="btn btn-outline-warning px-4 py-2.5 fw-bold rounded-pill text-dark text-center shadow-sm text-decoration-none"
                    style={{ border: "1px solid #f59e0b" }}
                  >
                    <i className="fa-solid fa-certificate me-2 text-warning"></i>
                    إدارة شهادات الدفعة
                  </Link>
                </div>
              </div>

              {/* 1. Invitation Links Management Section */}
              <div className="card border-0 shadow-sm p-4 p-md-5 rounded-4 mb-4" style={{ backgroundColor: "#ffffff", border: "1px solid var(--border-color)", borderRadius: "24px" }}>
                <div className="d-flex flex-column flex-md-row justify-content-between align-items-md-center gap-3 mb-4">
                  <div>
                    <h3 className="fw-black mb-1 d-flex align-items-center gap-2" style={{ color: "var(--brand-primary)" }}>
                      <i className="fa-solid fa-link text-success"></i>
                      روابط الدعوة والتسجيل بالدفعة
                    </h3>
                    <p className="text-muted small mb-0">روابط آمنة ذات حد أقصى للاستخدام وتاريخ انتهاء لانضمام الطلاب للدفعة.</p>
                  </div>

                  <button
                    onClick={() => { setShowLinkModal(!showLinkModal); setGeneratedRawToken(null); }}
                    className="btn_1 px-3 py-2 small fw-bold"
                    style={{ backgroundColor: "var(--brand-action)" }}
                  >
                    <i className="fa-solid fa-plus me-1"></i> إنشاء رابط دعوة جديد
                  </button>
                </div>

                {/* Create Link Drawer / Modal Box */}
                {showLinkModal && (
                  <div className="p-4 rounded-4 mb-4 border" style={{ backgroundColor: "var(--bg-alt)" }}>
                    <h5 className="fw-bold mb-3" style={{ color: "var(--brand-primary)" }}>
                      إعداد رابط دعوة جديد
                    </h5>
                    <form onSubmit={handleCreateLink}>
                      <div className="row g-3">
                        <div className="col-md-5">
                          <label className="form-label small fw-bold">اسم / وصف الرابط *</label>
                          <input
                            type="text"
                            required
                            className="form-control form-control-sm"
                            value={newLinkData.name}
                            onChange={(e) => setNewLinkData({ ...newLinkData, name: e.target.value })}
                          />
                        </div>
                        <div className="col-md-3">
                          <label className="form-label small fw-bold">الحد الأقصى للاستخدام *</label>
                          <input
                            type="number"
                            required
                            min="1"
                            className="form-control form-control-sm"
                            value={newLinkData.max_uses}
                            onChange={(e) => setNewLinkData({ ...newLinkData, max_uses: e.target.value })}
                          />
                        </div>
                        <div className="col-md-4">
                          <label className="form-label small fw-bold">تاريخ الانتهاء (اختياري)</label>
                          <input
                            type="datetime-local"
                            className="form-control form-control-sm"
                            value={newLinkData.expires_at}
                            onChange={(e) => setNewLinkData({ ...newLinkData, expires_at: e.target.value })}
                          />
                        </div>
                      </div>

                      <div className="d-flex justify-content-end gap-2 mt-3">
                        <button type="button" onClick={() => setShowLinkModal(false)} className="btn btn-sm btn-light border">
                          إغلاق
                        </button>
                        <button type="submit" disabled={actionLoading} className="btn btn-sm btn-success fw-bold px-3">
                          إنشاء الرابط فوراً
                        </button>
                      </div>
                    </form>

                    {generatedRawToken && (
                      <div className="alert alert-success mt-3 p-3 rounded-3 small">
                        <div className="fw-bold mb-1">
                          <i className="fa-solid fa-circle-check me-1"></i> تم إنشاء الرابط بنجاح!
                        </div>
                        <div className="font-monospace text-break bg-white p-2 rounded border mt-1 select-all">
                          {typeof window !== "undefined" ? window.location.origin : ""}/invitation/{generatedRawToken}
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {/* Links Table */}
                <div className="table-responsive">
                  <table className="table align-middle mb-0 text-end">
                    <thead style={{ backgroundColor: "var(--bg-alt)" }}>
                      <tr>
                        <th className="py-2.5 px-3 text-muted small fw-bold">اسم / وصف الرابط</th>
                        <th className="py-2.5 px-3 text-muted small fw-bold">الاستخدامات / الحد الأقصى</th>
                        <th className="py-2.5 px-3 text-muted small fw-bold">تاريخ الانتهاء</th>
                        <th className="py-2.5 px-3 text-muted small fw-bold">الحالة</th>
                        <th className="py-2.5 px-3 text-muted small fw-bold text-center">الإجراءات</th>
                      </tr>
                    </thead>
                    <tbody>
                      {links.length === 0 ? (
                        <tr>
                          <td colSpan={5} className="py-4 text-center text-muted small">
                            لا توجد روابط دعوة مخصصة لهذه الدفعة حتى الآن.
                          </td>
                        </tr>
                      ) : (
                        links.map((link) => (
                          <tr key={link.uuid}>
                            <td className="py-2.5 px-3">
                              <div className="fw-bold" style={{ color: "var(--brand-primary)" }}>{link.name}</div>
                            </td>
                            <td className="py-2.5 px-3 small">
                              <strong>{link.used_count}</strong> / {link.max_uses} ({link.remaining_uses} متبقٍ)
                            </td>
                            <td className="py-2.5 px-3 text-muted small">
                              {link.expires_at ? link.expires_at.slice(0, 16) : "مفتوح"}
                            </td>
                            <td className="py-2.5 px-3">
                              {link.is_revoked ? (
                                <span className="badge bg-danger-subtle text-danger border border-danger-subtle">ملغي نهائياً</span>
                              ) : link.is_suspended ? (
                                <span className="badge bg-warning-subtle text-warning border border-warning">معلق</span>
                              ) : link.is_expired ? (
                                <span className="badge bg-secondary-subtle text-secondary border">منتهي الصلاحية</span>
                              ) : (
                                <span className="badge bg-success-subtle text-success border border-success-subtle">صالح ونشط</span>
                              )}
                            </td>
                            <td className="py-2.5 px-3 text-center">
                              <div className="d-flex justify-content-center gap-1.5">
                                {!link.is_revoked && (
                                  <>
                                    {link.is_suspended ? (
                                      <button
                                        onClick={() => handleLinkAction(link.uuid, "reactivate")}
                                        className="btn btn-sm btn-outline-success py-1 px-2.5 small"
                                        title="تفعيل"
                                      >
                                        تفعيل
                                      </button>
                                    ) : (
                                      <button
                                        onClick={() => handleLinkAction(link.uuid, "suspend")}
                                        className="btn btn-sm btn-outline-warning py-1 px-2.5 small"
                                        title="تعليق"
                                      >
                                        تعليق
                                      </button>
                                    )}
                                    <button
                                      onClick={() => handleLinkAction(link.uuid, "revoke")}
                                      className="btn btn-sm btn-outline-danger py-1 px-2.5 small"
                                      title="إلغاء نهائي"
                                    >
                                      إلغاء نهائي
                                    </button>
                                  </>
                                )}
                              </div>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* 2. Enrolled Students Roster Section */}
              <div className="card border-0 shadow-sm p-4 p-md-5 rounded-4" style={{ backgroundColor: "#ffffff", border: "1px solid var(--border-color)", borderRadius: "24px" }}>
                <div className="d-flex flex-column flex-md-row justify-content-between align-items-md-center gap-3 mb-4">
                  <div>
                    <h3 className="fw-black mb-1 d-flex align-items-center gap-2" style={{ color: "var(--brand-primary)" }}>
                      <i className="fa-solid fa-user-graduate text-success"></i>
                      الطلاب المقيدون بالدفعة ({enrollments.length})
                    </h3>
                    <p className="text-muted small mb-0">سجل المتدربين المنضمين عبر روابط الدعوة أو المسجلين يدوياً من الإدارة.</p>
                  </div>

                  {/* Manual Enrollment Form */}
                  <form onSubmit={handleManualEnroll} className="d-flex gap-2">
                    <select
                      className="form-select form-select-sm"
                      value={selectedStudentUuid}
                      onChange={(e) => setSelectedStudentUuid(e.target.value)}
                      style={{ minWidth: "220px" }}
                    >
                      <option value="">اختر طالباً لتسجيله يدوياً...</option>
                      {candidateStudents.map((s) => (
                        <option key={s.uuid} value={s.uuid}>
                          {s.name} ({s.email})
                        </option>
                      ))}
                    </select>
                    <button type="submit" disabled={!selectedStudentUuid || actionLoading} className="btn btn-sm btn-success fw-bold text-nowrap">
                      <i className="fa-solid fa-user-plus me-1"></i> تسجيل طالب
                    </button>
                  </form>
                </div>

                {/* Students Table */}
                <div className="table-responsive">
                  <table className="table align-middle mb-0 text-end">
                    <thead style={{ backgroundColor: "var(--bg-alt)" }}>
                      <tr>
                        <th className="py-2.5 px-3 text-muted small fw-bold">اسم الطالب</th>
                        <th className="py-2.5 px-3 text-muted small fw-bold">البريد الإلكتروني</th>
                        <th className="py-2.5 px-3 text-muted small fw-bold">تاريخ التسجيل</th>
                        <th className="py-2.5 px-3 text-muted small fw-bold">طريقة الانضمام</th>
                        <th className="py-2.5 px-3 text-muted small fw-bold">حالة القيد</th>
                        <th className="py-2.5 px-3 text-muted small fw-bold text-center">الإجراءات</th>
                      </tr>
                    </thead>
                    <tbody>
                      {enrollments.length === 0 ? (
                        <tr>
                          <td colSpan={6} className="py-4 text-center text-muted small">
                            لم يسجل أي طالب في هذه الدفعة حتى الآن.
                          </td>
                        </tr>
                      ) : (
                        enrollments.map((enr) => (
                          <tr key={enr.uuid}>
                            <td className="py-2.5 px-3">
                              <div className="fw-bold" style={{ color: "var(--brand-primary)" }}>{enr.user?.name || "متدرب"}</div>
                            </td>
                            <td className="py-2.5 px-3 text-muted small font-monospace">
                              {enr.user?.email}
                            </td>
                            <td className="py-2.5 px-3 text-muted small">
                              {enr.enrolled_at ? enr.enrolled_at.slice(0, 16) : "—"}
                            </td>
                            <td className="py-2.5 px-3 small">
                              {enr.enrollment_type === "invitation_link" ? (
                                <span className="text-muted"><i className="fa-solid fa-link me-1 text-success"></i> رابط دعوة</span>
                              ) : (
                                <span className="text-muted"><i className="fa-solid fa-user-gear me-1 text-primary"></i> تسجيل إداري</span>
                              )}
                            </td>
                            <td className="py-2.5 px-3">
                              {enr.status === "active" ? (
                                <span className="badge bg-success-subtle text-success border border-success-subtle">نشط</span>
                              ) : (
                                <div>
                                  <span className="badge bg-danger-subtle text-danger border border-danger-subtle">ملغي القيد</span>
                                  {enr.cancellation_reason && (
                                    <div className="text-muted small mt-1" style={{ fontSize: "11px" }}>
                                      {enr.cancellation_reason}
                                    </div>
                                  )}
                                </div>
                              )}
                            </td>
                            <td className="py-2.5 px-3 text-center">
                              {enr.status === "active" ? (
                                <button
                                  onClick={() => handleCancelEnrollment(enr.uuid)}
                                  className="btn btn-sm btn-outline-danger py-1 px-2.5 small"
                                  title="إلغاء الاشتراك"
                                >
                                  إلغاء الاشتراك
                                </button>
                              ) : (
                                <button
                                  onClick={() => handleReactivateEnrollment(enr.uuid)}
                                  className="btn btn-sm btn-outline-success py-1 px-2.5 small"
                                  title="إعادة التفعيل"
                                >
                                  إعادة التفعيل
                                </button>
                              )}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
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
