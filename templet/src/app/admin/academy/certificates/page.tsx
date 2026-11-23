"use client";

import { useEffect, useState } from "react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { apiRequest } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";

interface CertificateRequestItem {
  uuid: string;
  round: {
    uuid: string;
    round_number: number;
    title: string;
    course: {
      uuid: string;
      title: string;
    };
  };
  student: {
    uuid: string;
    name: string;
    email: string;
    official_english_name?: string | null;
    is_english_name_locked?: boolean;
  };
  eligibility_source: "graduation_project" | "manual_admin" | "exception";
  status: "awaiting_english_name" | "approved" | "issued" | "rejected";
  is_exception: boolean;
  exception_reason?: string | null;
  approved_at?: string | null;
  notes?: string | null;
  created_at: string;
}

interface IssuedCertificateItem {
  uuid: string;
  certificate_number: string;
  issue_date: string;
  issuance_year: number;
  student_name_english: string;
  student_name_arabic?: string;
  course: {
    uuid: string;
    title: string;
  };
  round?: {
    uuid: string;
    round_number: number;
    title: string;
  };
  student?: {
    uuid: string;
    name: string;
    email?: string;
    official_english_name?: string;
    is_english_name_locked?: boolean;
  };
  template_version: string;
  is_active: boolean;
  is_historical: boolean;
  claim_status?: string | null;
  has_pdf: boolean;
  pdf_generated_at?: string;
  evaluation_completed: boolean;
  public_verification_url: string;
  download_grant?: {
    uuid: string;
    is_used: boolean;
    is_perpetual: boolean;
    expires_at?: string | null;
  } | null;
}

interface HistoricalClaimItem {
  uuid: string;
  certificate_number: string;
  student_name_english: string;
  student_name_arabic?: string;
  issue_date?: string;
  issuance_year?: number;
  claim_status: string;
  course?: {
    uuid: string;
    title: string;
  };
  student?: {
    uuid: string;
    name: string;
    email?: string;
  };
  claim_notes?: string;
  claim_requested_at?: string;
}

interface CourseItem {
  uuid: string;
  title: string;
}

export default function AdminCertificatesDashboardPage() {
  const router = useRouter();
  const { user, loading: authLoading } = useAuth();
  const [activeTab, setActiveTab] = useState<"requests" | "issued" | "claims">("requests");

  const [loading, setLoading] = useState(true);
  const [requests, setRequests] = useState<CertificateRequestItem[]>([]);
  const [issuedCerts, setIssuedCerts] = useState<IssuedCertificateItem[]>([]);
  const [claims, setClaims] = useState<HistoricalClaimItem[]>([]);
  const [courses, setCourses] = useState<CourseItem[]>([]);

  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Filters
  const [requestStatusFilter, setRequestStatusFilter] = useState<string>("all");
  const [issuedSearchQuery, setIssuedSearchQuery] = useState("");

  // Reopen Download Modal State
  const [reopenModalCert, setReopenModalCert] = useState<IssuedCertificateItem | null>(null);
  const [reopenDurationHours, setReopenDurationHours] = useState<number>(3);
  const [reopenReason, setReopenReason] = useState("");
  const [reopenSubmitting, setReopenSubmitting] = useState(false);

  // Supervisor English Name Correction Modal State
  const [correctNameStudent, setCorrectNameStudent] = useState<{ uuid: string; name: string; current_english_name?: string } | null>(null);
  const [newEnglishName, setNewEnglishName] = useState("");
  const [correctNameReason, setCorrectNameReason] = useState("");
  const [correctNameSubmitting, setCorrectNameSubmitting] = useState(false);
  const [correctNameError, setCorrectNameError] = useState<string | null>(null);

  // Review Claim Modal State
  const [reviewClaimCert, setReviewClaimCert] = useState<HistoricalClaimItem | null>(null);
  const [claimDecision, setClaimDecision] = useState<"approve" | "reject">("approve");
  const [claimRejectionReason, setClaimRejectionReason] = useState("");
  const [claimAdminNotes, setClaimAdminNotes] = useState("");
  const [claimReviewSubmitting, setClaimReviewSubmitting] = useState(false);

  // Import Historical Certificate Modal State
  const [importModalOpen, setImportModalOpen] = useState(false);
  const [importCourseUuid, setImportCourseUuid] = useState("");
  const [importStudentNameEn, setImportStudentNameEn] = useState("");
  const [importStudentNameAr, setImportStudentNameAr] = useState("");
  const [importCertNumber, setImportCertNumber] = useState("");
  const [importIssueYear, setImportIssueYear] = useState(new Date().getFullYear());
  const [importPdfFile, setImportPdfFile] = useState<File | null>(null);
  const [importNotes, setImportNotes] = useState("");
  const [importSubmitting, setImportSubmitting] = useState(false);
  const [importError, setImportError] = useState<string | null>(null);

  // Issuing / Regenerating State
  const [actionProcessingUuid, setActionProcessingUuid] = useState<string | null>(null);

  // Load Data
  const loadData = async () => {
    setLoading(true);
    setErrorMsg(null);

    try {
      // 1. Load Requests
      const reqRes = await apiRequest<{ data: CertificateRequestItem[] }>("/v1/admin/certificate-requests");
      if (reqRes.ok && reqRes.data) {
        setRequests(Array.isArray(reqRes.data) ? reqRes.data : ((reqRes.data as any).data || []));
      }

      // 2. Load Issued Certificates
      const certRes = await apiRequest<{ data: IssuedCertificateItem[] }>("/v1/admin/certificates");
      if (certRes.ok && certRes.data) {
        setIssuedCerts(Array.isArray(certRes.data) ? certRes.data : ((certRes.data as any).data || []));
      }

      // 3. Load Historical Claims
      const claimRes = await apiRequest<{ data: HistoricalClaimItem[] }>("/v1/admin/certificates/claims");
      if (claimRes.ok && claimRes.data) {
        setClaims(Array.isArray(claimRes.data) ? claimRes.data : ((claimRes.data as any).data || []));
      }

      // 4. Load Courses for Import Form
      const overviewRes = await apiRequest<{ courses: CourseItem[] }>("/v1/admin/academy/overview");
      if (overviewRes.ok && overviewRes.data?.courses) {
        setCourses(overviewRes.data.courses);
        if (overviewRes.data.courses.length > 0 && !importCourseUuid) {
          setImportCourseUuid(overviewRes.data.courses[0].uuid);
        }
      }
    } catch (e: any) {
      setErrorMsg(e?.message || "تعذر تحميل بيانات إدارة الشهادات.");
    }

    setLoading(false);
  };

  useEffect(() => {
    if (!authLoading) {
      if (!user) {
        router.push("/signin?redirect=/admin/academy/certificates");
      } else if (!user.is_admin) {
        router.push("/user/dashboard");
      } else {
        loadData();
      }
    }
  }, [user, authLoading]);

  // Issue Certificate Action
  const handleIssueCertificate = async (reqUuid: string) => {
    setActionProcessingUuid(reqUuid);
    setErrorMsg(null);

    const res = await apiRequest(`/v1/admin/certificate-requests/${reqUuid}/issue`, {
      method: "POST",
    });

    if (res.ok) {
      setSuccessMsg("تم إصدار الشهادة الرسمية بنجاح وتعيين رقم مسلسل موثق وبدء توليد ملف PDF.");
      await loadData();
    } else {
      setErrorMsg(res.message || "فشل إصدار الشهادة.");
    }
    setActionProcessingUuid(null);
  };

  // Reopen Download Entitlement
  const handleReopenDownloadSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reopenModalCert) return;

    setReopenSubmitting(true);
    setErrorMsg(null);

    const res = await apiRequest(`/v1/admin/certificates/${reopenModalCert.uuid}/reopen-download`, {
      method: "POST",
      body: JSON.stringify({
        duration_hours: reopenDurationHours,
        reason: reopenReason.trim() || "إعادة فتح صلاحية التحميل بطلب من المتدرب",
      }),
    });

    if (res.ok) {
      setSuccessMsg(
        `تمت إعادة فتح صلاحية التحميل للشهادة (${reopenModalCert.certificate_number}) لمدة ${reopenDurationHours} ساعة بنجاح.`
      );
      setReopenModalCert(null);
      setReopenReason("");
      await loadData();
    } else {
      setErrorMsg(res.message || "تعذر إعادة فتح صلاحية التحميل.");
    }
    setReopenSubmitting(false);
  };

  // Regenerate PDF
  const handleRegeneratePdf = async (certUuid: string, certNumber: string) => {
    if (!confirm(`هل أنت متأكد من إعادة توليد ملف PDF للشهادة (${certNumber})؟ سيتم الحفاظ على الرقم المسلسل وتاريخ الإصدار بدقة.`)) {
      return;
    }

    setActionProcessingUuid(certUuid);
    setErrorMsg(null);

    const res = await apiRequest(`/v1/admin/certificates/${certUuid}/regenerate-pdf`, {
      method: "POST",
    });

    if (res.ok) {
      setSuccessMsg(`تم إدراج إعادة توليد ملف PDF للشهادة (${certNumber}) في قائمة المعالجة بنجاح.`);
      await loadData();
    } else {
      setErrorMsg(res.message || "تعذر إعادة توليد ملف PDF للشهادة.");
    }
    setActionProcessingUuid(null);
  };

  // Supervisor English Name Correction
  const handleCorrectEnglishNameSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!correctNameStudent) return;

    setCorrectNameSubmitting(true);
    setCorrectNameError(null);

    const res = await apiRequest(`/v1/admin/users/${correctNameStudent.uuid}/correct-english-name`, {
      method: "POST",
      body: JSON.stringify({
        official_english_name: newEnglishName.trim(),
        reason: correctNameReason.trim(),
      }),
    });

    if (res.ok) {
      setSuccessMsg(
        `تم تصحيح الاسم الإنجليزي الرسمي للمتدرب (${correctNameStudent.name}) إلى "${newEnglishName.trim()}" مع توثيق سجل التدقيق.`
      );
      setCorrectNameStudent(null);
      setNewEnglishName("");
      setCorrectNameReason("");
      await loadData();
    } else {
      setCorrectNameError(res.message || "تعذر تصحيح الاسم الإنجليزي.");
    }
    setCorrectNameSubmitting(false);
  };

  // Review Historical Claim
  const handleReviewClaimSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reviewClaimCert) return;

    setClaimReviewSubmitting(true);
    setErrorMsg(null);

    const res = await apiRequest(`/v1/admin/certificates/${reviewClaimCert.uuid}/claims/review`, {
      method: "POST",
      body: JSON.stringify({
        decision: claimDecision,
        rejection_reason: claimDecision === "reject" ? claimRejectionReason.trim() : null,
        admin_notes: claimAdminNotes.trim(),
      }),
    });

    if (res.ok) {
      setSuccessMsg(
        `تم ${claimDecision === "approve" ? "اعتماد" : "رفض"} طلب إثبات ملكية الشهادة (${reviewClaimCert.certificate_number}) بنجاح.`
      );
      setReviewClaimCert(null);
      setClaimRejectionReason("");
      setClaimAdminNotes("");
      await loadData();
    } else {
      setErrorMsg(res.message || "تعذر مراجعة طلب إثبات الملكية.");
    }
    setClaimReviewSubmitting(false);
  };

  // Import Historical Certificate
  const handleImportSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!importPdfFile) {
      setImportError("يرجى اختيار ملف PDF للشهادة التاريخية.");
      return;
    }

    setImportSubmitting(true);
    setImportError(null);

    const formData = new FormData();
    formData.append("course_id", importCourseUuid);
    formData.append("student_name_english", importStudentNameEn.trim());
    if (importStudentNameAr.trim()) {
      formData.append("student_name_arabic", importStudentNameAr.trim());
    }
    formData.append("certificate_number", importCertNumber.trim());
    formData.append("issuance_year", String(importIssueYear));
    formData.append("pdf_file", importPdfFile);
    if (importNotes.trim()) {
      formData.append("notes", importNotes.trim());
    }

    const res = await apiRequest("/v1/admin/certificates/historical/import", {
      method: "POST",
      body: formData,
    });

    if (res.ok) {
      setSuccessMsg(`تم استيراد الشهادة التاريخية (${importCertNumber}) وتوليد رمز QR للتحقق العام بنجاح.`);
      setImportModalOpen(false);
      setImportStudentNameEn("");
      setImportStudentNameAr("");
      setImportCertNumber("");
      setImportPdfFile(null);
      setImportNotes("");
      await loadData();
    } else {
      setImportError(res.message || "تعذر استيراد الشهادة التاريخية.");
    }
    setImportSubmitting(false);
  };

  // Filtered lists
  const filteredRequests = requests.filter((r) => {
    if (requestStatusFilter === "all") return true;
    return r.status === requestStatusFilter;
  });

  const filteredIssuedCerts = issuedCerts.filter((c) => {
    if (!issuedSearchQuery.trim()) return true;
    const q = issuedSearchQuery.toLowerCase();
    return (
      c.certificate_number.toLowerCase().includes(q) ||
      c.student_name_english.toLowerCase().includes(q) ||
      (c.student_name_arabic && c.student_name_arabic.includes(q)) ||
      c.course.title.toLowerCase().includes(q)
    );
  });

  return (
    <main className="main-wrapper" dir="rtl">
      <Header />

      <section className="section_padding" style={{ backgroundColor: "var(--bg-page)", minHeight: "85vh" }}>
        <div className="container">
          {/* Breadcrumb & Top Bar */}
          <div className="d-flex align-items-center justify-content-between mb-4 flex-wrap gap-2">
            <div className="d-flex align-items-center gap-2">
              <Link href="/admin/academy" className="text-muted text-decoration-none small">
                <i className="fa-solid fa-arrow-right me-1"></i> لوحة الأكاديمية
              </Link>
              <span className="text-muted small">/</span>
              <span className="fw-bold small" style={{ color: "var(--brand-primary)" }}>
                إدارة الشهادات والاعتمادات الرسمية
              </span>
            </div>

            <div className="d-flex gap-2">
              <button
                onClick={() => setImportModalOpen(true)}
                className="btn btn-outline-warning rounded-pill px-3 py-1.5 small fw-bold text-dark d-flex align-items-center gap-1.5"
              >
                <i className="fa-solid fa-file-import"></i>
                استيراد شهادة تاريخية
              </button>
            </div>
          </div>

          {/* Hero Banner Card */}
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
                  إدارة الاعتمادات الأكاديمية والشهادات
                </span>

                <h1 className="fw-black mb-2" style={{ color: "var(--brand-primary)", fontSize: "2rem" }}>
                  الشهادات، الاستحقاقات وتراخيص التحميل
                </h1>
                <p className="text-muted small mb-0">
                  مراجعة استحقاقات الطلاب، إصدار الشهادات الرسمية، إدارة أذونات التحميل الأحادية، وإعادة التوليد بدقة الحفظ.
                </p>
              </div>

              {/* Stats overview pills */}
              <div className="d-flex gap-2 flex-wrap">
                <div className="p-3 rounded-4 text-center" style={{ backgroundColor: "var(--bg-alt)", minWidth: "110px" }}>
                  <div className="fs-4 fw-black" style={{ color: "var(--brand-primary)" }}>
                    {requests.length}
                  </div>
                  <div className="text-muted small fw-bold">طلبات الاستحقاق</div>
                </div>
                <div className="p-3 rounded-4 text-center" style={{ backgroundColor: "var(--bg-alt)", minWidth: "110px" }}>
                  <div className="fs-4 fw-black text-success">
                    {issuedCerts.length}
                  </div>
                  <div className="text-muted small fw-bold">شهادات مصدرة</div>
                </div>
                <div className="p-3 rounded-4 text-center" style={{ backgroundColor: "var(--bg-alt)", minWidth: "110px" }}>
                  <div className="fs-4 fw-black text-warning">
                    {claims.length}
                  </div>
                  <div className="text-muted small fw-bold">مطالبات سابقة</div>
                </div>
              </div>
            </div>
          </div>

          {/* Feedback Alerts */}
          {successMsg && (
            <div className="alert alert-success d-flex align-items-center justify-content-between rounded-4 p-3 mb-4 shadow-sm">
              <div className="d-flex align-items-center gap-2">
                <i className="fa-solid fa-circle-check fs-5"></i>
                <span className="small fw-bold">{successMsg}</span>
              </div>
              <button
                type="button"
                className="btn-close"
                onClick={() => setSuccessMsg(null)}
                aria-label="Close"
              ></button>
            </div>
          )}

          {errorMsg && (
            <div className="alert alert-danger d-flex align-items-center justify-content-between rounded-4 p-3 mb-4 shadow-sm">
              <div className="d-flex align-items-center gap-2">
                <i className="fa-solid fa-triangle-exclamation fs-5"></i>
                <span className="small fw-bold">{errorMsg}</span>
              </div>
              <button
                type="button"
                className="btn-close"
                onClick={() => setErrorMsg(null)}
                aria-label="Close"
              ></button>
            </div>
          )}

          {/* Navigation Tabs */}
          <div className="d-flex gap-2 border-bottom pb-2 mb-4 overflow-x-auto">
            <button
              onClick={() => setActiveTab("requests")}
              className={`btn rounded-pill px-4 py-2 small fw-bold ${
                activeTab === "requests" ? "btn-dark" : "btn-light text-muted"
              }`}
            >
              <i className="fa-solid fa-list-check me-2"></i>
              طلبات واستحقاقات الشهادات ({requests.length})
            </button>

            <button
              onClick={() => setActiveTab("issued")}
              className={`btn rounded-pill px-4 py-2 small fw-bold ${
                activeTab === "issued" ? "btn-dark" : "btn-light text-muted"
              }`}
            >
              <i className="fa-solid fa-award me-2 text-warning"></i>
              الشهادات الصادرة وتراخيص التحميل ({issuedCerts.length})
            </button>

            <button
              onClick={() => setActiveTab("claims")}
              className={`btn rounded-pill px-4 py-2 small fw-bold ${
                activeTab === "claims" ? "btn-dark" : "btn-light text-muted"
              }`}
            >
              <i className="fa-solid fa-clock-rotate-left me-2 text-info"></i>
              مطالبات الشهادات التاريخية ({claims.length})
            </button>
          </div>

          {/* Loading Indicator */}
          {loading ? (
            <div className="card border-0 shadow-sm p-5 text-center rounded-4 mx-auto" style={{ maxWidth: "600px" }}>
              <div className="spinner-border text-success mx-auto mb-3" role="status"></div>
              <p className="text-muted small">جاري تحميل سجلات الشهادات...</p>
            </div>
          ) : (
            <>
              {/* TAB 1: CERTIFICATE REQUESTS & ELIGIBILITY */}
              {activeTab === "requests" && (
                <div>
                  {/* Filter Toolbar */}
                  <div className="d-flex justify-content-between align-items-center mb-3 flex-wrap gap-2">
                    <div className="d-flex gap-2 align-items-center">
                      <span className="text-muted small fw-bold">تصفية حسب الحالة:</span>
                      {["all", "awaiting_english_name", "approved", "issued"].map((st) => (
                        <button
                          key={st}
                          onClick={() => setRequestStatusFilter(st)}
                          className={`btn btn-sm rounded-pill px-3 fw-bold ${
                            requestStatusFilter === st ? "btn-success" : "btn-light border"
                          }`}
                        >
                          {st === "all"
                            ? "الكل"
                            : st === "awaiting_english_name"
                            ? "بانتظار الاسم الإنجليزي"
                            : st === "approved"
                            ? "معتمد للإصدار"
                            : "تم الإصدار"}
                        </button>
                      ))}
                    </div>

                    <div className="text-muted small">
                      إجمالي المعروض: <strong>{filteredRequests.length}</strong> طلب
                    </div>
                  </div>

                  {filteredRequests.length === 0 ? (
                    <div className="card border-0 shadow-sm p-5 text-center rounded-4">
                      <i className="fa-solid fa-inbox text-muted fs-1 mb-2"></i>
                      <h5 className="fw-bold text-muted">لا توجد طلبات تطابق معايير التصفية</h5>
                    </div>
                  ) : (
                    <div className="card border-0 shadow-sm rounded-4 overflow-hidden" style={{ border: "1px solid var(--border-color)" }}>
                      <div className="table-responsive">
                        <table className="table table-hover align-middle mb-0 text-start">
                          <thead style={{ backgroundColor: "var(--bg-alt)" }}>
                            <tr className="small text-muted">
                              <th className="py-3 px-4">المتدرب</th>
                              <th className="py-3 px-3">الكورس والدفعة</th>
                              <th className="py-3 px-3">مصدر الاستحقاق</th>
                              <th className="py-3 px-3">الاسم بالإنجليزية</th>
                              <th className="py-3 px-3">الحالة</th>
                              <th className="py-3 px-4 text-end">الإجراءات</th>
                            </tr>
                          </thead>
                          <tbody>
                            {filteredRequests.map((req) => {
                              const isProcessing = actionProcessingUuid === req.uuid;

                              return (
                                <tr key={req.uuid} className="small">
                                  <td className="py-3 px-4">
                                    <div className="fw-bold text-dark">{req.student.name}</div>
                                    <div className="text-muted small" dir="ltr">
                                      {req.student.email}
                                    </div>
                                  </td>
                                  <td className="py-3 px-3">
                                    <div className="fw-bold" style={{ color: "var(--brand-primary)" }}>
                                      {req.round.course.title}
                                    </div>
                                    <div className="text-muted small">
                                      {req.round.title} (الدفعة #{req.round.round_number})
                                    </div>
                                  </td>
                                  <td className="py-3 px-3">
                                    {req.eligibility_source === "graduation_project" && (
                                      <span className="badge bg-success-subtle text-success border border-success-subtle px-2.5 py-1 rounded-pill">
                                        مشروع تخرج معتمد
                                      </span>
                                    )}
                                    {req.eligibility_source === "manual_admin" && (
                                      <span className="badge bg-info-subtle text-info border border-info-subtle px-2.5 py-1 rounded-pill">
                                        استحقاق يدوي
                                      </span>
                                    )}
                                    {req.is_exception && (
                                      <span className="badge bg-warning-subtle text-warning-emphasis border border-warning-subtle px-2.5 py-1 rounded-pill ms-1">
                                        استثناء إداري
                                      </span>
                                    )}
                                  </td>
                                  <td className="py-3 px-3" dir="ltr">
                                    {req.student.official_english_name ? (
                                      <span className="fw-bold text-dark">{req.student.official_english_name}</span>
                                    ) : (
                                      <span className="text-danger small fst-italic">لم يتم التأكيد بعد</span>
                                    )}
                                  </td>
                                  <td className="py-3 px-3">
                                    {req.status === "awaiting_english_name" && (
                                      <span className="badge bg-danger-subtle text-danger border border-danger-subtle px-2.5 py-1 rounded-pill">
                                        بانتظار تأكيد الاسم
                                      </span>
                                    )}
                                    {req.status === "approved" && (
                                      <span className="badge bg-primary-subtle text-primary border border-primary-subtle px-2.5 py-1 rounded-pill">
                                        جاهز للإصدار
                                      </span>
                                    )}
                                    {req.status === "issued" && (
                                      <span className="badge bg-success text-white px-2.5 py-1 rounded-pill">
                                        تم الإصدار
                                      </span>
                                    )}
                                  </td>
                                  <td className="py-3 px-4 text-end">
                                    {req.status === "approved" ? (
                                      <button
                                        onClick={() => handleIssueCertificate(req.uuid)}
                                        disabled={isProcessing}
                                        className="btn btn-sm btn-success rounded-pill px-3 fw-bold"
                                      >
                                        {isProcessing ? (
                                          <span className="spinner-border spinner-border-sm" role="status"></span>
                                        ) : (
                                          <>
                                            <i className="fa-solid fa-award me-1"></i> إصدار الشهادة
                                          </>
                                        )}
                                      </button>
                                    ) : req.status === "awaiting_english_name" && user?.is_supervisor ? (
                                      <button
                                        onClick={() => {
                                          setCorrectNameStudent({
                                            uuid: req.student.uuid,
                                            name: req.student.name,
                                            current_english_name: req.student.official_english_name || "",
                                          });
                                          setNewEnglishName(req.student.official_english_name || "");
                                        }}
                                        className="btn btn-sm btn-outline-warning rounded-pill px-3 fw-bold text-dark"
                                      >
                                        <i className="fa-solid fa-user-pen me-1"></i> تعيين الاسم
                                      </button>
                                    ) : (
                                      <span className="text-muted small">-</span>
                                    )}
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* TAB 2: ISSUED CERTIFICATES & DOWNLOAD ENTITLEMENTS */}
              {activeTab === "issued" && (
                <div>
                  {/* Search Bar */}
                  <div className="d-flex justify-content-between align-items-center mb-3 flex-wrap gap-2">
                    <div style={{ maxWidth: "380px" }} className="w-100">
                      <div className="input-group">
                        <span className="input-group-text bg-white border-end-0">
                          <i className="fa-solid fa-magnifying-glass text-muted"></i>
                        </span>
                        <input
                          type="text"
                          className="form-control border-start-0 small"
                          placeholder="ابحث برقم الشهادة أو اسم المتدرب..."
                          value={issuedSearchQuery}
                          onChange={(e) => setIssuedSearchQuery(e.target.value)}
                        />
                      </div>
                    </div>

                    <div className="text-muted small">
                      إجمالي الشهادات الصادرة: <strong>{filteredIssuedCerts.length}</strong>
                    </div>
                  </div>

                  {filteredIssuedCerts.length === 0 ? (
                    <div className="card border-0 shadow-sm p-5 text-center rounded-4">
                      <i className="fa-solid fa-certificate text-muted fs-1 mb-2"></i>
                      <h5 className="fw-bold text-muted">لا توجد شهادات مصدرة مطابقة</h5>
                    </div>
                  ) : (
                    <div className="card border-0 shadow-sm rounded-4 overflow-hidden" style={{ border: "1px solid var(--border-color)" }}>
                      <div className="table-responsive">
                        <table className="table table-hover align-middle mb-0 text-start">
                          <thead style={{ backgroundColor: "var(--bg-alt)" }}>
                            <tr className="small text-muted">
                              <th className="py-3 px-4">رقم الشهادة</th>
                              <th className="py-3 px-3">المتدرب</th>
                              <th className="py-3 px-3">الكورس والدفعة</th>
                              <th className="py-3 px-3">تاريخ الإصدار</th>
                              <th className="py-3 px-3">صلاحية التحميل</th>
                              <th className="py-3 px-4 text-end">الإجراءات الإدارية</th>
                            </tr>
                          </thead>
                          <tbody>
                            {filteredIssuedCerts.map((cert) => {
                              const isActionRunning = actionProcessingUuid === cert.uuid;
                              const grant = cert.download_grant;
                              const isDownloadAvailable = grant && !grant.is_used;

                              return (
                                <tr key={cert.uuid} className="small">
                                  <td className="py-3 px-4">
                                    <div className="fw-bold" style={{ color: "var(--brand-primary)" }}>
                                      {cert.certificate_number}
                                    </div>
                                    <div className="text-muted small">
                                      {cert.is_historical ? (
                                        <span className="badge bg-warning-subtle text-warning-emphasis">تاريخية</span>
                                      ) : (
                                        <span>v{cert.template_version}</span>
                                      )}
                                    </div>
                                  </td>
                                  <td className="py-3 px-3">
                                    <div className="fw-bold text-dark">{cert.student?.name || cert.student_name_arabic || cert.student_name_english}</div>
                                    <div className="text-muted small" dir="ltr">
                                      {cert.student_name_english}
                                    </div>
                                  </td>
                                  <td className="py-3 px-3">
                                    <div className="fw-bold">{cert.course.title}</div>
                                    <div className="text-muted small">
                                      {cert.round ? `${cert.round.title}` : "اعتماد عام"}
                                    </div>
                                  </td>
                                  <td className="py-3 px-3">
                                    <div>{cert.issue_date || cert.issuance_year}</div>
                                  </td>
                                  <td className="py-3 px-3">
                                    {grant?.is_used ? (
                                      <span className="badge bg-secondary-subtle text-secondary border border-secondary-subtle px-2.5 py-1 rounded-pill">
                                        مستهلكة (تم التحميل)
                                      </span>
                                    ) : grant?.is_perpetual ? (
                                      <span className="badge bg-success-subtle text-success border border-success-subtle px-2.5 py-1 rounded-pill">
                                        متاحة (تحميل أولي)
                                      </span>
                                    ) : grant?.expires_at ? (
                                      <span className="badge bg-info-subtle text-info border border-info-subtle px-2.5 py-1 rounded-pill">
                                        مفتوحة مؤقتاً
                                      </span>
                                    ) : (
                                      <span className="badge bg-light text-muted border px-2.5 py-1 rounded-pill">
                                        غير مفعلة
                                      </span>
                                    )}
                                  </td>
                                  <td className="py-3 px-4 text-end">
                                    <div className="d-flex justify-content-end gap-1.5 flex-wrap">
                                      {/* Reopen Download Button */}
                                      <button
                                        onClick={() => setReopenModalCert(cert)}
                                        className="btn btn-sm btn-outline-primary rounded-pill px-2.5 py-1"
                                        title="إعادة فتح صلاحية التحميل للمتدرب"
                                      >
                                        <i className="fa-solid fa-lock-open me-1"></i> فتح التحميل
                                      </button>

                                      {/* Regenerate PDF Button */}
                                      <button
                                        onClick={() => handleRegeneratePdf(cert.uuid, cert.certificate_number)}
                                        disabled={isActionRunning}
                                        className="btn btn-sm btn-outline-secondary rounded-pill px-2.5 py-1"
                                        title="إعادة توليد ملف PDF للشهادة مع الحفاظ على الرقم المسلسل"
                                      >
                                        <i className="fa-solid fa-rotate me-1"></i> إعادة التوليد
                                      </button>

                                      {/* Supervisor Only: Correct English Name */}
                                      {user?.is_supervisor && cert.student && (
                                        <button
                                          onClick={() => {
                                            setCorrectNameStudent({
                                              uuid: cert.student!.uuid,
                                              name: cert.student!.name,
                                              current_english_name: cert.student!.official_english_name || cert.student_name_english,
                                            });
                                            setNewEnglishName(cert.student!.official_english_name || cert.student_name_english);
                                          }}
                                          className="btn btn-sm btn-outline-warning text-dark rounded-pill px-2.5 py-1"
                                          title="تصحيح الاسم الإنجليزي (صلاحية المشرف العام فقط)"
                                        >
                                          <i className="fa-solid fa-user-pen"></i>
                                        </button>
                                      )}

                                      {/* Public Verification Link */}
                                      <Link
                                        href={`/certificates/verify/${cert.uuid}`}
                                        target="_blank"
                                        className="btn btn-sm btn-outline-success rounded-pill px-2.5 py-1"
                                        title="التحقق العام الفوري للشهادة"
                                      >
                                        <i className="fa-solid fa-qrcode"></i>
                                      </Link>
                                    </div>
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* TAB 3: HISTORICAL CLAIMS & IMPORT */}
              {activeTab === "claims" && (
                <div>
                  <div className="d-flex justify-content-between align-items-center mb-3">
                    <h5 className="fw-bold mb-0" style={{ color: "var(--brand-primary)" }}>
                      طلبات إثبات ملكية الشهادات التاريخية السابقة
                    </h5>
                    <button
                      onClick={() => setImportModalOpen(true)}
                      className="btn btn-sm btn-warning rounded-pill px-3 py-1.5 fw-bold text-dark d-flex align-items-center gap-1.5"
                    >
                      <i className="fa-solid fa-file-import"></i> استيراد شهادة تاريخية جديدة
                    </button>
                  </div>

                  {claims.length === 0 ? (
                    <div className="card border-0 shadow-sm p-5 text-center rounded-4">
                      <i className="fa-solid fa-clipboard-check text-muted fs-1 mb-2"></i>
                      <h5 className="fw-bold text-muted">لا توجد طلبات إثبات ملكية سابقة معلقة حالياً</h5>
                    </div>
                  ) : (
                    <div className="card border-0 shadow-sm rounded-4 overflow-hidden" style={{ border: "1px solid var(--border-color)" }}>
                      <div className="table-responsive">
                        <table className="table table-hover align-middle mb-0 text-start">
                          <thead style={{ backgroundColor: "var(--bg-alt)" }}>
                            <tr className="small text-muted">
                              <th className="py-3 px-4">رقم الشهادة</th>
                              <th className="py-3 px-3">المتدرب المطالب</th>
                              <th className="py-3 px-3">بيانات الاستدلال والملاحظات</th>
                              <th className="py-3 px-3">تاريخ الطلب</th>
                              <th className="py-3 px-3">الحالة</th>
                              <th className="py-3 px-4 text-end">الإجراء الإداري</th>
                            </tr>
                          </thead>
                          <tbody>
                            {claims.map((claim) => (
                              <tr key={claim.uuid} className="small">
                                <td className="py-3 px-4">
                                  <div className="fw-bold" style={{ color: "var(--brand-primary)" }}>
                                    {claim.certificate_number}
                                  </div>
                                  <div className="text-muted small" dir="ltr">
                                    {claim.student_name_english}
                                  </div>
                                </td>
                                <td className="py-3 px-3">
                                  <div className="fw-bold text-dark">{claim.student?.name || "متدرب"}</div>
                                  <div className="text-muted small" dir="ltr">
                                    {claim.student?.email}
                                  </div>
                                </td>
                                <td className="py-3 px-3">
                                  <div className="text-muted" style={{ maxWidth: "280px" }}>
                                    {claim.claim_notes || "لا توجد ملاحظات استدلال مرفقة"}
                                  </div>
                                </td>
                                <td className="py-3 px-3">
                                  <div>{claim.claim_requested_at?.slice(0, 10) || "-"}</div>
                                </td>
                                <td className="py-3 px-3">
                                  {claim.claim_status === "pending_approval" && (
                                    <span className="badge bg-warning-subtle text-warning-emphasis border border-warning-subtle px-2.5 py-1 rounded-pill">
                                      قيد المراجعة
                                    </span>
                                  )}
                                  {claim.claim_status === "approved" && (
                                    <span className="badge bg-success-subtle text-success border border-success-subtle px-2.5 py-1 rounded-pill">
                                      تمت الموافقة
                                    </span>
                                  )}
                                  {claim.claim_status === "rejected" && (
                                    <span className="badge bg-danger-subtle text-danger border border-danger-subtle px-2.5 py-1 rounded-pill">
                                      مرفوض
                                    </span>
                                  )}
                                </td>
                                <td className="py-3 px-4 text-end">
                                  {claim.claim_status === "pending_approval" ? (
                                    <button
                                      onClick={() => setReviewClaimCert(claim)}
                                      className="btn btn-sm btn-primary rounded-pill px-3 fw-bold"
                                    >
                                      <i className="fa-solid fa-gavel me-1"></i> مراجعة القرار
                                    </button>
                                  ) : (
                                    <span className="text-muted small">-</span>
                                  )}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </>
          )}
        </div>
      </section>

      {/* Reopen Download Entitlement Modal */}
      {reopenModalCert && (
        <div className="modal show d-block" style={{ backgroundColor: "rgba(0, 0, 0, 0.6)", zIndex: 1050 }} tabIndex={-1}>
          <div className="modal-dialog modal-dialog-centered">
            <div className="modal-content border-0 rounded-4 shadow-lg overflow-hidden" dir="rtl">
              <div className="modal-header p-4" style={{ backgroundColor: "var(--brand-primary)", color: "#ffffff" }}>
                <div className="d-flex align-items-center gap-2">
                  <i className="fa-solid fa-lock-open text-warning fs-5"></i>
                  <h5 className="modal-title fw-bold mb-0">إعادة فتح صلاحية تحميل الشهادة</h5>
                </div>
                <button
                  type="button"
                  className="btn-close btn-close-white"
                  onClick={() => setReopenModalCert(null)}
                  disabled={reopenSubmitting}
                ></button>
              </div>

              <form onSubmit={handleReopenDownloadSubmit}>
                <div className="modal-body p-4">
                  <div className="alert alert-info border-0 rounded-3 p-3 mb-3 small">
                    شهادة رقم: <strong>{reopenModalCert.certificate_number}</strong> للمتدرب:{" "}
                    <strong>{reopenModalCert.student_name_english}</strong>.
                    <br />
                    سيتم منح إذن تحميل جديد محدد المدة ومسجل بسجل التدقيق الإداري.
                  </div>

                  <div className="mb-3">
                    <label className="form-label small fw-bold">مدة فتح الصلاحية المحددة *</label>
                    <select
                      className="form-select rounded-3 p-2.5 small"
                      value={reopenDurationHours}
                      onChange={(e) => setReopenDurationHours(Number(e.target.value))}
                      disabled={reopenSubmitting}
                    >
                      <option value={1}>ساعة واحدة (1h) - للحالات العاجلة</option>
                      <option value={3}>3 ساعات (3h) - موصى به</option>
                      <option value={24}>24 ساعة (24h) - يوم كامل</option>
                      <option value={72}>72 ساعة (3 أيام)</option>
                    </select>
                  </div>

                  <div className="mb-3">
                    <label className="form-label small fw-bold">سبب إعادة فتح الصلاحية الإدارية *</label>
                    <textarea
                      className="form-control rounded-3 p-2.5 small"
                      rows={3}
                      placeholder="e.g. بناءً على طلب المتدرب لتلف النسخة المحملة سابقاً..."
                      value={reopenReason}
                      onChange={(e) => setReopenReason(e.target.value)}
                      required
                      disabled={reopenSubmitting}
                    />
                  </div>
                </div>

                <div className="modal-footer p-3 bg-light d-flex justify-content-between">
                  <button
                    type="button"
                    className="btn btn-outline-secondary rounded-pill px-4 small"
                    onClick={() => setReopenModalCert(null)}
                    disabled={reopenSubmitting}
                  >
                    إلغاء
                  </button>

                  <button
                    type="submit"
                    disabled={reopenSubmitting}
                    className="btn btn-primary rounded-pill px-4 py-2 small fw-bold d-flex align-items-center gap-2"
                  >
                    {reopenSubmitting ? (
                      <>
                        <span className="spinner-border spinner-border-sm" role="status"></span>
                        جاري الفتح...
                      </>
                    ) : (
                      <>
                        <i className="fa-solid fa-lock-open"></i>
                        تأكيد فتح الصلاحية
                      </>
                    )}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* Supervisor Only: Correct English Name Modal */}
      {correctNameStudent && (
        <div className="modal show d-block" style={{ backgroundColor: "rgba(0, 0, 0, 0.6)", zIndex: 1050 }} tabIndex={-1}>
          <div className="modal-dialog modal-dialog-centered">
            <div className="modal-content border-0 rounded-4 shadow-lg overflow-hidden" dir="rtl">
              <div className="modal-header p-4 bg-warning text-dark">
                <div className="d-flex align-items-center gap-2">
                  <i className="fa-solid fa-user-pen fs-5"></i>
                  <h5 className="modal-title fw-bold mb-0">تصحيح الاسم الإنجليزي الرسمي (صلاحية المشرف العام)</h5>
                </div>
                <button
                  type="button"
                  className="btn-close"
                  onClick={() => setCorrectNameStudent(null)}
                  disabled={correctNameSubmitting}
                ></button>
              </div>

              <form onSubmit={handleCorrectEnglishNameSubmit}>
                <div className="modal-body p-4">
                  <div className="alert alert-warning border-0 rounded-3 p-3 mb-3 small">
                    المتدرب: <strong>{correctNameStudent.name}</strong>
                    <br />
                    هذه العملية مقتصرة حصرياً على المشرف العام وتخضع لتدقيق أمني صارم وتنعكس على الشهادات وتحديث قيودها.
                  </div>

                  {correctNameError && (
                    <div className="alert alert-danger rounded-3 p-3 mb-3 small d-flex align-items-center gap-2">
                      <i className="fa-solid fa-triangle-exclamation flex-shrink-0"></i>
                      <div>{correctNameError}</div>
                    </div>
                  )}

                  <div className="mb-3">
                    <label className="form-label small fw-bold">الاسم الرسمي الجديد باللغة الإنجليزية *</label>
                    <input
                      type="text"
                      className="form-control rounded-3 p-2.5 small"
                      placeholder="e.g. Youssef Mohamed Ibrahim"
                      dir="ltr"
                      value={newEnglishName}
                      onChange={(e) => setNewEnglishName(e.target.value)}
                      required
                      disabled={correctNameSubmitting}
                    />
                  </div>

                  <div className="mb-3">
                    <label className="form-label small fw-bold">سبب التصحيح الإداري الموثق *</label>
                    <textarea
                      className="form-control rounded-3 p-2.5 small"
                      rows={3}
                      placeholder="e.g. تصحيح خطأ إملائي بناء على جواز السفر الرسمي المقدم من المتدرب..."
                      value={correctNameReason}
                      onChange={(e) => setCorrectNameReason(e.target.value)}
                      required
                      disabled={correctNameSubmitting}
                    />
                  </div>
                </div>

                <div className="modal-footer p-3 bg-light d-flex justify-content-between">
                  <button
                    type="button"
                    className="btn btn-outline-secondary rounded-pill px-4 small"
                    onClick={() => setCorrectNameStudent(null)}
                    disabled={correctNameSubmitting}
                  >
                    إلغاء
                  </button>

                  <button
                    type="submit"
                    disabled={correctNameSubmitting || !newEnglishName.trim() || !correctNameReason.trim()}
                    className="btn btn-warning rounded-pill px-4 py-2 small fw-bold text-dark d-flex align-items-center gap-2"
                  >
                    {correctNameSubmitting ? (
                      <>
                        <span className="spinner-border spinner-border-sm" role="status"></span>
                        جاري التحديث...
                      </>
                    ) : (
                      <>
                        <i className="fa-solid fa-check"></i>
                        تأكيد التصحيح الإداري
                      </>
                    )}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* Review Claim Modal */}
      {reviewClaimCert && (
        <div className="modal show d-block" style={{ backgroundColor: "rgba(0, 0, 0, 0.6)", zIndex: 1050 }} tabIndex={-1}>
          <div className="modal-dialog modal-dialog-centered">
            <div className="modal-content border-0 rounded-4 shadow-lg overflow-hidden" dir="rtl">
              <div className="modal-header p-4" style={{ backgroundColor: "var(--brand-primary)", color: "#ffffff" }}>
                <div className="d-flex align-items-center gap-2">
                  <i className="fa-solid fa-gavel text-warning fs-5"></i>
                  <h5 className="modal-title fw-bold mb-0">مراجعة طلب إثبات ملكية الشهادة</h5>
                </div>
                <button
                  type="button"
                  className="btn-close btn-close-white"
                  onClick={() => setReviewClaimCert(null)}
                  disabled={claimReviewSubmitting}
                ></button>
              </div>

              <form onSubmit={handleReviewClaimSubmit}>
                <div className="modal-body p-4">
                  <div className="alert alert-info border-0 rounded-3 p-3 mb-3 small">
                    شهادة رقم: <strong>{reviewClaimCert.certificate_number}</strong>
                    <br />
                    المطالب: <strong>{reviewClaimCert.student?.name}</strong> ({reviewClaimCert.student?.email})
                    <br />
                    الملاحظات المقدمة: <em>{reviewClaimCert.claim_notes || "لا توجد"}</em>
                  </div>

                  <div className="mb-3">
                    <label className="form-label small fw-bold">قرار المراجعة *</label>
                    <div className="d-flex gap-3">
                      <label className="d-flex align-items-center gap-2 p-2.5 rounded-3 border bg-white small flex-grow-1 cursor-pointer">
                        <input
                          type="radio"
                          name="claim_decision"
                          value="approve"
                          checked={claimDecision === "approve"}
                          onChange={() => setClaimDecision("approve")}
                        />
                        <span className="text-success fw-bold">
                          <i className="fa-solid fa-circle-check me-1"></i> اعتماد الملكية وربط الشهادة
                        </span>
                      </label>

                      <label className="d-flex align-items-center gap-2 p-2.5 rounded-3 border bg-white small flex-grow-1 cursor-pointer">
                        <input
                          type="radio"
                          name="claim_decision"
                          value="reject"
                          checked={claimDecision === "reject"}
                          onChange={() => setClaimDecision("reject")}
                        />
                        <span className="text-danger fw-bold">
                          <i className="fa-solid fa-circle-xmark me-1"></i> رفض الطلب
                        </span>
                      </label>
                    </div>
                  </div>

                  {claimDecision === "reject" && (
                    <div className="mb-3">
                      <label className="form-label small fw-bold text-danger">سبب الرفض *</label>
                      <input
                        type="text"
                        className="form-control rounded-3 p-2.5 small"
                        placeholder="e.g. عدم تطابق بيانات الاستدلال مع سجلات الدورة..."
                        value={claimRejectionReason}
                        onChange={(e) => setClaimRejectionReason(e.target.value)}
                        required
                        disabled={claimReviewSubmitting}
                      />
                    </div>
                  )}

                  <div className="mb-3">
                    <label className="form-label small fw-bold">ملاحظات إدارية داخلية (لسجل التدقيق)</label>
                    <textarea
                      className="form-control rounded-3 p-2.5 small"
                      rows={3}
                      placeholder="ملاحظات المراجعة والتدقيق الإداري..."
                      value={claimAdminNotes}
                      onChange={(e) => setClaimAdminNotes(e.target.value)}
                      disabled={claimReviewSubmitting}
                    />
                  </div>
                </div>

                <div className="modal-footer p-3 bg-light d-flex justify-content-between">
                  <button
                    type="button"
                    className="btn btn-outline-secondary rounded-pill px-4 small"
                    onClick={() => setReviewClaimCert(null)}
                    disabled={claimReviewSubmitting}
                  >
                    إلغاء
                  </button>

                  <button
                    type="submit"
                    disabled={claimReviewSubmitting}
                    className={`btn rounded-pill px-4 py-2 small fw-bold d-flex align-items-center gap-2 ${
                      claimDecision === "approve" ? "btn-success" : "btn-danger"
                    }`}
                  >
                    {claimReviewSubmitting ? (
                      <>
                        <span className="spinner-border spinner-border-sm" role="status"></span>
                        جاري الحفظ...
                      </>
                    ) : (
                      <>
                        <i className="fa-solid fa-check"></i>
                        تأكيد قرار المراجعة
                      </>
                    )}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* Import Historical Certificate Modal */}
      {importModalOpen && (
        <div className="modal show d-block" style={{ backgroundColor: "rgba(0, 0, 0, 0.6)", zIndex: 1050 }} tabIndex={-1}>
          <div className="modal-dialog modal-dialog-centered modal-lg">
            <div className="modal-content border-0 rounded-4 shadow-lg overflow-hidden" dir="rtl">
              <div className="modal-header p-4 bg-warning text-dark">
                <div className="d-flex align-items-center gap-2">
                  <i className="fa-solid fa-file-import fs-5"></i>
                  <h5 className="modal-title fw-bold mb-0">استيراد شهادة تاريخية سابقة وتفعيل رمز QR</h5>
                </div>
                <button
                  type="button"
                  className="btn-close"
                  onClick={() => setImportModalOpen(false)}
                  disabled={importSubmitting}
                ></button>
              </div>

              <form onSubmit={handleImportSubmit}>
                <div className="modal-body p-4" style={{ maxHeight: "70vh", overflowY: "auto" }}>
                  <p className="text-muted small mb-3">
                    يتيح هذا النموذج أرشفة شهادات الدورات السابقة وإدخالها في السجل الرقمي الموحد للأكاديمية مع تخصيص صفحة تحقق عامة ورمز QR.
                  </p>

                  {importError && (
                    <div className="alert alert-danger rounded-3 p-3 mb-3 small d-flex align-items-center gap-2">
                      <i className="fa-solid fa-triangle-exclamation flex-shrink-0"></i>
                      <div>{importError}</div>
                    </div>
                  )}

                  <div className="row g-3">
                    <div className="col-md-6">
                      <label className="form-label small fw-bold">الكورس التدريبي *</label>
                      <select
                        className="form-select rounded-3 p-2.5 small"
                        value={importCourseUuid}
                        onChange={(e) => setImportCourseUuid(e.target.value)}
                        required
                        disabled={importSubmitting}
                      >
                        {courses.map((c) => (
                          <option key={c.uuid} value={c.uuid}>
                            {c.title}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="col-md-6">
                      <label className="form-label small fw-bold">رقم الشهادة الأصلي *</label>
                      <input
                        type="text"
                        className="form-control rounded-3 p-2.5 small"
                        placeholder="e.g. HIST-2024-0042"
                        dir="ltr"
                        value={importCertNumber}
                        onChange={(e) => setImportCertNumber(e.target.value)}
                        required
                        disabled={importSubmitting}
                      />
                    </div>

                    <div className="col-md-6">
                      <label className="form-label small fw-bold">اسم المتدرب باللغة الإنجليزية *</label>
                      <input
                        type="text"
                        className="form-control rounded-3 p-2.5 small"
                        placeholder="e.g. Ahmed Mahmoud Ali"
                        dir="ltr"
                        value={importStudentNameEn}
                        onChange={(e) => setImportStudentNameEn(e.target.value)}
                        required
                        disabled={importSubmitting}
                      />
                    </div>

                    <div className="col-md-6">
                      <label className="form-label small fw-bold">اسم المتدرب باللغة العربية (اختياري)</label>
                      <input
                        type="text"
                        className="form-control rounded-3 p-2.5 small"
                        placeholder="e.g. أحمد محمود علي"
                        value={importStudentNameAr}
                        onChange={(e) => setImportStudentNameAr(e.target.value)}
                        disabled={importSubmitting}
                      />
                    </div>

                    <div className="col-md-6">
                      <label className="form-label small fw-bold">سنة الإصدار الأصلية *</label>
                      <input
                        type="number"
                        min={2015}
                        max={2030}
                        className="form-control rounded-3 p-2.5 small"
                        value={importIssueYear}
                        onChange={(e) => setImportIssueYear(Number(e.target.value))}
                        required
                        disabled={importSubmitting}
                      />
                    </div>

                    <div className="col-md-6">
                      <label className="form-label small fw-bold">ملف PDF الأصلي للشهادة *</label>
                      <input
                        type="file"
                        accept="application/pdf"
                        className="form-control rounded-3 p-2.5 small"
                        onChange={(e) => setImportPdfFile(e.target.files?.[0] || null)}
                        required
                        disabled={importSubmitting}
                      />
                    </div>

                    <div className="col-12">
                      <label className="form-label small fw-bold">ملاحظات الأرشفة والتدقيق</label>
                      <textarea
                        className="form-control rounded-3 p-2.5 small"
                        rows={2}
                        placeholder="ملاحظات إضافية حول الشهادة..."
                        value={importNotes}
                        onChange={(e) => setImportNotes(e.target.value)}
                        disabled={importSubmitting}
                      />
                    </div>
                  </div>
                </div>

                <div className="modal-footer p-3 bg-light d-flex justify-content-between">
                  <button
                    type="button"
                    className="btn btn-outline-secondary rounded-pill px-4 small"
                    onClick={() => setImportModalOpen(false)}
                    disabled={importSubmitting}
                  >
                    إلغاء
                  </button>

                  <button
                    type="submit"
                    disabled={importSubmitting || !importPdfFile}
                    className="btn btn-warning rounded-pill px-4 py-2 small fw-bold text-dark d-flex align-items-center gap-2"
                  >
                    {importSubmitting ? (
                      <>
                        <span className="spinner-border spinner-border-sm" role="status"></span>
                        جاري الاستيراد...
                      </>
                    ) : (
                      <>
                        <i className="fa-solid fa-file-import"></i>
                        تأكيد استيراد الشهادة
                      </>
                    )}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      <Footer />
    </main>
  );
}
