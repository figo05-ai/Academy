"use client";

import { useEffect, useState } from "react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { apiRequest } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import { PageHeader, PageShell } from "@/components/ui/PagePrimitives";
import styles from "./StudentCertificatesPage.module.css";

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

interface QuestionAnswer {
  rating_value?: number;
  selected_option?: string;
  text_answer?: string;
}

interface DownloadGrantPayload {
  download_url?: string;
  grant_uuid?: string;
  expires_at?: string;
  data?: DownloadGrantPayload;
}

type CertificatesFetchResult =
  | { ok: true; status: number; list: CertificateItem[] }
  | { ok: false; status: number; message?: string };

/** Fetches the student certificate registry through the BFF (shared by effect + refresh). */
async function fetchStudentCertificates(): Promise<CertificatesFetchResult> {
  const res = await apiRequest<{ data: CertificateItem[] }>("/v1/student/certificates");
  if (res.ok && res.data) {
    const list = Array.isArray(res.data) ? res.data : res.data.data || [];
    return { ok: true, status: res.status, list };
  }
  return { ok: false, status: res.status, message: res.message };
}

/**
 * Shared accessible modal shell used by the certificate screens.
 * Keeps the `.modal.show` contract used by the E2E suites while applying the
 * scoped certificates design (header/body/footer, scrollable body, RTL aware).
 */
function ModalShell({
  labelledBy,
  icon,
  title,
  subtitle,
  onClose,
  closeDisabled = false,
  size = "md",
  children,
}: {
  labelledBy: string;
  icon: string;
  title: string;
  subtitle?: string;
  onClose: () => void;
  closeDisabled?: boolean;
  size?: "md" | "lg";
  children: React.ReactNode;
}) {
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !closeDisabled) {
        onClose();
      }
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [onClose, closeDisabled]);

  return (
    <div
      className={`modal show d-block ${styles.overlay}`}
      role="dialog"
      aria-modal="true"
      aria-labelledby={labelledBy}
      tabIndex={-1}
      style={{ display: "flex", zIndex: 1050 }}
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !closeDisabled) {
          onClose();
        }
      }}
    >
      <div className={`${styles.dialog} ${size === "lg" ? styles.dialogLg : ""}`.trim()}>
        <div className={styles.modalCard} dir="rtl">
          <div className={styles.modalHeader}>
            <div className={styles.modalTitleGroup}>
              <span className={styles.modalIcon} aria-hidden="true">
                <i className={icon} />
              </span>
              <div>
                <h2 id={labelledBy} className={styles.modalTitle}>
                  {title}
                </h2>
                {subtitle && <span className={styles.modalSubtitle}>{subtitle}</span>}
              </div>
            </div>
            <button
              type="button"
              className="btn-close btn-close-white"
              onClick={onClose}
              disabled={closeDisabled}
              aria-label="إغلاق"
            />
          </div>
          {children}
        </div>
      </div>
    </div>
  );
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
  const [answers, setAnswers] = useState<Record<string, QuestionAnswer>>({});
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
    const result = await fetchStudentCertificates();
    if (result.ok) {
      setCertificates(result.list);
    } else if (result.status === 401) {
      router.push("/signin?redirect=/user/certificates");
      return;
    } else {
      setErrorMsg(result.message || "تعذر تحميل الشهادات.");
    }
    setLoading(false);
  };

  useEffect(() => {
    if (authLoading) return;

    if (!user) {
      router.push("/signin?redirect=/user/certificates");
      return;
    }

    let active = true;

    (async () => {
      const result = await fetchStudentCertificates();
      if (!active) return;

      if (result.ok) {
        setCertificates(result.list);
      } else if (result.status === 401) {
        router.push("/signin?redirect=/user/certificates");
        return;
      } else {
        setErrorMsg(result.message || "تعذر تحميل الشهادات.");
      }

      setLoading(false);
    })();

    return () => {
      active = false;
    };
  }, [user, authLoading, router]);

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
      const initAnswers: Record<string, QuestionAnswer> = {};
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

    const res = await apiRequest<DownloadGrantPayload>(
      `/v1/student/certificates/${cert.uuid}/request-download`,
      { method: "POST" }
    );

    if (res.ok && res.data) {
      const downloadData = res.data.data || res.data;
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

  const totalCertificates = certificates.length;
  const pendingEvaluations = certificates.filter(
    (cert) => !cert.is_historical && !cert.evaluation_completed
  ).length;
  const historicalCertificates = certificates.filter((cert) => cert.is_historical).length;

  const hasOpenModal = Boolean(evalModalCert) || claimModalOpen || Boolean(previewCert);

  useEffect(() => {
    if (!hasOpenModal) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [hasOpenModal]);

  return (
    <main className="main-wrapper" dir="rtl">
      <Header />

      <PageShell className={`student-certificates-page ${styles.page}`}>
        {/* Breadcrumb & quick context */}
        <div className={styles.topbar}>
          <nav aria-label="مسار التصفح">
            <ol className={styles.breadcrumb}>
              <li>
                <Link href="/user/dashboard">
                  <i className="fa-solid fa-arrow-right" aria-hidden="true" />
                  لوحة المتابعة
                </Link>
              </li>
              <li className={styles.breadcrumbSep} aria-hidden="true">
                <i className="fa-solid fa-angle-left" />
              </li>
              <li className={styles.breadcrumbCurrent} aria-current="page">
                الشهادات الأكاديمية والاعتمادات
              </li>
            </ol>
          </nav>
          <span className={styles.topbarHint}>
            <i className="fa-solid fa-shield-halved" aria-hidden="true" />
            تحقق عام موثق برمز QR
          </span>
        </div>

        <PageHeader
          eyebrow="شهادات التخرج والاعتماد المهني"
          eyebrowIcon="fa-solid fa-award"
          title="سجل شهاداتي المعتمدة"
          description="شهادات معتمدة صادرة من أكاديمية المكتب الفني لأعمال اللآندسكيب، مزودة برمز استجابة سريعة (QR) وتحقق عام موثق."
          meta={
            <>
              <span className={styles.metaPill}>
                <i className="fa-solid fa-award" aria-hidden="true" />
                الشهادات المكتسبة: {totalCertificates}
              </span>
              {pendingEvaluations > 0 && (
                <span className={`${styles.metaPill} ${styles.metaPillWarn}`}>
                  <i className="fa-solid fa-hourglass-half" aria-hidden="true" />
                  بانتظار التقييم: {pendingEvaluations}
                </span>
              )}
              {historicalCertificates > 0 && (
                <span className={`${styles.metaPill} ${styles.metaPillGold}`}>
                  <i className="fa-solid fa-clock-rotate-left" aria-hidden="true" />
                  شهادات تاريخية: {historicalCertificates}
                </span>
              )}
            </>
          }
          actions={
            <button
              type="button"
              onClick={() => setClaimModalOpen(true)}
              className="ui-btn ui-btn-primary"
            >
              <i className="fa-solid fa-clock-rotate-left" aria-hidden="true" />
              إثبات ملكية شهادة سابقة
            </button>
          }
        />

        <div className={styles.content}>
          {/* Alert Messages */}
          {successMsg && (
            <div className={`${styles.notice} ${styles.noticeSuccess}`} role="status">
              <div className={styles.noticeBody}>
                <i className="fa-solid fa-circle-check" aria-hidden="true" />
                <span>{successMsg}</span>
              </div>
              <button
                type="button"
                className={styles.noticeClose}
                onClick={() => setSuccessMsg(null)}
                aria-label="إغلاق التنبيه"
              >
                <i className="fa-solid fa-xmark" aria-hidden="true" />
              </button>
            </div>
          )}

          {errorMsg && (
            <div className={`${styles.notice} ${styles.noticeDanger}`} role="alert">
              <div className={styles.noticeBody}>
                <i className="fa-solid fa-triangle-exclamation" aria-hidden="true" />
                <span>{errorMsg}</span>
              </div>
              <button
                type="button"
                className={styles.noticeClose}
                onClick={() => setErrorMsg(null)}
                aria-label="إغلاق التنبيه"
              >
                <i className="fa-solid fa-xmark" aria-hidden="true" />
              </button>
            </div>
          )}


          {/* Official English Name Confirmation Banner (If not yet locked) */}
          {user && !user.is_english_name_locked && (
            <section className={styles.nameCard} aria-labelledby="official-name-title">
              <div className={styles.nameIntro}>
                <span className={styles.nameIcon} aria-hidden="true">
                  <i className="fa-solid fa-user-pen" />
                </span>
                <div>
                  <h2 id="official-name-title" className={styles.nameTitle}>
                    تأكيد الاسم الرسمي باللغة الإنجليزية للشهادات
                  </h2>
                  <p className={styles.nameDescription}>
                    لتفادي أي أخطاء في طباعة شهاداتك، يرجى كتابة اسمك الثلاثي أو الرباعي باللغة
                    الإنجليزية بدقة مطابقة لجواز السفر أو الهوية الرسمية.
                  </p>
                  <p className={styles.nameNote}>
                    <i className="fa-solid fa-triangle-exclamation" aria-hidden="true" />
                    <span>
                      تنبيه: بمجرد اعتماد الاسم وتثبيته، لا يمكن تعديله إلا من خلال المشرف العام
                      للأكاديمية.
                    </span>
                  </p>
                </div>
              </div>

              <form onSubmit={handleEnglishNameSubmit} className={styles.nameForm}>
                <label className={styles.nameFieldLabel} htmlFor="official-english-name">
                  الاسم كما هو مكتوب في جواز السفر
                </label>
                <div className={styles.nameFieldRow}>
                  <input
                    id="official-english-name"
                    type="text"
                    className={styles.nameInput}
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
                    className={styles.nameSubmit}
                  >
                    {englishNameSubmitting ? (
                      <>
                        <span className="spinner-border spinner-border-sm" role="status" aria-hidden="true" />
                        جاري التثبيت...
                      </>
                    ) : (
                      <>
                        <i className="fa-solid fa-lock" aria-hidden="true" />
                        تثبيت الاسم
                      </>
                    )}
                  </button>
                </div>
                {englishNameError && (
                  <p className={styles.fieldError} role="alert">
                    <i className="fa-solid fa-circle-exclamation" aria-hidden="true" />
                    <span>{englishNameError}</span>
                  </p>
                )}
              </form>
            </section>
          )}

          {/* Verified Official English Name Indicator */}
          {user && user.is_english_name_locked && (
            <section className={styles.nameLocked} aria-label="الاسم الرسمي المعتمد">
              <div className={styles.nameLockedInfo}>
                <span className={styles.nameLockedIcon} aria-hidden="true">
                  <i className="fa-solid fa-circle-check" />
                </span>
                <div>
                  <span className={styles.nameLockedLabel}>الاسم الرسمي المعتمد في الشهادات</span>
                  <strong className={styles.nameLockedValue} dir="ltr">
                    {user.official_english_name}
                  </strong>
                </div>
              </div>
              <span className={styles.nameLockedBadge}>
                <i className="fa-solid fa-lock" aria-hidden="true" />
                مثبت ومعتمد
              </span>
            </section>
          )}


          {/* Loading State */}
          {loading ? (
            <div className={styles.stateCard} role="status" aria-live="polite">
              <span className={styles.spinner} aria-hidden="true" />
              <p className={styles.stateText}>جارٍ تحميل سجل الشهادات...</p>
            </div>
          ) : certificates.length === 0 ? (
            /* Empty State */
            <div className={styles.stateCard}>
              <span className={styles.stateIcon} aria-hidden="true">
                <i className="fa-solid fa-certificate" />
              </span>
              <h2 className={styles.stateTitle}>لا توجد شهادات صادرة حالياً</h2>
              <p className={styles.stateText}>
                يتم إصدار الشهادات الأكاديمية تلقائياً فور استيفاء شروط التخرج واعتماد مشروع التخرج
                أو استيفاء الحضور للدورات التدريبية.
              </p>
              <div className={styles.stateActions}>
                <button
                  type="button"
                  onClick={() => setClaimModalOpen(true)}
                  className="ui-btn ui-btn-primary"
                >
                  <i className="fa-solid fa-clock-rotate-left" aria-hidden="true" />
                  إثبات شهادة سابقة
                </button>
                <Link href="/user/dashboard" className="ui-btn ui-btn-secondary">
                  العودة للوحة المتابعة
                </Link>
              </div>
            </div>
          ) : (
            /* Certificates Grid */
            <div className={styles.grid}>
              {certificates.map((cert) => {
                const isDownloading = downloadingCertUuid === cert.uuid;
                const errorItem = downloadError?.certUuid === cert.uuid ? downloadError.message : null;
                const titleId = `certificate-${cert.uuid}`;

                return (
                  <article key={cert.uuid} className={styles.card} aria-labelledby={titleId}>
                    <span
                      className={`${styles.cardAccent} ${
                        cert.is_historical ? styles.cardAccentHistoric : ""
                      }`.trim()}
                      aria-hidden="true"
                    />

                    <div className={styles.cardTop}>
                      <span className={styles.certNumber}>
                        <i className="fa-solid fa-hashtag" aria-hidden="true" />
                        رقم الشهادة: {cert.certificate_number}
                      </span>
                      <span className={styles.statusPill}>
                        <i className="fa-solid fa-circle-check" aria-hidden="true" />
                        معتمدة ورسمية
                      </span>
                    </div>

                    <div className={styles.cardHeading}>
                      <h2 id={titleId} className={styles.courseTitle}>
                        {cert.course.title}
                      </h2>
                      {cert.round && (
                        <p className={styles.roundLine}>
                          <span className={styles.roundNumber}>
                            <i className="fa-solid fa-layer-group" aria-hidden="true" />
                            الدفعة #{cert.round.round_number}
                          </span>
                          <span className={styles.roundTitle}>{cert.round.title}</span>
                        </p>
                      )}
                      {(cert.is_historical || cert.claim_status === "pending_approval") && (
                        <div className={styles.flagRow}>
                          {cert.is_historical && (
                            <span className={`${styles.flag} ${styles.flagHistoric}`}>
                              <i className="fa-solid fa-clock-rotate-left" aria-hidden="true" />
                              شهادة تاريخية سابقة
                            </span>
                          )}
                          {cert.claim_status === "pending_approval" && (
                            <span className={`${styles.flag} ${styles.flagPending}`}>
                              <i className="fa-solid fa-hourglass-half" aria-hidden="true" />
                              قيد مراجعة الملكية
                            </span>
                          )}
                        </div>
                      )}
                    </div>

                    {/* Metadata Details */}
                    <div className={styles.metaGrid}>
                      <div className={styles.metaItem}>
                        <span className={styles.metaLabel}>
                          <i className="fa-solid fa-signature" aria-hidden="true" />
                          الاسم بالإنجليزية
                        </span>
                        <span className={styles.metaValue} dir="ltr">
                          {cert.student_name_english}
                        </span>
                      </div>
                      <div className={styles.metaItem}>
                        <span className={styles.metaLabel}>
                          <i className="fa-regular fa-calendar-days" aria-hidden="true" />
                          تاريخ الإصدار
                        </span>
                        <span className={styles.metaValue}>
                          {cert.issue_date || cert.issuance_year}
                        </span>
                      </div>
                      <div className={styles.metaItem}>
                        <span className={styles.metaLabel}>
                          <i className="fa-solid fa-code-branch" aria-hidden="true" />
                          إصدار القالب
                        </span>
                        <span className={styles.metaValue}>{cert.template_version || "1.0"}</span>
                      </div>
                      <div className={styles.metaItem}>
                        <span className={styles.metaLabel}>
                          <i className="fa-solid fa-star-half-stroke" aria-hidden="true" />
                          تقييم الكورس
                        </span>
                        {cert.evaluation_completed ? (
                          <span className={`${styles.metaValue} ${styles.metaValueOk}`}>
                            <i className="fa-solid fa-check" aria-hidden="true" />
                            مكتمل
                          </span>
                        ) : (
                          <span className={`${styles.metaValue} ${styles.metaValueWarn}`}>
                            <i className="fa-solid fa-hourglass-start" aria-hidden="true" />
                            مطلوب قبل التحميل
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Error Message for this specific certificate */}
                    {errorItem && (
                      <div className={styles.cardError} role="alert">
                        <i className="fa-solid fa-circle-exclamation" aria-hidden="true" />
                        <span>{errorItem}</span>
                      </div>
                    )}

                    {/* Action Buttons */}
                    <div className={styles.cardActions}>
                      <button
                        type="button"
                        onClick={() => handleDownloadCertificate(cert)}
                        disabled={isDownloading || !cert.has_pdf}
                        className={styles.primaryBtn}
                        aria-busy={isDownloading}
                      >
                        {isDownloading ? (
                          <>
                            <span className="spinner-border spinner-border-sm" role="status" aria-hidden="true" />
                            جاري التحقق والتحميل...
                          </>
                        ) : cert.has_pdf ? (
                          <>
                            <i className="fa-solid fa-download" aria-hidden="true" />
                            {!cert.is_historical && !cert.evaluation_completed
                              ? "تقييم الدورة وتحميل الشهادة (PDF)"
                              : "تحميل الشهادة الرسمية (PDF)"}
                          </>
                        ) : (
                          <>
                            <i className="fa-solid fa-spinner fa-spin" aria-hidden="true" />
                            جاري إنشاء ملف PDF...
                          </>
                        )}
                      </button>

                      <div className={styles.secondaryRow}>
                        <button
                          type="button"
                          onClick={() => setPreviewCert(cert)}
                          className={styles.secondaryBtn}
                          title="معاينة تفاصيل الشهادة"
                        >
                          <i className="fa-solid fa-eye" aria-hidden="true" />
                          معاينة
                        </button>
                        <Link
                          href={`/certificates/verify/${cert.uuid}`}
                          target="_blank"
                          className={`${styles.secondaryBtn} ${styles.verifyBtn}`}
                          title="التحقق العام الفوري"
                        >
                          <i className="fa-solid fa-qrcode" aria-hidden="true" />
                          التحقق
                        </Link>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </PageShell>


      {/* Dynamic Course Evaluation Questionnaire Modal */}
      {evalModalCert && (
        <ModalShell
          labelledBy="evaluation-modal-title"
          icon="fa-solid fa-star-half-stroke"
          title="تقييم الدورة التدريبية"
          subtitle={evalModalCert.course.title}
          onClose={() => setEvalModalCert(null)}
          closeDisabled={evalSubmitting}
          size="lg"
        >
          <form onSubmit={handleEvaluationSubmit} className={styles.modalForm}>
            <div className={styles.modalBody}>
              <div className={styles.modalInfo}>
                <i className="fa-solid fa-circle-info" aria-hidden="true" />
                <div>
                  رأيك يهمنا لتطوير برامج الأكاديمية. يرجى إكمال هذا الاستبيان القصير لتفعيل صلاحية
                  التحميل المباشر لشهادتك المعتمدة.
                </div>
              </div>

              {evalError && (
                <div className={styles.modalError} role="alert">
                  <i className="fa-solid fa-triangle-exclamation" aria-hidden="true" />
                  <span>{evalError}</span>
                </div>
              )}

              {questionsLoading ? (
                <div className={styles.modalLoading} role="status">
                  <span className={styles.spinner} aria-hidden="true" />
                  <p>جارٍ تحميل بنود التقييم...</p>
                </div>
              ) : questions.length === 0 ? (
                <p className={styles.modalEmpty}>
                  لا توجد بنود تقييم إضافية مطلوبة لهذه الدورة. يمكنك المتابعة لتفعيل الشهادة
                  مباشرة.
                </p>
              ) : (
                <div className={styles.questionList}>
                  {questions.map((q, idx) => {
                    const currentAns = answers[q.uuid] || {};

                    return (
                      <div key={q.uuid} className={styles.questionCard}>
                        <div className={styles.questionHead}>
                          <span className={styles.questionText}>
                            <span className={styles.questionIndex}>{idx + 1}</span>
                            {q.question_text}
                          </span>
                          {q.is_required && (
                            <span className={styles.questionRequired}>مطلوب</span>
                          )}
                        </div>

                        {/* Question Type: Star Rating (1 to 5) */}
                        {q.question_type === "star_rating" && (
                          <div className={styles.starsRow}>
                            <div className={styles.stars} role="group" aria-label={q.question_text}>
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
                                    className={`btn-link ${styles.starBtn} ${
                                      isFilled ? styles.starBtnFilled : ""
                                    }`.trim()}
                                    aria-label={`${starVal} من 5 نجوم`}
                                    aria-pressed={isFilled}
                                  >
                                    <i className="fa-solid fa-star" aria-hidden="true" />
                                  </button>
                                );
                              })}
                            </div>
                            <span className={styles.starsValue}>
                              {currentAns.rating_value
                                ? `${currentAns.rating_value} من 5 نجوم`
                                : "اختر التقييم"}
                            </span>
                          </div>
                        )}


                        {/* Question Type: Single Choice */}
                        {q.question_type === "single_choice" && q.options && (
                          <div className={styles.choiceList}>
                            {q.options.map((opt, optIdx) => {
                              const isSelected = currentAns.selected_option === opt;
                              return (
                                <label
                                  key={optIdx}
                                  className={`${styles.choiceOption} ${
                                    isSelected ? styles.choiceOptionActive : ""
                                  }`.trim()}
                                >
                                  <input
                                    type="radio"
                                    name={`question_${q.uuid}`}
                                    value={opt}
                                    checked={isSelected}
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
                              );
                            })}
                          </div>
                        )}

                        {/* Question Type: Text */}
                        {q.question_type === "text" && (
                          <textarea
                            className={styles.textArea}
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

            <div className={styles.modalFooter}>
              <button
                type="button"
                className={`${styles.modalBtn} ${styles.modalBtnCancel}`}
                onClick={() => setEvalModalCert(null)}
                disabled={evalSubmitting}
              >
                إلغاء
              </button>

              <button
                type="submit"
                disabled={evalSubmitting || questionsLoading}
                className={`${styles.modalBtn} ${styles.modalBtnSubmit}`}
              >
                {evalSubmitting ? (
                  <>
                    <span className="spinner-border spinner-border-sm" role="status" aria-hidden="true" />
                    جاري إرسال التقييم...
                  </>
                ) : (
                  <>
                    <i className="fa-solid fa-paper-plane" aria-hidden="true" />
                    إرسال التقييم وتفعيل التحميل
                  </>
                )}
              </button>
            </div>
          </form>
        </ModalShell>
      )}


      {/* Historical Ownership Claim Modal */}
      {claimModalOpen && (
        <ModalShell
          labelledBy="claim-modal-title"
          icon="fa-solid fa-clock-rotate-left"
          title="إثبات ملكية شهادة تاريخية سابقة"
          onClose={() => setClaimModalOpen(false)}
          closeDisabled={claimSubmitting}
        >
          <form onSubmit={handleClaimSubmit} className={styles.modalForm}>
            <div className={styles.modalBody}>
              <p className={styles.modalIntro}>
                إذا كنت قد أتممت دورة تدريبية في سنوات سابقة وتم إصدار شهادة لك بنظام الأكاديمية
                القديم، يمكنك ربطها بحسابك الموحد من خلال إدخال الرقم التعريفي للشهادة أو معرفها
                وإرفاق بيانات الاستدلال.
              </p>

              {claimError && (
                <div className={styles.modalError} role="alert">
                  <i className="fa-solid fa-triangle-exclamation" aria-hidden="true" />
                  <span>{claimError}</span>
                </div>
              )}

              <div className={styles.fieldGroup}>
                <label className={styles.fieldLabel} htmlFor="historical-certificate-id">
                  معرف أو رقم الشهادة السابقة (UUID أو الرقم المسلسل){" "}
                  <span className={styles.fieldRequired}>*</span>
                </label>
                <input
                  id="historical-certificate-id"
                  type="text"
                  className={styles.fieldControl}
                  placeholder="e.g. 9b7f58d2-1c4e-4b67-8d9e-0123456789ab"
                  dir="ltr"
                  value={claimCertId}
                  onChange={(e) => setClaimCertId(e.target.value)}
                  required
                  disabled={claimSubmitting}
                />
                <p className={styles.fieldHint}>
                  يظهر رقم الشهادة ورقمها المسلسل على النسخة المطبوعة من شهادتك القديمة.
                </p>
              </div>

              <div className={styles.fieldGroup}>
                <label className={styles.fieldLabel} htmlFor="historical-claim-notes">
                  ملاحظات وبيانات الاستدلال (سنة الحضور، اسم المدرب، الهاتف){" "}
                  <span className={styles.fieldRequired}>*</span>
                </label>
                <textarea
                  id="historical-claim-notes"
                  className={styles.fieldControl}
                  rows={3}
                  placeholder="e.g. أنهيت الدورة في صيف 2024 بإشراف م. إسلام الشاعر، رقم الهاتف المسجل وقتها..."
                  value={claimNotes}
                  onChange={(e) => setClaimNotes(e.target.value)}
                  required
                  disabled={claimSubmitting}
                />
              </div>
            </div>

            <div className={styles.modalFooter}>
              <button
                type="button"
                className={`${styles.modalBtn} ${styles.modalBtnCancel}`}
                onClick={() => setClaimModalOpen(false)}
                disabled={claimSubmitting}
              >
                إلغاء
              </button>

              <button
                type="submit"
                disabled={claimSubmitting || !claimCertId.trim()}
                className={`${styles.modalBtn} ${styles.modalBtnAmber}`}
              >
                {claimSubmitting ? (
                  <>
                    <span className="spinner-border spinner-border-sm" role="status" aria-hidden="true" />
                    جاري الإرسال...
                  </>
                ) : (
                  <>
                    <i className="fa-solid fa-check" aria-hidden="true" />
                    تقديم طلب إثبات الملكية
                  </>
                )}
              </button>
            </div>
          </form>
        </ModalShell>
      )}


      {/* Certificate Details & Preview Modal */}
      {previewCert && (
        <ModalShell
          labelledBy="preview-modal-title"
          icon="fa-solid fa-certificate"
          title="معاينة تفاصيل الشهادة المعتمدة"
          subtitle={previewCert.certificate_number}
          onClose={() => setPreviewCert(null)}
          size="lg"
        >
          <div className={styles.modalBody}>
            {/* Certificate Visual Banner Preview */}
            <div className={styles.previewBanner}>
              <div className={styles.previewOrg}>LANDSCAPE TECHNICAL OFFICE ACADEMY</div>
              <h3 className={`fw-black ${styles.previewCourse}`}>{previewCert.course.title}</h3>
              <div className={styles.previewType}>شهادة إتمام برنامج تدريبي مهني معتمد</div>

              <div className={styles.previewNameBlock}>
                <span className={styles.previewNameLabel}>تشهد الأكاديمية بأن المتدرب:</span>
                <h4 className={styles.previewName} dir="ltr">
                  {previewCert.student_name_english}
                </h4>
                {previewCert.student_name_arabic && (
                  <div className={styles.previewNameAr}>{previewCert.student_name_arabic}</div>
                )}
              </div>

              <div className={styles.previewMeta}>
                <div className={styles.previewMetaItem}>
                  رقم الشهادة:
                  <strong>{previewCert.certificate_number}</strong>
                </div>
                <div className={styles.previewMetaItem}>
                  تاريخ الإصدار:
                  <strong>{previewCert.issue_date || previewCert.issuance_year}</strong>
                </div>
                <div className={styles.previewMetaItem}>
                  التحقق:
                  <span className={styles.previewMetaOk}>QR Code موثق</span>
                </div>
              </div>
            </div>

            <div className={styles.previewActions}>
              <button
                type="button"
                onClick={() => {
                  const certificate = previewCert;
                  setPreviewCert(null);
                  handleDownloadCertificate(certificate);
                }}
                className={`${styles.modalBtn} ${styles.modalBtnSubmit}`}
              >
                <i className="fa-solid fa-download" aria-hidden="true" />
                تحميل الشهادة (PDF)
              </button>

              <Link
                href={`/certificates/verify/${previewCert.uuid}`}
                target="_blank"
                className={`${styles.modalBtn} ${styles.modalBtnCancel}`}
              >
                <i className="fa-solid fa-qrcode" aria-hidden="true" />
                صفحة التحقق العامة
              </Link>
            </div>
          </div>

          <div className={styles.modalFooter}>
            <button
              type="button"
              className={`${styles.modalBtn} ${styles.modalBtnCancel}`}
              onClick={() => setPreviewCert(null)}
            >
              إغلاق
            </button>
          </div>
        </ModalShell>
      )}

      <Footer />
    </main>
  );
}

