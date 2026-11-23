"use client";

import { useEffect, useState } from "react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { apiRequest } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";

interface CertificateItem {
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
    official_english_name?: string;
  };
  template_version: string;
  is_active: boolean;
  is_historical: boolean;
  claim_status?: "unclaimed" | "pending_approval" | "approved" | "rejected" | null;
  has_pdf: boolean;
  pdf_generated_at?: string;
  evaluation_completed: boolean;
  public_verification_url: string;
  created_at?: string;
}

interface QuestionnaireQuestion {
  uuid: string;
  version: string;
  question_text: string;
  question_type: "star_rating" | "single_choice" | "text";
  options?: string[] | null;
  is_required: boolean;
  sort_order: number;
}

export default function StudentCertificatesPage() {
  const router = useRouter();
  const { user, refreshUser, loading: authLoading } = useAuth();
  const [loading, setLoading] = useState(true);
  const [certificates, setCertificates] = useState<CertificateItem[]>([]);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // English Name Lock Form State
  const [englishNameInput, setEnglishNameInput] = useState("");
  const [englishNameSubmitting, setEnglishNameSubmitting] = useState(false);
  const [englishNameError, setEnglishNameError] = useState<string | null>(null);

  // Dynamic Questionnaire Evaluation Modal State
  const [evalModalCert, setEvalModalCert] = useState<CertificateItem | null>(null);
  const [questions, setQuestions] = useState<QuestionnaireQuestion[]>([]);
  const [questionsLoading, setQuestionsLoading] = useState(false);
  const [answers, setAnswers] = useState<Record<string, { rating_value?: number; selected_option?: string; text_answer?: string }>>({});
  const [evalSubmitting, setEvalSubmitting] = useState(false);
  const [evalError, setEvalError] = useState<string | null>(null);

  // Download Action State
  const [downloadingCertUuid, setDownloadingCertUuid] = useState<string | null>(null);
  const [downloadError, setDownloadError] = useState<{ certUuid: string; message: string } | null>(null);

  // Historical Certificate Claim Modal State
  const [claimModalOpen, setClaimModalOpen] = useState(false);
  const [claimCertId, setClaimCertId] = useState("");
  const [claimNotes, setClaimNotes] = useState("");
  const [claimSubmitting, setClaimSubmitting] = useState(false);
  const [claimError, setClaimError] = useState<string | null>(null);

  // Certificate Preview Modal State
  const [previewCert, setPreviewCert] = useState<CertificateItem | null>(null);

  const loadCertificates = async () => {
    setLoading(true);
    setErrorMsg(null);
    const res = await apiRequest<{ data: CertificateItem[] }>("/v1/student/certificates");
    if (res.ok && res.data) {
      const list = Array.isArray(res.data) ? res.data : (res.data.data || []);
      setCertificates(list);
    } else {
      if (res.status === 401) {
        router.push("/signin?redirect=/user/certificates");
        return;
      }
      setErrorMsg(res.message || "تعذر تحميل الشهادات.");
    }
    setLoading(false);
  };

  useEffect(() => {
    if (!authLoading) {
      if (!user) {
        router.push("/signin?redirect=/user/certificates");
      } else {
        loadCertificates();
      }
    }
  }, [user, authLoading]);

  // Handle Official English Name Submission
  const handleEnglishNameSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!englishNameInput.trim()) {
      setEnglishNameError("يرجى إدخال الاسم الرسمي باللغة الإنجليزية كما هو في جواز السفر.");
      return;
    }

    setEnglishNameSubmitting(true);
    setEnglishNameError(null);

    const res = await apiRequest("/v1/student/certificates/english-name", {
      method: "POST",
      body: JSON.stringify({ official_english_name: englishNameInput.trim() }),
    });

    if (res.ok) {
      setSuccessMsg("تم تسجيل وتثبيت اسمك الرسمي باللغة الإنجليزية بنجاح، وجاري إصدار شهاداتك المؤهلة.");
      setEnglishNameInput("");
      await refreshUser();
      await loadCertificates();
    } else {
      setEnglishNameError(res.message || "فشل تسجيل الاسم باللغة الإنجليزية.");
    }
    setEnglishNameSubmitting(false);
  };

  // Open Evaluation Modal
  const openEvaluationModal = async (cert: CertificateItem) => {
    setEvalModalCert(cert);
    setEvalError(null);
    setQuestionsLoading(true);
    setAnswers({});

    const res = await apiRequest<{ data: QuestionnaireQuestion[] }>(
      `/v1/student/certificates/${cert.uuid}/questionnaire`
    );

    if (res.ok && res.data) {
      const qList = Array.isArray(res.data) ? res.data : (res.data.data || []);
      setQuestions(qList);
      // Initialize default answers
      const initAnswers: Record<string, any> = {};
      qList.forEach((q) => {
        if (q.question_type === "star_rating") {
          initAnswers[q.uuid] = { rating_value: 5 };
        } else if (q.question_type === "single_choice" && q.options && q.options.length > 0) {
          initAnswers[q.uuid] = { selected_option: q.options[0] };
        } else {
          initAnswers[q.uuid] = { text_answer: "" };
        }
      });
      setAnswers(initAnswers);
    } else {
      setEvalError(res.message || "تعذر تحميل أسئلة تقييم الدورة.");
    }
    setQuestionsLoading(false);
  };

  // Submit Course Evaluation
  const handleEvaluationSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!evalModalCert) return;

    setEvalSubmitting(true);
    setEvalError(null);

    const payloadAnswers = Object.entries(answers).map(([qUuid, ans]) => ({
      question_uuid: qUuid,
      rating_value: ans.rating_value,
      selected_option: ans.selected_option,
      text_answer: ans.text_answer,
    }));

    const res = await apiRequest(`/v1/student/certificates/${evalModalCert.uuid}/questionnaire`, {
      method: "POST",
      body: JSON.stringify({ answers: payloadAnswers }),
    });

    if (res.ok) {
      setSuccessMsg("شكراً لك! تم استلام تقييمك للدورة التدريبية بنجاح وتم فتح صلاحية تحميل الشهادة.");
      const currentCert = evalModalCert;
      setEvalModalCert(null);
      await loadCertificates();
      // Automatically proceed to download
      handleDownloadCertificate(currentCert);
    } else {
      setEvalError(res.message || "حدث خطأ أثناء إرسال التقييم.");
    }
    setEvalSubmitting(false);
  };

  // Handle Certificate PDF Download
  const handleDownloadCertificate = async (cert: CertificateItem) => {
    setDownloadError(null);
    setDownloadingCertUuid(cert.uuid);

    // If questionnaire is not completed yet, open evaluation modal directly
    if (!cert.is_historical && !cert.evaluation_completed) {
      setDownloadingCertUuid(null);
      openEvaluationModal(cert);
      return;
    }

    const res = await apiRequest<{ data: { download_url: string; grant_uuid: string; expires_at?: string } }>(
      `/v1/student/certificates/${cert.uuid}/request-download`,
      { method: "POST" }
    );

    if (res.ok && res.data) {
      const downloadData = (res.data as any).data || res.data;
      if (downloadData.download_url) {
        // Trigger download
        const downloadUrl = downloadData.download_url;
        window.open(downloadUrl, "_blank");
        setSuccessMsg("جاري تحميل ملف الشهادة المعتمد بصيغة PDF...");
        // Refresh certificates to update download entitlement state
        await loadCertificates();
      } else {
        setDownloadError({
          certUuid: cert.uuid,
          message: "لم يتم استلام رابط تحميل صالح من الخادم.",
        });
      }
    } else {
      if (res.message && res.message.toLowerCase().includes("questionnaire")) {
        // Evaluation requirement trigger
        openEvaluationModal(cert);
      } else {
        setDownloadError({
          certUuid: cert.uuid,
          message:
            res.message ||
            "تم استهلاك إذن التحميل المخصص لهذه الشهادة (تحميل أحادي الاستخدام). لإعادة فتح صلاحية التحميل، يرجى التواصل مع إدارة الأكاديمية.",
        });
      }
    }

    setDownloadingCertUuid(null);
  };

  // Submit Historical Ownership Claim
  const handleClaimSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!claimCertId.trim()) {
      setClaimError("يرجى إدخال المعرف أو الرقم التعريفي للشهادة السابقة.");
      return;
    }

    setClaimSubmitting(true);
    setClaimError(null);

    const res = await apiRequest(`/v1/student/certificates/${claimCertId.trim()}/claim`, {
      method: "POST",
      body: JSON.stringify({ claim_notes: claimNotes.trim() }),
    });

    if (res.ok) {
      setSuccessMsg("تم تقديم طلب إثبات ملكية الشهادة السابقة بنجاح، وسيتم مراجعته وتدقيقه من قبل الإدارة.");
      setClaimModalOpen(false);
      setClaimCertId("");
      setClaimNotes("");
      await loadCertificates();
    } else {
      setClaimError(res.message || "تعذر تقديم طلب إثبات الملكية للشهادة.");
    }
    setClaimSubmitting(false);
  };

  return (
    <main className="main-wrapper" dir="rtl">
      <Header />

      <section className="section_padding" style={{ backgroundColor: "var(--bg-page)", minHeight: "85vh" }}>
        <div className="container">
          {/* Breadcrumb & Navigation */}
          <div className="d-flex align-items-center justify-content-between mb-4 flex-wrap gap-2">
            <div className="d-flex align-items-center gap-2">
              <Link href="/user/dashboard" className="text-muted text-decoration-none small">
                <i className="fa-solid fa-arrow-right me-1"></i> لوحة المتابعة
              </Link>
              <span className="text-muted small">/</span>
              <span className="fw-bold small" style={{ color: "var(--brand-primary)" }}>
                الشهادات الأكاديمية والاعتمادات
              </span>
            </div>

            <div className="d-flex gap-2">
              <button
                onClick={() => setClaimModalOpen(true)}
                className="btn btn-outline-secondary rounded-pill px-3 py-1.5 small fw-bold d-flex align-items-center gap-2"
                style={{ borderColor: "var(--border-color)" }}
              >
                <i className="fa-solid fa-clock-rotate-left text-warning"></i>
                إثبات ملكية شهادة سابقة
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
                  <i className="fa-solid fa-award"></i>
                  شهادات التخرج والاعتماد المهني
                </span>

                <h1 className="fw-black mb-2" style={{ color: "var(--brand-primary)", fontSize: "2rem" }}>
                  سجل شهاداتي المعتمدة
                </h1>
                <p className="text-muted small mb-0">
                  شهادات معتمدة صادرة من أكاديمية المكتب الفني لأعمال اللاندسكيب، مزودة برمز استجابة سريعة (QR) وتحقق عام فوري وموثق.
                </p>
              </div>

              <div className="d-flex align-items-center gap-3">
                <div className="text-center p-3 rounded-4" style={{ backgroundColor: "var(--bg-alt)", minWidth: "140px" }}>
                  <div className="fs-3 fw-black" style={{ color: "var(--brand-primary)" }}>
                    {certificates.length}
                  </div>
                  <div className="text-muted small fw-bold">شهادات مكتسبة</div>
                </div>
              </div>
            </div>
          </div>

          {/* Alert Messages */}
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

          {/* Official English Name Confirmation Banner (If not yet locked) */}
          {user && !user.is_english_name_locked && (
            <div
              className="card border-0 shadow-sm p-4 rounded-4 mb-4"
              style={{
                backgroundColor: "#fffdf5",
                border: "2px dashed #f59e0b",
                borderRadius: "20px",
              }}
            >
              <div className="d-flex flex-column flex-lg-row align-items-lg-center justify-content-between gap-4">
                <div className="d-flex align-items-start gap-3">
                  <div
                    className="d-flex align-items-center justify-content-center rounded-circle flex-shrink-0"
                    style={{ width: "48px", height: "48px", backgroundColor: "#fef3c7", color: "#d97706" }}
                  >
                    <i className="fa-solid fa-user-pen fs-5"></i>
                  </div>
                  <div>
                    <h5 className="fw-bold mb-1" style={{ color: "#92400e" }}>
                      تأكيد الاسم الرسمي باللغة الإنجليزية للشهادات
                    </h5>
                    <p className="text-muted small mb-0" style={{ maxWidth: "680px" }}>
                      لتفادي أي أخطاء في طباعة شهاداتك، يرجى كتابة اسمك الثلاثي أو الرباعي باللغة الإنجليزية بدقة مطابقة لجواز السفر أو الهوية الرسمية.
                      <strong className="text-danger d-block mt-1">
                        تنبيه: بمجرد اعتماد الاسم وتثبيته، لا يمكن تعديله إلا من خلال المشرف العام للأكاديمية.
                      </strong>
                    </p>
                  </div>
                </div>

                <form onSubmit={handleEnglishNameSubmit} className="flex-grow-1" style={{ maxWidth: "420px" }}>
                  <div className="input-group">
                    <input
                      type="text"
                      className="form-control rounded-start-pill py-2.5 px-3 small"
                      placeholder="e.g. Youssef Mohamed Ibrahim"
                      dir="ltr"
                      value={englishNameInput}
                      onChange={(e) => setEnglishNameInput(e.target.value)}
                      disabled={englishNameSubmitting}
                      required
                    />
                    <button
                      type="submit"
                      disabled={englishNameSubmitting || !englishNameInput.trim()}
                      className="btn btn-warning rounded-end-pill px-4 fw-bold small text-dark d-flex align-items-center gap-2"
                    >
                      {englishNameSubmitting ? (
                        <>
                          <span className="spinner-border spinner-border-sm" role="status"></span>
                          جاري التثبيت...
                        </>
                      ) : (
                        <>
                          <i className="fa-solid fa-lock"></i>
                          تثبيت الاسم
                        </>
                      )}
                    </button>
                  </div>
                  {englishNameError && (
                    <div className="text-danger small mt-2 fw-bold">{englishNameError}</div>
                  )}
                </form>
              </div>
            </div>
          )}

          {/* Verified Official English Name Indicator */}
          {user && user.is_english_name_locked && (
            <div
              className="card border-0 shadow-sm p-3 rounded-4 mb-4 d-flex flex-row align-items-center justify-content-between"
              style={{ backgroundColor: "#f0fdf4", border: "1px solid #bbf7d0" }}
            >
              <div className="d-flex align-items-center gap-3">
                <i className="fa-solid fa-circle-check text-success fs-5"></i>
                <div>
                  <span className="text-muted small">الاسم الرسمي المعتمد في الشهادات: </span>
                  <strong className="text-dark" dir="ltr">
                    {user.official_english_name}
                  </strong>
                </div>
              </div>
              <span className="badge bg-success-subtle text-success border border-success-subtle px-3 py-1.5 rounded-pill small">
                <i className="fa-solid fa-lock me-1"></i> مثبت ومعتمد
              </span>
            </div>
          )}

          {/* Loading State */}
          {loading ? (
            <div className="card border-0 shadow-sm p-5 text-center rounded-4 mx-auto" style={{ maxWidth: "600px" }}>
              <div className="spinner-border text-success mx-auto mb-3" role="status"></div>
              <p className="text-muted small">جاري تحميل سجل الشهادات...</p>
            </div>
          ) : certificates.length === 0 ? (
            /* Empty State */
            <div
              className="card border-0 shadow-sm p-5 text-center rounded-4 mx-auto"
              style={{
                maxWidth: "680px",
                backgroundColor: "#ffffff",
                border: "1px solid var(--border-color)",
                borderRadius: "24px",
              }}
            >
              <div
                className="d-flex align-items-center justify-content-center rounded-circle mx-auto mb-3"
                style={{ width: "64px", height: "64px", backgroundColor: "var(--bg-alt)", color: "var(--brand-primary)" }}
              >
                <i className="fa-solid fa-certificate fs-2"></i>
              </div>
              <h4 className="fw-bold mb-2" style={{ color: "var(--brand-primary)" }}>
                لا توجد شهادات صادرة حالياً
              </h4>
              <p className="text-muted small mb-4" style={{ lineHeight: "1.7" }}>
                يتم إصدار الشهادات الأكاديمية تلقائياً فور استيفاء شروط التخرج واعتماد مشروع التخرج أو استيفاء الحضور للدورات التدريبية.
              </p>
              <div className="d-flex justify-content-center gap-3 flex-wrap">
                <Link href="/user/dashboard" className="btn btn-outline-secondary rounded-pill px-4 py-2 small fw-bold">
                  العودة للوحة المتابعة
                </Link>
                <button
                  onClick={() => setClaimModalOpen(true)}
                  className="btn_1 px-4 py-2 small fw-bold"
                  style={{ backgroundColor: "var(--brand-action)" }}
                >
                  <i className="fa-solid fa-clock-rotate-left me-1"></i> إثبات شهادة سابقة
                </button>
              </div>
            </div>
          ) : (
            /* Certificates Grid */
            <div className="row g-4">
              {certificates.map((cert) => {
                const isDownloading = downloadingCertUuid === cert.uuid;
                const errorItem = downloadError?.certUuid === cert.uuid ? downloadError.message : null;

                return (
                  <div className="col-lg-6" key={cert.uuid}>
                    <div
                      className="card border-0 shadow-sm p-4 rounded-4 h-100 d-flex flex-column justify-content-between"
                      style={{
                        backgroundColor: "#ffffff",
                        border: "1px solid var(--border-color)",
                        borderRadius: "24px",
                        position: "relative",
                        overflow: "hidden",
                      }}
                    >
                      {/* Gold Top Accent Line for Official Certificates */}
                      <div
                        style={{
                          position: "absolute",
                          top: 0,
                          left: 0,
                          right: 0,
                          height: "4px",
                          background: cert.is_historical
                            ? "linear-gradient(90deg, #d97706, #f59e0b)"
                            : "linear-gradient(90deg, #182b49, #d4af37)",
                        }}
                      />

                      <div>
                        {/* Certificate Header */}
                        <div className="d-flex justify-content-between align-items-start gap-2 mb-3">
                          <div>
                            <div className="d-flex align-items-center gap-2 mb-2 flex-wrap">
                              <span
                                className="badge px-3 py-1.5 rounded-pill fw-bold"
                                style={{
                                  backgroundColor: "var(--bg-alt)",
                                  color: "var(--brand-primary)",
                                  border: "1px solid var(--border-color)",
                                  fontSize: "12px",
                                }}
                              >
                                رقم الشهادة: {cert.certificate_number}
                              </span>

                              {cert.is_historical && (
                                <span className="badge bg-warning-subtle text-warning-emphasis border border-warning-subtle px-3 py-1.5 rounded-pill fw-bold">
                                  شهادة تاريخية سابقة
                                </span>
                              )}

                              {cert.claim_status === "pending_approval" && (
                                <span className="badge bg-info-subtle text-info border border-info-subtle px-3 py-1.5 rounded-pill fw-bold">
                                  قيد مراجعة الملكية
                                </span>
                              )}
                            </div>

                            <h4 className="fw-black mb-1" style={{ color: "var(--brand-primary)" }}>
                              {cert.course.title}
                            </h4>
                            {cert.round && (
                              <p className="text-muted small mb-0">
                                {cert.round.title} (الدفعة #{cert.round.round_number})
                              </p>
                            )}
                          </div>

                          <div className="text-end">
                            <span className="badge bg-success-subtle text-success border border-success-subtle px-3 py-1.5 rounded-pill fw-bold">
                              <i className="fa-solid fa-circle-check me-1"></i> معتمدة ورسمية
                            </span>
                          </div>
                        </div>

                        {/* Metadata Details */}
                        <div
                          className="p-3 rounded-3 mb-3"
                          style={{ backgroundColor: "var(--bg-alt)", border: "1px solid var(--border-color)" }}
                        >
                          <div className="row g-2 small">
                            <div className="col-sm-6">
                              <span className="text-muted">الاسم بالإنجليزية: </span>
                              <strong className="text-dark" dir="ltr">
                                {cert.student_name_english}
                              </strong>
                            </div>
                            <div className="col-sm-6">
                              <span className="text-muted">تاريخ الإصدار: </span>
                              <strong className="text-dark">{cert.issue_date || cert.issuance_year}</strong>
                            </div>
                            <div className="col-sm-6">
                              <span className="text-muted">إصدار القالب: </span>
                              <strong className="text-dark">{cert.template_version || "1.0"}</strong>
                            </div>
                            <div className="col-sm-6">
                              <span className="text-muted">تقييم الكورس: </span>
                              {cert.evaluation_completed ? (
                                <span className="text-success fw-bold">
                                  <i className="fa-solid fa-check me-1"></i> مكتمل
                                </span>
                              ) : (
                                <span className="text-warning-emphasis fw-bold">
                                  <i className="fa-solid fa-hourglass-start me-1"></i> مطلوب قبل التحميل
                                </span>
                              )}
                            </div>
                          </div>
                        </div>

                        {/* Error Message for this specific certificate */}
                        {errorItem && (
                          <div className="alert alert-danger p-2.5 rounded-3 mb-3 small d-flex align-items-center gap-2">
                            <i className="fa-solid fa-circle-exclamation flex-shrink-0"></i>
                            <div>{errorItem}</div>
                          </div>
                        )}
                      </div>

                      {/* Action Buttons */}
                      <div className="pt-2 d-flex flex-column gap-2">
                        <div className="d-flex gap-2 flex-wrap">
                          {/* Download Button */}
                          <button
                            onClick={() => handleDownloadCertificate(cert)}
                            disabled={isDownloading || !cert.has_pdf}
                            className="btn_1 flex-grow-1 text-center py-2.5 fw-bold d-flex align-items-center justify-content-center gap-2"
                            style={{
                              backgroundColor: cert.has_pdf ? "var(--brand-action)" : "#94a3b8",
                              cursor: cert.has_pdf ? "pointer" : "not-allowed",
                            }}
                          >
                            {isDownloading ? (
                              <>
                                <span className="spinner-border spinner-border-sm" role="status"></span>
                                جاري التحقق والتحميل...
                              </>
                            ) : cert.has_pdf ? (
                              <>
                                <i className="fa-solid fa-download"></i>
                                {!cert.is_historical && !cert.evaluation_completed
                                  ? "تقييم الدورة وتحميل الشهادة (PDF)"
                                  : "تحميل الشهادة الرسمية (PDF)"}
                              </>
                            ) : (
                              <>
                                <i className="fa-solid fa-spinner fa-spin"></i>
                                جاري إنشاء ملف PDF...
                              </>
                            )}
                          </button>

                          {/* Preview Details Button */}
                          <button
                            onClick={() => setPreviewCert(cert)}
                            className="btn btn-outline-secondary rounded-pill px-3 py-2 small fw-bold d-flex align-items-center gap-1"
                            title="معاينة تفاصيل الشهادة"
                          >
                            <i className="fa-solid fa-eye"></i>
                            معاينة
                          </button>

                          {/* Public Verification Link */}
                          <Link
                            href={`/certificates/verify/${cert.uuid}`}
                            target="_blank"
                            className="btn btn-outline-success rounded-pill px-3 py-2 small fw-bold d-flex align-items-center gap-1"
                            title="التحقق العام الفوري"
                          >
                            <i className="fa-solid fa-qrcode"></i>
                            التحقق
                          </Link>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* Dynamic Course Evaluation Questionnaire Modal */}
      {evalModalCert && (
        <div
          className="modal show d-block"
          style={{ backgroundColor: "rgba(0, 0, 0, 0.6)", zIndex: 1050 }}
          tabIndex={-1}
        >
          <div className="modal-dialog modal-dialog-centered modal-lg">
            <div className="modal-content border-0 rounded-4 shadow-lg overflow-hidden" dir="rtl">
              <div
                className="modal-header p-4"
                style={{ backgroundColor: "var(--brand-primary)", color: "#ffffff" }}
              >
                <div className="d-flex align-items-center gap-2">
                  <div
                    className="d-flex align-items-center justify-content-center rounded-circle"
                    style={{ width: "36px", height: "36px", backgroundColor: "rgba(255,255,255,0.15)" }}
                  >
                    <i className="fa-solid fa-star-half-stroke text-warning"></i>
                  </div>
                  <div>
                    <h5 className="modal-title fw-bold mb-0">تقييم الدورة التدريبية</h5>
                    <span className="small opacity-75">{evalModalCert.course.title}</span>
                  </div>
                </div>
                <button
                  type="button"
                  className="btn-close btn-close-white"
                  onClick={() => setEvalModalCert(null)}
                  disabled={evalSubmitting}
                ></button>
              </div>

              <form onSubmit={handleEvaluationSubmit}>
                <div className="modal-body p-4" style={{ maxHeight: "70vh", overflowY: "auto" }}>
                  <div className="alert alert-info border-0 rounded-3 p-3 mb-4 small d-flex align-items-center gap-2">
                    <i className="fa-solid fa-circle-info fs-5 flex-shrink-0 text-info"></i>
                    <div>
                      رأيك يهمنا لتطوير برامج الأكاديمية. يرجى إكمال هذا الاستبيان القصير لتفعيل صلاحية التحميل المباشر لشهادتك المعتمدة.
                    </div>
                  </div>

                  {evalError && (
                    <div className="alert alert-danger rounded-3 p-3 mb-3 small d-flex align-items-center gap-2">
                      <i className="fa-solid fa-triangle-exclamation flex-shrink-0"></i>
                      <div>{evalError}</div>
                    </div>
                  )}

                  {questionsLoading ? (
                    <div className="text-center py-5">
                      <div className="spinner-border text-success mb-2" role="status"></div>
                      <p className="text-muted small">جاري تحميل بنود التقييم...</p>
                    </div>
                  ) : questions.length === 0 ? (
                    <div className="text-center py-4 text-muted small">
                      لا توجد بنود تقييم إضافية مطلوبة لهذه الدورة. يمكنك المتابعة لتفعيل الشهادة مباشرة.
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {questions.map((q, idx) => {
                        const currentAns = answers[q.uuid] || {};

                        return (
                          <div
                            key={q.uuid}
                            className="p-3 rounded-4 mb-3"
                            style={{ backgroundColor: "var(--bg-alt)", border: "1px solid var(--border-color)" }}
                          >
                            <div className="fw-bold mb-2 d-flex align-items-center justify-content-between" style={{ color: "var(--brand-primary)" }}>
                              <span>
                                {idx + 1}. {q.question_text}
                              </span>
                              {q.is_required && (
                                <span className="badge bg-danger-subtle text-danger small">مطلوب</span>
                              )}
                            </div>

                            {/* Question Type: Star Rating (1 to 5) */}
                            {q.question_type === "star_rating" && (
                              <div className="d-flex align-items-center gap-3 pt-2">
                                <div className="d-flex gap-2">
                                  {[1, 2, 3, 4, 5].map((starVal) => {
                                    const isFilled = (currentAns.rating_value || 0) >= starVal;
                                    return (
                                      <button
                                        type="button"
                                        key={starVal}
                                        onClick={() =>
                                          setAnswers({
                                            ...answers,
                                            [q.uuid]: { ...currentAns, rating_value: starVal },
                                          })
                                        }
                                        className="btn btn-link p-1 text-decoration-none border-0"
                                        style={{ fontSize: "24px", color: isFilled ? "#f59e0b" : "#cbd5e1" }}
                                      >
                                        <i className="fa-solid fa-star"></i>
                                      </button>
                                    );
                                  })}
                                </div>
                                <span className="small fw-bold text-muted">
                                  {currentAns.rating_value ? `${currentAns.rating_value} من 5 نجوم` : "اختر التقييم"}
                                </span>
                              </div>
                            )}

                            {/* Question Type: Single Choice */}
                            {q.question_type === "single_choice" && q.options && (
                              <div className="d-flex flex-column gap-2 pt-2">
                                {q.options.map((opt, optIdx) => (
                                  <label
                                    key={optIdx}
                                    className="d-flex align-items-center gap-2 p-2.5 rounded-3 border bg-white small cursor-pointer"
                                    style={{
                                      borderColor: currentAns.selected_option === opt ? "var(--brand-action)" : "var(--border-color)",
                                    }}
                                  >
                                    <input
                                      type="radio"
                                      name={`question_${q.uuid}`}
                                      value={opt}
                                      checked={currentAns.selected_option === opt}
                                      onChange={() =>
                                        setAnswers({
                                          ...answers,
                                          [q.uuid]: { ...currentAns, selected_option: opt },
                                        })
                                      }
                                      required={q.is_required}
                                    />
                                    <span>{opt}</span>
                                  </label>
                                ))}
                              </div>
                            )}

                            {/* Question Type: Text */}
                            {q.question_type === "text" && (
                              <textarea
                                className="form-control rounded-3 p-2.5 small mt-2"
                                rows={3}
                                placeholder="اكتب ملاحظاتك واقتراحاتك هنا..."
                                value={currentAns.text_answer || ""}
                                onChange={(e) =>
                                  setAnswers({
                                    ...answers,
                                    [q.uuid]: { ...currentAns, text_answer: e.target.value },
                                  })
                                }
                                required={q.is_required}
                              />
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                <div className="modal-footer p-3 bg-light d-flex justify-content-between">
                  <button
                    type="button"
                    className="btn btn-outline-secondary rounded-pill px-4 small"
                    onClick={() => setEvalModalCert(null)}
                    disabled={evalSubmitting}
                  >
                    إلغاء
                  </button>

                  <button
                    type="submit"
                    disabled={evalSubmitting || questionsLoading}
                    className="btn_1 rounded-pill px-4 py-2 small fw-bold d-flex align-items-center gap-2"
                    style={{ backgroundColor: "var(--brand-action)" }}
                  >
                    {evalSubmitting ? (
                      <>
                        <span className="spinner-border spinner-border-sm" role="status"></span>
                        جاري إرسال التقييم...
                      </>
                    ) : (
                      <>
                        <i className="fa-solid fa-paper-plane"></i>
                        إرسال التقييم وتفعيل التحميل
                      </>
                    )}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* Historical Ownership Claim Modal */}
      {claimModalOpen && (
        <div
          className="modal show d-block"
          style={{ backgroundColor: "rgba(0, 0, 0, 0.6)", zIndex: 1050 }}
          tabIndex={-1}
        >
          <div className="modal-dialog modal-dialog-centered">
            <div className="modal-content border-0 rounded-4 shadow-lg overflow-hidden" dir="rtl">
              <div
                className="modal-header p-4"
                style={{ backgroundColor: "var(--brand-primary)", color: "#ffffff" }}
              >
                <div className="d-flex align-items-center gap-2">
                  <i className="fa-solid fa-clock-rotate-left text-warning fs-5"></i>
                  <h5 className="modal-title fw-bold mb-0">إثبات ملكية شهادة تاريخية سابقة</h5>
                </div>
                <button
                  type="button"
                  className="btn-close btn-close-white"
                  onClick={() => setClaimModalOpen(false)}
                  disabled={claimSubmitting}
                ></button>
              </div>

              <form onSubmit={handleClaimSubmit}>
                <div className="modal-body p-4">
                  <p className="text-muted small mb-3">
                    إذا كنت قد أتممت دورة تدريبية في سنوات سابقة وتم إصدار شهادة لك بنظام الأكاديمية القديم، يمكنك ربطها بحسابك الموحد من خلال إدخال الرقم التعريفي للشهادة أو معرفها وإرفاق بيانات الاستدلال.
                  </p>

                  {claimError && (
                    <div className="alert alert-danger rounded-3 p-3 mb-3 small d-flex align-items-center gap-2">
                      <i className="fa-solid fa-triangle-exclamation flex-shrink-0"></i>
                      <div>{claimError}</div>
                    </div>
                  )}

                  <div className="mb-3">
                    <label className="form-label small fw-bold">معرف أو رقم الشهادة السابقة (UUID أو الرقم المسلسل) *</label>
                    <input
                      type="text"
                      className="form-control rounded-3 p-2.5 small"
                      placeholder="e.g. 9b7f58d2-1c4e-4b67-8d9e-0123456789ab"
                      dir="ltr"
                      value={claimCertId}
                      onChange={(e) => setClaimCertId(e.target.value)}
                      required
                      disabled={claimSubmitting}
                    />
                  </div>

                  <div className="mb-3">
                    <label className="form-label small fw-bold">ملاحظات وبيانات الاستدلال (سنة الحضور، اسم المدرب، الهاتف) *</label>
                    <textarea
                      className="form-control rounded-3 p-2.5 small"
                      rows={3}
                      placeholder="e.g. أنهيت الدورة في صيف 2024 بإشراف م. إسلام الشاعر، رقم الهاتف المسجل وقتها..."
                      value={claimNotes}
                      onChange={(e) => setClaimNotes(e.target.value)}
                      required
                      disabled={claimSubmitting}
                    />
                  </div>
                </div>

                <div className="modal-footer p-3 bg-light d-flex justify-content-between">
                  <button
                    type="button"
                    className="btn btn-outline-secondary rounded-pill px-4 small"
                    onClick={() => setClaimModalOpen(false)}
                    disabled={claimSubmitting}
                  >
                    إلغاء
                  </button>

                  <button
                    type="submit"
                    disabled={claimSubmitting || !claimCertId.trim()}
                    className="btn btn-warning rounded-pill px-4 py-2 small fw-bold text-dark d-flex align-items-center gap-2"
                  >
                    {claimSubmitting ? (
                      <>
                        <span className="spinner-border spinner-border-sm" role="status"></span>
                        جاري الإرسال...
                      </>
                    ) : (
                      <>
                        <i className="fa-solid fa-check"></i>
                        تقديم طلب إثبات الملكية
                      </>
                    )}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* Certificate Details & Preview Modal */}
      {previewCert && (
        <div
          className="modal show d-block"
          style={{ backgroundColor: "rgba(0, 0, 0, 0.6)", zIndex: 1050 }}
          tabIndex={-1}
        >
          <div className="modal-dialog modal-dialog-centered modal-lg">
            <div className="modal-content border-0 rounded-4 shadow-lg overflow-hidden" dir="rtl">
              <div
                className="modal-header p-4"
                style={{ backgroundColor: "var(--brand-primary)", color: "#ffffff" }}
              >
                <div className="d-flex align-items-center gap-2">
                  <i className="fa-solid fa-certificate text-warning fs-5"></i>
                  <h5 className="modal-title fw-bold mb-0">معاينة تفاصيل الشهادة المعتمدة</h5>
                </div>
                <button
                  type="button"
                  className="btn-close btn-close-white"
                  onClick={() => setPreviewCert(null)}
                ></button>
              </div>

              <div className="modal-body p-4">
                {/* Certificate Visual Banner Preview */}
                <div
                  className="p-4 rounded-4 mb-4 text-center"
                  style={{
                    backgroundColor: "#f8fafc",
                    border: "2px solid #d4af37",
                    borderRadius: "20px",
                  }}
                >
                  <div className="text-muted small mb-1">LANDSCAPE TECHNICAL OFFICE ACADEMY</div>
                  <h3 className="fw-black mb-1" style={{ color: "var(--brand-primary)" }}>
                    {previewCert.course.title}
                  </h3>
                  <div className="text-muted small mb-3">شهادة إتمام برنامج تدريبي مهني معتمد</div>

                  <div className="py-2 border-top border-bottom my-3">
                    <span className="text-muted small">تشهد الأكاديمية بأن المتدرب: </span>
                    <h4 className="fw-bold text-dark mt-1 mb-0" dir="ltr">
                      {previewCert.student_name_english}
                    </h4>
                    {previewCert.student_name_arabic && (
                      <div className="text-muted small mt-1">{previewCert.student_name_arabic}</div>
                    )}
                  </div>

                  <div className="d-flex justify-content-around flex-wrap gap-2 text-muted small mt-3">
                    <div>
                      <span>رقم الشهادة: </span>
                      <strong className="text-dark">{previewCert.certificate_number}</strong>
                    </div>
                    <div>
                      <span>تاريخ الإصدار: </span>
                      <strong className="text-dark">{previewCert.issue_date || previewCert.issuance_year}</strong>
                    </div>
                    <div>
                      <span>التحقق: </span>
                      <strong className="text-success">QR Code موثق</strong>
                    </div>
                  </div>
                </div>

                <div className="d-flex justify-content-center gap-3">
                  <button
                    onClick={() => {
                      const c = previewCert;
                      setPreviewCert(null);
                      handleDownloadCertificate(c);
                    }}
                    className="btn_1 px-4 py-2.5 small fw-bold d-flex align-items-center gap-2"
                    style={{ backgroundColor: "var(--brand-action)" }}
                  >
                    <i className="fa-solid fa-download"></i> تحميل الشهادة (PDF)
                  </button>

                  <Link
                    href={`/certificates/verify/${previewCert.uuid}`}
                    target="_blank"
                    className="btn btn-outline-success rounded-pill px-4 py-2.5 small fw-bold d-flex align-items-center gap-2"
                  >
                    <i className="fa-solid fa-qrcode"></i> صفحة التحقق العامة
                  </Link>
                </div>
              </div>

              <div className="modal-footer p-3 bg-light">
                <button
                  type="button"
                  className="btn btn-outline-secondary rounded-pill px-4 small"
                  onClick={() => setPreviewCert(null)}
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
