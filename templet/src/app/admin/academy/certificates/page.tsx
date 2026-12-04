"use client";

import { useEffect, useRef, useState } from "react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { apiRequest } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import AdminNavigation from "@/components/admin/AdminNavigation";
import { useFeedback } from "@/components/ui/FeedbackProvider";
import { PageHeader, PageShell } from "@/components/ui/PagePrimitives";
import styles from "./AdminCertificatesPage.module.css";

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
  const feedback = useFeedback();
  const [activeTab, setActiveTab] = useState<"requests" | "issued" | "claims">("requests");

  const [loading, setLoading] = useState(true);
  const [requests, setRequests] = useState<CertificateRequestItem[]>([]);
  const [issuedCerts, setIssuedCerts] = useState<IssuedCertificateItem[]>([]);
  const [issuedMeta, setIssuedMeta] = useState({ current_page: 1, last_page: 1, total: 0, per_page: 10 });
  const issuedLoadedOnce = useRef(false);
  const [claims, setClaims] = useState<HistoricalClaimItem[]>([]);
  const [courses, setCourses] = useState<CourseItem[]>([]);

  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Filters
  const [requestStatusFilter, setRequestStatusFilter] = useState<string>("all");
  const [issuedSearchQuery, setIssuedSearchQuery] = useState("");

  // Pagination
  const ITEMS_PER_PAGE = 10;
  const [requestsPage, setRequestsPage] = useState(1);
  const [issuedPage, setIssuedPage] = useState(1);
  const [claimsPage, setClaimsPage] = useState(1);

  // Certificate status confirmation & audit reason
  const [statusModalCert, setStatusModalCert] = useState<IssuedCertificateItem | null>(null);
  const [statusReason, setStatusReason] = useState("");
  const [statusSubmitting, setStatusSubmitting] = useState(false);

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

  // Manual Eligibility & Exception Modal State
  const [eligibilityModalOpen, setEligibilityModalOpen] = useState(false);
  const [eligibilityCourseUuid, setEligibilityCourseUuid] = useState("");
  const [eligibilityRounds, setEligibilityRounds] = useState<Array<{ uuid: string; title: string; round_number: number }>>([]);
  const [eligibilityRoundUuid, setEligibilityRoundUuid] = useState("");
  const [eligibilityEnrollments, setEligibilityEnrollments] = useState<Array<{ uuid: string; user?: { name: string; email: string }; status: string }>>([]);
  const [eligibilityEnrollmentUuid, setEligibilityEnrollmentUuid] = useState("");
  const [eligibilityMode, setEligibilityMode] = useState<"manual" | "exception">("manual");
  const [eligibilityReason, setEligibilityReason] = useState("");
  const [eligibilityNotes, setEligibilityNotes] = useState("");
  const [eligibilitySubmitting, setEligibilitySubmitting] = useState(false);
  const [eligibilityLoadingRounds, setEligibilityLoadingRounds] = useState(false);
  const [eligibilityLoadingEnrollments, setEligibilityLoadingEnrollments] = useState(false);
  const [eligibilityError, setEligibilityError] = useState<string | null>(null);

  // Issuing / Regenerating State
  const [actionProcessingUuid, setActionProcessingUuid] = useState<string | null>(null);

  const loadIssuedCerts = async (pageNumber: number, search: string) => {
    const params = new URLSearchParams({
      per_page: "10",
      page: String(pageNumber),
    });
    if (search.trim()) params.set("search", search.trim());

    const res = await apiRequest<{ data: IssuedCertificateItem[]; meta?: typeof issuedMeta }>(
      `/v1/admin/certificates?${params.toString()}`
    );
    if (res.ok && res.data) {
      const raw: any = res.data;
      setIssuedCerts(Array.isArray(raw.data) ? raw.data : []);
      if (raw.meta) {
        setIssuedMeta(raw.meta);
        if (raw.meta.current_page !== pageNumber) setIssuedPage(raw.meta.current_page);
      }
    }
  };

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

      // 2. Load Issued Certificates (server-paginated)
      await loadIssuedCerts(issuedPage, issuedSearchQuery);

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

  // Search and page changes are served by the API; debounce typing.
  useEffect(() => {
    if (authLoading || !user || !user.is_admin) return;
    if (!issuedLoadedOnce.current) {
      issuedLoadedOnce.current = true;
      return;
    }
    const timer = setTimeout(() => {
      void loadIssuedCerts(issuedPage, issuedSearchQuery);
    }, 250);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [issuedPage, issuedSearchQuery]);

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

  // Toggle Certificate Status (Active / Deactive)
  const applyCertStatusChange = async () => {
    if (!statusModalCert) return;
    const certUuid = statusModalCert.uuid;
    const currentStatus = statusModalCert.is_active;
    const certNumber = statusModalCert.certificate_number;
    if (currentStatus && !statusReason.trim()) {
      feedback.warning("يرجى كتابة سبب تعطيل الشهادة لتوثيقه في سجل التدقيق.");
      return;
    }
    setStatusSubmitting(true);
    setActionProcessingUuid(certUuid);
    setErrorMsg(null);

    const res = await apiRequest(`/v1/admin/certificates/${certUuid}/toggle-status`, {
      method: "POST",
      body: JSON.stringify({
        is_active: !currentStatus,
        reason: statusReason.trim() || undefined,
      }),
    });

    if (res.ok) {
      setSuccessMsg(!currentStatus ? `تم تفعيل الشهادة (${certNumber}) بنجاح.` : `تم تعطيل الشهادة (${certNumber}) وإيقاف صلاحيات التحقق والتحميل.`);
      setStatusModalCert(null);
      setStatusReason("");
      await loadData();
    } else {
      setErrorMsg(res.message || `تعذر ${currentStatus ? "تعطيل" : "تفعيل"} الشهادة.`);
    }
    setActionProcessingUuid(null);
    setStatusSubmitting(false);
  };

  const loadRoundsForEligibility = async (courseUuid: string) => {
    setEligibilityLoadingRounds(true);
    setEligibilityRounds([]);
    setEligibilityRoundUuid("");
    setEligibilityEnrollments([]);
    setEligibilityEnrollmentUuid("");

    try {
      const res = await apiRequest<{ data: any[] }>(`/v1/admin/courses/${courseUuid}/rounds`);
      if (res.ok && res.data) {
        const roundsList = Array.isArray(res.data) ? res.data : ((res.data as any).data || []);
        setEligibilityRounds(roundsList);
        if (roundsList.length > 0) {
          setEligibilityRoundUuid(roundsList[0].uuid);
          await loadEnrollmentsForEligibility(roundsList[0].uuid);
        }
      }
    } catch {
      // ignore
    }
    setEligibilityLoadingRounds(false);
  };

  const loadEnrollmentsForEligibility = async (roundUuid: string) => {
    setEligibilityLoadingEnrollments(true);
    setEligibilityEnrollments([]);
    setEligibilityEnrollmentUuid("");

    try {
      const res = await apiRequest<{ data: any[] }>(`/v1/admin/rounds/${roundUuid}/enrollments`);
      if (res.ok && res.data) {
        const enrollList = Array.isArray(res.data) ? res.data : ((res.data as any).data || []);
        setEligibilityEnrollments(enrollList);
        if (enrollList.length > 0) {
          setEligibilityEnrollmentUuid(enrollList[0].uuid);
        }
      }
    } catch {
      // ignore
    }
    setEligibilityLoadingEnrollments(false);
  };

  const handleOpenEligibilityModal = async () => {
    setEligibilityModalOpen(true);
    setEligibilityError(null);
    setEligibilityReason("");
    setEligibilityNotes("");

    const initialCourseUuid = eligibilityCourseUuid || (courses.length > 0 ? courses[0].uuid : "");
    if (initialCourseUuid) {
      setEligibilityCourseUuid(initialCourseUuid);
      await loadRoundsForEligibility(initialCourseUuid);
    }
  };

  const handleEligibilitySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!eligibilityRoundUuid || !eligibilityEnrollmentUuid) {
      setEligibilityError("يرجى اختيار الدفعة والمتدرب.");
      return;
    }
    if (eligibilityMode === "exception" && !eligibilityReason.trim()) {
      setEligibilityError("يرجى كتابة سبب الاستثناء الإداري.");
      return;
    }

    setEligibilitySubmitting(true);
    setEligibilityError(null);

    const endpoint = eligibilityMode === "manual"
      ? `/v1/admin/rounds/${eligibilityRoundUuid}/certificates/manual-eligibility`
      : `/v1/admin/rounds/${eligibilityRoundUuid}/certificates/exceptions`;

    const body: any = {
      enrollment_uuid: eligibilityEnrollmentUuid,
      notes: eligibilityNotes.trim() || undefined,
    };
    if (eligibilityMode === "exception") {
      body.exception_reason = eligibilityReason.trim();
    }

    const res = await apiRequest(endpoint, {
      method: "POST",
      body: JSON.stringify(body),
    });

    if (res.ok) {
      setSuccessMsg(
        eligibilityMode === "manual"
          ? "تم منح الاستحقاق اليدوي للمتدرب بنجاح وإنشاء طلب الشهادة."
          : "تم منح الاستثناء الإداري الخاص للمتدرب بنجاح وتوثيق سبب الاستثناء في سجل التدقيق."
      );
      setEligibilityModalOpen(false);
      await loadData();
    } else {
      setEligibilityError(res.message || "تعذر منح الاستحقاق أو الاستثناء.");
    }
    setEligibilitySubmitting(false);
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
    const accepted = await feedback.confirm({
      title: "إعادة توليد ملف الشهادة",
      message: `سيتم إنشاء ملف PDF جديد للشهادة (${certNumber}) مع الحفاظ على الرقم المسلسل وتاريخ الإصدار. هل تريد المتابعة؟`,
      confirmLabel: "إعادة التوليد",
    });
    if (!accepted) return;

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

  // Paginated lists
  const paginatedRequests = filteredRequests.slice((requestsPage - 1) * ITEMS_PER_PAGE, requestsPage * ITEMS_PER_PAGE);
  const paginatedClaims = claims.slice((claimsPage - 1) * ITEMS_PER_PAGE, claimsPage * ITEMS_PER_PAGE);

  const requestsTotalPages = Math.max(1, Math.ceil(filteredRequests.length / ITEMS_PER_PAGE));
  const issuedTotalPages = Math.max(1, issuedMeta.last_page);
  const claimsTotalPages = Math.max(1, Math.ceil(claims.length / ITEMS_PER_PAGE));

  return (
    <main className="main-wrapper" dir="rtl">
      <Header />

      <PageShell className={styles.page}>
          {/* Admin Navigation */}
          <AdminNavigation
            currentSection="certificates"
            breadcrumbs={[{ label: "الشهادات والاعتمادات الرسمية" }]}
          />

          <PageHeader
            eyebrow="إدارة الاعتمادات الأكاديمية والشهادات"
            eyebrowIcon="fa-solid fa-shield-halved"
            title="الشهادات، الاستحقاقات وتراخيص التحميل"
            description="مراجعة استحقاقات الطلاب، إصدار الشهادات الرسمية، إدارة أذونات التحميل الأحادية، وإعادة التوليد بدقة الحفظ."
            meta={
              <div className="d-flex gap-2 flex-wrap">
                <span className={styles.metaBadge}>طلبات الاستحقاق: {requests.length}</span>
                <span className={`${styles.metaBadge} ${styles.metaBadgeSuccess}`}>شهادات مصدرة: {issuedMeta.total}</span>
                <span className={`${styles.metaBadge} ${styles.metaBadgeWarning}`}>مطالبات سابقة: {claims.length}</span>
              </div>
            }
            actions={
              <>
              <button onClick={handleOpenEligibilityModal} className="ui-btn ui-btn-secondary">
                <i className="fa-solid fa-award" aria-hidden="true"></i>
                منح استحقاق / استثناء إداري
              </button>
              <button onClick={() => setImportModalOpen(true)} className="ui-btn ui-btn-secondary">
                <i className="fa-solid fa-file-import" aria-hidden="true"></i>
                استيراد شهادة تاريخية
              </button>
              </>
            }
          />

          {/* Feedback Alerts */}
          {successMsg && (
            <div className={styles.alertSuccess}>
              <div className={styles.alertInner}>
                <i className="fa-solid fa-circle-check" />
                <span>{successMsg}</span>
              </div>
              <button className={styles.alertClose} onClick={() => setSuccessMsg(null)} aria-label="إغلاق">
                <i className="fa-solid fa-xmark" />
              </button>
            </div>
          )}

          {errorMsg && (
            <div className={styles.alertDanger}>
              <div className={styles.alertInner}>
                <i className="fa-solid fa-triangle-exclamation" />
                <span>{errorMsg}</span>
              </div>
              <button className={styles.alertClose} onClick={() => setErrorMsg(null)} aria-label="إغلاق">
                <i className="fa-solid fa-xmark" />
              </button>
            </div>
          )}

          {/* Navigation Tabs */}
          <div className={styles.tabBar}>
            <button
              onClick={() => setActiveTab("requests")}
              className={`${styles.tabBtn}${activeTab === "requests" ? " " + styles.active : ""}`}
            >
              <i className="fa-solid fa-list-check" />
              طلبات واستحقاقات الشهادات
              <span className={styles.tabBtnCount}>{requests.length}</span>
            </button>
            <button
              onClick={() => setActiveTab("issued")}
              className={`${styles.tabBtn}${activeTab === "issued" ? " " + styles.active : ""}`}
            >
              <i className="fa-solid fa-award" />
              الشهادات الصادرة وتراخيص التحميل
              <span className={styles.tabBtnCount}>{issuedMeta.total}</span>
            </button>
            <button
              onClick={() => setActiveTab("claims")}
              className={`${styles.tabBtn}${activeTab === "claims" ? " " + styles.active : ""}`}
            >
              <i className="fa-solid fa-clock-rotate-left" />
              مطالبات الشهادات التاريخية
              <span className={styles.tabBtnCount}>{claims.length}</span>
            </button>
          </div>

          {/* Loading Indicator */}
          {loading ? (
            <div className={styles.loading}>
              <div className={styles.spinner} />
              <p>جاري تحميل سجلات الشهادات...</p>
            </div>
          ) : (
            <>
              {/* TAB 1: CERTIFICATE REQUESTS & ELIGIBILITY */}
              {activeTab === "requests" && (
                <div>
                  {/* Filter Toolbar */}
                  <div className={styles.filterBar}>
                    <div className={styles.filterGroup}>
                      <span className={styles.filterLabel}>تصفية حسب الحالة:</span>
                      {["all", "awaiting_english_name", "approved", "issued"].map((st) => (
                        <button
                          key={st}
                          onClick={() => { setRequestStatusFilter(st); setRequestsPage(1); }}
                          className={`${styles.filterBtn}${requestStatusFilter === st ? " " + styles.active : ""}`}
                        >
                          {st === "all" ? "الكل"
                            : st === "awaiting_english_name" ? "بانتظار الاسم الإنجليزي"
                            : st === "approved" ? "معتمد للإصدار"
                            : "تم الإصدار"}
                        </button>
                      ))}
                    </div>
                    <div className={styles.filterGroup}>
                      <button onClick={handleOpenEligibilityModal} className={styles.actionBtn}>
                        <i className="fa-solid fa-plus" /> منح استحقاق / استثناء
                      </button>
                      <span className={styles.filterCount}>إجمالي المعروض: <strong>{filteredRequests.length}</strong> طلب</span>
                    </div>
                  </div>

                  {filteredRequests.length === 0 ? (
                    <div className={styles.empty}>
                      <i className="fa-solid fa-inbox" />
                      <h5>لا توجد طلبات تطابق معايير التصفية</h5>
                    </div>
                  ) : (
                    <div className={styles.tableCard}>
                      <div className={styles.tableWrap}>
                        <table className={styles.table}>
                          <thead>
                            <tr>
                              <th>المتدرب</th>
                              <th>الكورس والدفعة</th>
                              <th>مصدر الاستحقاق</th>
                              <th>الاسم بالإنجليزية</th>
                              <th>الحالة</th>
                              <th className={styles.colEnd}>الإجراءات</th>
                            </tr>
                          </thead>
                          <tbody>
                            {paginatedRequests.map((req) => {
                              const isProcessing = actionProcessingUuid === req.uuid;
                              return (
                                <tr key={req.uuid}>
                                  <td>
                                    <div className={styles.cellPrimary}>{req.student.name}</div>
                                    <div className={`${styles.cellSub} ${styles.cellDirLtr}`}>{req.student.email}</div>
                                  </td>
                                  <td>
                                    <div className={styles.cellCourse}>{req.round.course.title}</div>
                                    <div className={styles.cellSub}>{req.round.title} (الدفعة #{req.round.round_number})</div>
                                  </td>
                                  <td>
                                    {req.eligibility_source === "graduation_project" && (
                                      <span className={`${styles.badge} ${styles.badgeSuccess}`}>مشروع تخرج معتمد</span>
                                    )}
                                    {req.eligibility_source === "manual_admin" && (
                                      <span className={`${styles.badge} ${styles.badgeInfo}`}>استحقاق يدوي</span>
                                    )}
                                    {req.is_exception && (
                                      <span className={`${styles.badge} ${styles.badgeWarning}`} style={{ marginInlineStart: 4 }}>استثناء إداري</span>
                                    )}
                                  </td>
                                  <td className={styles.cellDirLtr}>
                                    {req.student.official_english_name
                                      ? <span className={styles.cellPrimary}>{req.student.official_english_name}</span>
                                      : <span style={{ color: "#9d2634", fontStyle: "italic", fontSize: 12 }}>لم يتم التأكيد بعد</span>
                                    }
                                  </td>
                                  <td>
                                    {req.status === "awaiting_english_name" && <span className={`${styles.badge} ${styles.badgeDanger}`}>بانتظار تأكيد الاسم</span>}
                                    {req.status === "approved" && <span className={`${styles.badge} ${styles.badgePrimary}`}>جاهز للإصدار</span>}
                                    {req.status === "issued" && <span className={`${styles.badge} ${styles.badgeSuccess}`}>تم الإصدار</span>}
                                  </td>
                                  <td>
                                    <div className={styles.rowActions}>
                                      {req.status === "approved" ? (
                                        <button
                                          onClick={() => handleIssueCertificate(req.uuid)}
                                          disabled={isProcessing}
                                          className={`${styles.rowBtn} ${styles.rowBtnSuccess}`}
                                        >
                                          {isProcessing
                                            ? <><i className="fa-solid fa-spinner fa-spin" /> جارٍ الإصدار…</>
                                            : <><i className="fa-solid fa-award" /> إصدار الشهادة</>
                                          }
                                        </button>
                                      ) : req.status === "awaiting_english_name" && user?.is_supervisor ? (
                                        <button
                                          onClick={() => {
                                            setCorrectNameStudent({ uuid: req.student.uuid, name: req.student.name, current_english_name: req.student.official_english_name || "" });
                                            setNewEnglishName(req.student.official_english_name || "");
                                          }}
                                          className={`${styles.rowBtn} ${styles.rowBtnWarning}`}
                                        >
                                          <i className="fa-solid fa-user-pen" /> تعيين الاسم
                                        </button>
                                      ) : (
                                        <span style={{ color: "#aaa", fontSize: 12 }}>—</span>
                                      )}
                                    </div>
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>
                      <div className={styles.paginationControls}>
                        <button
                          onClick={() => setRequestsPage((p) => Math.max(1, p - 1))}
                          disabled={requestsPage <= 1}
                          className={styles.paginationBtn}
                        >
                          <i className="fa-solid fa-chevron-right" /> السابق
                        </button>
                        <span>
                          صفحة {requestsPage} من {requestsTotalPages}
                        </span>
                        <button
                          onClick={() => setRequestsPage((p) => Math.min(requestsTotalPages, p + 1))}
                          disabled={requestsPage >= requestsTotalPages}
                          className={styles.paginationBtn}
                        >
                          التالي <i className="fa-solid fa-chevron-left" />
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* TAB 2: ISSUED CERTIFICATES & DOWNLOAD ENTITLEMENTS */}
              {activeTab === "issued" && (
                <div>
                  <div className={styles.searchWrap}>
                    <div className={styles.searchGroup}>
                      <i className="fa-solid fa-magnifying-glass" />
                      <input
                        type="text"
                        placeholder="ابحث برقم الشهادة أو اسم المتدرب..."
                        value={issuedSearchQuery}
                        onChange={(e) => { setIssuedSearchQuery(e.target.value); setIssuedPage(1); }}
                      />
                    </div>
                    <span className={styles.filterCount}>إجمالي الشهادات الصادرة: <strong>{issuedMeta.total}</strong></span>
                  </div>

                  {issuedCerts.length === 0 ? (
                    <div className={styles.empty}>
                      <i className="fa-solid fa-certificate" />
                      <h5>لا توجد شهادات مصدرة مطابقة</h5>
                    </div>
                  ) : (
                    <div className={styles.tableCard}>
                      <div className={styles.tableWrap}>
                        <table className={styles.table}>
                          <thead>
                            <tr>
                              <th>رقم الشهادة</th>
                              <th>المتدرب</th>
                              <th>الكورس والدفعة</th>
                              <th>تاريخ الإصدار</th>
                              <th>حالة الشهادة</th>
                              <th>صلاحية التحميل</th>
                              <th className={styles.colEnd}>الإجراءات الإدارية</th>
                            </tr>
                          </thead>
                          <tbody>
                            {issuedCerts.map((cert) => {
                              const isActionRunning = actionProcessingUuid === cert.uuid;
                              const grant = cert.download_grant;
                              return (
                                <tr key={cert.uuid}>
                                  <td>
                                    <div className={styles.cellNumber}>{cert.certificate_number}</div>
                                    <div className={styles.cellSub}>
                                      {cert.is_historical
                                        ? <span className={`${styles.badge} ${styles.badgeHistoric}`}>تاريخية</span>
                                        : <span>v{cert.template_version}</span>
                                      }
                                    </div>
                                  </td>
                                  <td>
                                    <div className={styles.cellPrimary}>{cert.student?.name || cert.student_name_arabic || cert.student_name_english}</div>
                                    <div className={`${styles.cellSub} ${styles.cellDirLtr}`}>{cert.student_name_english}</div>
                                  </td>
                                  <td>
                                    <div className={styles.cellCourse}>{cert.course.title}</div>
                                    <div className={styles.cellSub}>{cert.round ? cert.round.title : "اعتماد عام"}</div>
                                  </td>
                                  <td><div>{cert.issue_date || cert.issuance_year}</div></td>
                                  <td>
                                    {cert.is_active
                                      ? <span className={`${styles.badge} ${styles.badgeSuccess}`}><i className="fa-solid fa-circle-check" /> نشطة</span>
                                      : <span className={`${styles.badge} ${styles.badgeDanger}`}><i className="fa-solid fa-ban" /> معطلة</span>
                                    }
                                  </td>
                                  <td>
                                    {grant?.is_used
                                      ? <span className={`${styles.badge} ${styles.badgeSecondary}`}>مستهلكة (تم التحميل)</span>
                                      : grant?.is_perpetual
                                      ? <span className={`${styles.badge} ${styles.badgeSuccess}`}>متاحة (تحميل أولي)</span>
                                      : grant?.expires_at
                                      ? <span className={`${styles.badge} ${styles.badgeInfo}`}>مفتوحة مؤقتاً</span>
                                      : <span className={`${styles.badge} ${styles.badgeSecondary}`}>غير مفعلة</span>
                                    }
                                  </td>
                                  <td>
                                    <div className={styles.rowActions}>
                                      <button
                                        onClick={() => { setStatusModalCert(cert); setStatusReason(""); }}
                                        disabled={isActionRunning}
                                        className={`${styles.rowBtn} ${cert.is_active ? styles.rowBtnDanger : styles.rowBtnSuccess}`}
                                        title={cert.is_active ? "تعطيل الشهادة" : "إعادة تفعيل الشهادة"}
                                      >
                                        {cert.is_active ? <><i className="fa-solid fa-ban" /> تعطيل</> : <><i className="fa-solid fa-circle-check" /> تفعيل</>}
                                      </button>
                                      <button
                                        onClick={() => setReopenModalCert(cert)}
                                        className={`${styles.rowBtn} ${styles.rowBtnPrimary}`}
                                        title="إعادة فتح صلاحية التحميل"
                                      >
                                        <i className="fa-solid fa-lock-open" /> فتح التحميل
                                      </button>
                                      <button
                                        onClick={() => handleRegeneratePdf(cert.uuid, cert.certificate_number)}
                                        disabled={isActionRunning}
                                        className={styles.rowBtn}
                                        title="إعادة توليد ملف PDF"
                                      >
                                        <i className="fa-solid fa-rotate" /> إعادة التوليد
                                      </button>
                                      {user?.is_supervisor && cert.student && (
                                        <button
                                          onClick={() => {
                                            setCorrectNameStudent({ uuid: cert.student!.uuid, name: cert.student!.name, current_english_name: cert.student!.official_english_name || cert.student_name_english });
                                            setNewEnglishName(cert.student!.official_english_name || cert.student_name_english);
                                          }}
                                          className={`${styles.rowBtn} ${styles.rowBtnWarning} ${styles.rowBtnIcon}`}
                                          title="تصحيح الاسم الإنجليزي"
                                        >
                                          <i className="fa-solid fa-user-pen" />
                                        </button>
                                      )}
                                      <Link
                                        href={`/certificates/verify/${cert.uuid}`}
                                        target="_blank"
                                        className={`${styles.rowBtn} ${styles.rowBtnSuccess} ${styles.rowBtnIcon}`}
                                        title="التحقق العام"
                                      >
                                        <i className="fa-solid fa-qrcode" />
                                      </Link>
                                    </div>
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>
                      <div className={styles.paginationControls}>
                        <button
                          onClick={() => setIssuedPage((p) => Math.max(1, p - 1))}
                          disabled={issuedPage <= 1}
                          className={styles.paginationBtn}
                        >
                          <i className="fa-solid fa-chevron-right" /> السابق
                        </button>
                        <span>
                          صفحة {issuedPage} من {issuedTotalPages}
                        </span>
                        <button
                          onClick={() => setIssuedPage((p) => Math.min(issuedTotalPages, p + 1))}
                          disabled={issuedPage >= issuedTotalPages}
                          className={styles.paginationBtn}
                        >
                          التالي <i className="fa-solid fa-chevron-left" />
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* TAB 3: HISTORICAL CLAIMS & IMPORT */}
              {activeTab === "claims" && (
                <div>
                  <div className={styles.sectionHeader}>
                    <h2 className={styles.sectionTitle}>طلبات إثبات ملكية الشهادات التاريخية السابقة</h2>
                    <button onClick={() => setImportModalOpen(true)} className={`${styles.actionBtn} ${styles.actionBtnWarning}`}>
                      <i className="fa-solid fa-file-import" /> استيراد شهادة تاريخية جديدة
                    </button>
                  </div>

                  {claims.length === 0 ? (
                    <div className={styles.empty}>
                      <i className="fa-solid fa-clipboard-check" />
                      <h5>لا توجد طلبات إثبات ملكية سابقة معلقة حالياً</h5>
                    </div>
                  ) : (
                    <div className={styles.tableCard}>
                      <div className={styles.tableWrap}>
                        <table className={styles.table}>
                          <thead>
                            <tr>
                              <th>رقم الشهادة</th>
                              <th>المتدرب المطالب</th>
                              <th>بيانات الاستدلال والملاحظات</th>
                              <th>تاريخ الطلب</th>
                              <th>الحالة</th>
                              <th className={styles.colEnd}>الإجراء الإداري</th>
                            </tr>
                          </thead>
                          <tbody>
                            {paginatedClaims.map((claim) => (
                              <tr key={claim.uuid}>
                                <td>
                                  <div className={styles.cellNumber}>{claim.certificate_number}</div>
                                  <div className={`${styles.cellSub} ${styles.cellDirLtr}`}>{claim.student_name_english}</div>
                                </td>
                                <td>
                                  <div className={styles.cellPrimary}>{claim.student?.name || "متدرب"}</div>
                                  <div className={`${styles.cellSub} ${styles.cellDirLtr}`}>{claim.student?.email}</div>
                                </td>
                                <td>
                                  <div style={{ maxWidth: 280, fontSize: 12, color: "#697b76" }}>
                                    {claim.claim_notes || "لا توجد ملاحظات استدلال مرفقة"}
                                  </div>
                                </td>
                                <td><div>{claim.claim_requested_at?.slice(0, 10) || "—"}</div></td>
                                <td>
                                  {claim.claim_status === "pending_approval" && <span className={`${styles.badge} ${styles.badgeWarning}`}>قيد المراجعة</span>}
                                  {claim.claim_status === "approved" && <span className={`${styles.badge} ${styles.badgeSuccess}`}>تمت الموافقة</span>}
                                  {claim.claim_status === "rejected" && <span className={`${styles.badge} ${styles.badgeDanger}`}>مرفوض</span>}
                                </td>
                                <td>
                                  <div className={styles.rowActions}>
                                    {claim.claim_status === "pending_approval" ? (
                                      <button
                                        onClick={() => setReviewClaimCert(claim)}
                                        className={`${styles.rowBtn} ${styles.rowBtnPrimary}`}
                                      >
                                        <i className="fa-solid fa-gavel" /> مراجعة القرار
                                      </button>
                                    ) : (
                                      <span style={{ color: "#aaa", fontSize: 12 }}>—</span>
                                    )}
                                  </div>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                      <div className={styles.paginationControls}>
                        <button
                          onClick={() => setClaimsPage((p) => Math.max(1, p - 1))}
                          disabled={claimsPage <= 1}
                          className={styles.paginationBtn}
                        >
                          <i className="fa-solid fa-chevron-right" /> السابق
                        </button>
                        <span>
                          صفحة {claimsPage} من {claimsTotalPages}
                        </span>
                        <button
                          onClick={() => setClaimsPage((p) => Math.min(claimsTotalPages, p + 1))}
                          disabled={claimsPage >= claimsTotalPages}
                          className={styles.paginationBtn}
                        >
                          التالي <i className="fa-solid fa-chevron-left" />
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </>
          )}
      </PageShell>

      {/* Reopen Download Entitlement Modal */}
      {reopenModalCert && (
        <div className={styles.modalOverlay} tabIndex={-1}>
          <div className={styles.modalDialog}>
            <div className={styles.modalHeader}>
              <div className={styles.modalHeaderTitle}>
                <i className="fa-solid fa-lock-open" />
                إعادة فتح صلاحية تحميل الشهادة
              </div>
              <button className={styles.modalClose} onClick={() => setReopenModalCert(null)} disabled={reopenSubmitting} aria-label="إغلاق">
                <i className="fa-solid fa-xmark" />
              </button>
            </div>
            <form onSubmit={handleReopenDownloadSubmit}>
              <div className={styles.modalBody}>
                <div className={styles.modalInfoBox}>
                  شهادة رقم: <strong>{reopenModalCert.certificate_number}</strong> للمتدرب: <strong>{reopenModalCert.student_name_english}</strong>.<br />
                  سيتم منح إذن تحميل جديد محدد المدة ومسجل بسجل التدقيق الإداري.
                </div>
                <div className={styles.fieldGroup}>
                  <label className={styles.fieldLabel}>مدة فتح الصلاحية المحددة *</label>
                  <select className={styles.fieldControl} value={reopenDurationHours} onChange={(e) => setReopenDurationHours(Number(e.target.value))} disabled={reopenSubmitting}>
                    <option value={1}>ساعة واحدة (1h) - للحالات العاجلة</option>
                    <option value={3}>3 ساعات (3h) - موصى به</option>
                    <option value={24}>24 ساعة (24h) - يوم كامل</option>
                    <option value={72}>72 ساعة (3 أيام)</option>
                  </select>
                </div>
                <div className={styles.fieldGroup}>
                  <label className={styles.fieldLabel}>سبب إعادة فتح الصلاحية الإدارية *</label>
                  <textarea className={styles.fieldControl} rows={3} placeholder="e.g. بناءً على طلب المتدرب لتلف النسخة المحملة سابقاً..." value={reopenReason} onChange={(e) => setReopenReason(e.target.value)} required disabled={reopenSubmitting} />
                </div>
              </div>
              <div className={styles.modalFooter}>
                <button type="button" className={styles.modalCancelBtn} onClick={() => setReopenModalCert(null)} disabled={reopenSubmitting}>إلغاء</button>
                <button type="submit" disabled={reopenSubmitting} className={styles.modalSubmitBtn}>
                  {reopenSubmitting ? <><i className="fa-solid fa-spinner fa-spin" /> جاري الفتح...</> : <><i className="fa-solid fa-lock-open" /> تأكيد فتح الصلاحية</>}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Supervisor Only: Correct English Name Modal */}
      {correctNameStudent && (
        <div className={styles.modalOverlay} tabIndex={-1}>
          <div className={styles.modalDialog}>
            <div className={`${styles.modalHeader} ${styles.modalHeaderWarning}`}>
              <div className={styles.modalHeaderTitle}>
                <i className="fa-solid fa-user-pen" />
                تصحيح الاسم الإنجليزي الرسمي (صلاحية المشرف العام)
              </div>
              <button className={styles.modalClose} onClick={() => setCorrectNameStudent(null)} disabled={correctNameSubmitting} aria-label="إغلاق">
                <i className="fa-solid fa-xmark" />
              </button>
            </div>
            <form onSubmit={handleCorrectEnglishNameSubmit}>
              <div className={styles.modalBody}>
                <div className={styles.modalWarnBox}>
                  المتدرب: <strong>{correctNameStudent.name}</strong><br />
                  هذه العملية مقتصرة حصرياً على المشرف العام وتخضع لتدقيق أمني صارم وتنعكس على الشهادات وتحديث قيودها.
                </div>
                {correctNameError && (
                  <div className={styles.modalErrorBox}>
                    <i className="fa-solid fa-triangle-exclamation" /><div>{correctNameError}</div>
                  </div>
                )}
                <div className={styles.fieldGroup}>
                  <label className={styles.fieldLabel}>الاسم الرسمي الجديد باللغة الإنجليزية *</label>
                  <input type="text" className={styles.fieldControl} placeholder="e.g. Youssef Mohamed Ibrahim" dir="ltr" value={newEnglishName} onChange={(e) => setNewEnglishName(e.target.value)} required disabled={correctNameSubmitting} />
                </div>
                <div className={styles.fieldGroup}>
                  <label className={styles.fieldLabel}>سبب التصحيح الإداري الموثق *</label>
                  <textarea className={styles.fieldControl} rows={3} placeholder="e.g. تصحيح خطأ إملائي بناء على جواز السفر الرسمي المقدم من المتدرب..." value={correctNameReason} onChange={(e) => setCorrectNameReason(e.target.value)} required disabled={correctNameSubmitting} />
                </div>
              </div>
              <div className={styles.modalFooter}>
                <button type="button" className={styles.modalCancelBtn} onClick={() => setCorrectNameStudent(null)} disabled={correctNameSubmitting}>إلغاء</button>
                <button type="submit" disabled={correctNameSubmitting || !newEnglishName.trim() || !correctNameReason.trim()} className={`${styles.modalSubmitBtn} ${styles.modalSubmitBtnWarning}`}>
                  {correctNameSubmitting ? <><i className="fa-solid fa-spinner fa-spin" /> جاري التحديث...</> : <><i className="fa-solid fa-check" /> تأكيد التصحيح الإداري</>}
                </button>
              </div>
            </form>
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

      {/* Manual Eligibility & Exceptions Modal */}
      {eligibilityModalOpen && (
        <div className="modal show d-block" style={{ backgroundColor: "rgba(0, 0, 0, 0.6)", zIndex: 1050 }} tabIndex={-1}>
          <div className="modal-dialog modal-dialog-centered modal-lg">
            <div className="modal-content border-0 rounded-4 shadow-lg overflow-hidden" dir="rtl">
              <div className="modal-header p-4" style={{ backgroundColor: "var(--brand-primary)", color: "#ffffff" }}>
                <div className="d-flex align-items-center gap-2">
                  <i className="fa-solid fa-award text-warning fs-5"></i>
                  <h5 className="modal-title fw-bold mb-0">منح استحقاق أو استثناء إداري لشهادة</h5>
                </div>
                <button
                  type="button"
                  className="btn-close btn-close-white"
                  onClick={() => setEligibilityModalOpen(false)}
                  disabled={eligibilitySubmitting}
                ></button>
              </div>

              <form onSubmit={handleEligibilitySubmit}>
                <div className="modal-body p-4">
                  <div className="alert alert-info border-0 rounded-3 p-3 mb-4 small">
                    <i className="fa-solid fa-circle-info me-1"></i>
                    تتيح هذه النافذة إدراج متدرب في قائمة استحقاق الشهادة إما عبر <strong>الاستحقاق اليدوي</strong> (للدفعات التي لا تتطلب مشروع تخرج) أو عبر <strong>الاستثناء الإداري الخاص</strong> (مع توثيق سبب الاستثناء في سجل التدقيق).
                  </div>

                  {eligibilityError && (
                    <div className="alert alert-danger rounded-3 p-3 mb-3 small d-flex align-items-center gap-2">
                      <i className="fa-solid fa-triangle-exclamation flex-shrink-0"></i>
                      <div>{eligibilityError}</div>
                    </div>
                  )}

                  {/* Mode Selector */}
                  <div className="mb-4">
                    <label className="form-label small fw-bold mb-2">نوع الإجراء الإداري *</label>
                    <div className="d-flex gap-3">
                      <div className="form-check p-3 border rounded-3 flex-fill cursor-pointer" style={{ backgroundColor: eligibilityMode === "manual" ? "var(--bg-alt)" : "#ffffff" }}>
                        <input
                          className="form-check-input"
                          type="radio"
                          name="eligibilityMode"
                          id="modeManual"
                          checked={eligibilityMode === "manual"}
                          onChange={() => setEligibilityMode("manual")}
                          disabled={eligibilitySubmitting}
                        />
                        <label className="form-check-label fw-bold small text-dark d-block cursor-pointer" htmlFor="modeManual">
                          استحقاق يدوي (دفعات بدون مشروع)
                          <div className="text-muted fw-normal small mt-1">
                            يُستخدم لاختيار الطلاب المستحقين للشهادة في الكورسات والدفعات التي لا تتطلب تسليم مشروع.
                          </div>
                        </label>
                      </div>

                      <div className="form-check p-3 border rounded-3 flex-fill cursor-pointer" style={{ backgroundColor: eligibilityMode === "exception" ? "var(--bg-alt)" : "#ffffff" }}>
                        <input
                          className="form-check-input"
                          type="radio"
                          name="eligibilityMode"
                          id="modeException"
                          checked={eligibilityMode === "exception"}
                          onChange={() => setEligibilityMode("exception")}
                          disabled={eligibilitySubmitting}
                        />
                        <label className="form-check-label fw-bold small text-dark d-block cursor-pointer" htmlFor="modeException">
                          استثناء إداري خاص (تخطي الشروط)
                          <div className="text-muted fw-normal small mt-1">
                            يمنح شهادة للطالب بقرار إداري خاص وتخطي شروط التخرج، مع إلزامية توثيق سبب الاستثناء للتدقيق.
                          </div>
                        </label>
                      </div>
                    </div>
                  </div>

                  {/* Course Selector */}
                  <div className="row g-3 mb-3">
                    <div className="col-md-6">
                      <label className="form-label small fw-bold">الكورس الأكاديمي *</label>
                      <select
                        className="form-select rounded-3 p-2.5 small"
                        value={eligibilityCourseUuid}
                        onChange={(e) => {
                          setEligibilityCourseUuid(e.target.value);
                          loadRoundsForEligibility(e.target.value);
                        }}
                        disabled={eligibilitySubmitting || courses.length === 0}
                      >
                        {courses.map((c) => (
                          <option key={c.uuid} value={c.uuid}>
                            {c.title}
                          </option>
                        ))}
                      </select>
                    </div>

                    {/* Round Selector */}
                    <div className="col-md-6">
                      <label className="form-label small fw-bold">الدفعة الدراسية *</label>
                      <select
                        className="form-select rounded-3 p-2.5 small"
                        value={eligibilityRoundUuid}
                        onChange={(e) => {
                          setEligibilityRoundUuid(e.target.value);
                          loadEnrollmentsForEligibility(e.target.value);
                        }}
                        disabled={eligibilitySubmitting || eligibilityLoadingRounds || eligibilityRounds.length === 0}
                      >
                        {eligibilityLoadingRounds ? (
                          <option value="">جاري تحميل الدفعات...</option>
                        ) : eligibilityRounds.length === 0 ? (
                          <option value="">لا توجد دفعات متاحة لهذا الكورس</option>
                        ) : (
                          eligibilityRounds.map((r) => (
                            <option key={r.uuid} value={r.uuid}>
                              {r.title} (الدفعة #{r.round_number})
                            </option>
                          ))
                        )}
                      </select>
                    </div>
                  </div>

                  {/* Student Enrollment Selector */}
                  <div className="mb-3">
                    <label className="form-label small fw-bold">المتدرب المختار *</label>
                    <select
                      className="form-select rounded-3 p-2.5 small"
                      value={eligibilityEnrollmentUuid}
                      onChange={(e) => setEligibilityEnrollmentUuid(e.target.value)}
                      disabled={eligibilitySubmitting || eligibilityLoadingEnrollments || eligibilityEnrollments.length === 0}
                    >
                      {eligibilityLoadingEnrollments ? (
                        <option value="">جاري تحميل المتدربين المسجلين بالدفعة...</option>
                      ) : eligibilityEnrollments.length === 0 ? (
                        <option value="">لا يوجد متدربون مسجلون في هذه الدفعة</option>
                      ) : (
                        eligibilityEnrollments.map((en) => (
                          <option key={en.uuid} value={en.uuid}>
                            {en.user?.name || "متدرب"} ({en.user?.email || "بدون بريد"}) - الحالة: {en.status}
                          </option>
                        ))
                      )}
                    </select>
                  </div>

                  {/* Exception Reason (Mandatory if exception mode) */}
                  {eligibilityMode === "exception" && (
                    <div className="mb-3">
                      <label className="form-label small fw-bold text-danger">سبب الاستثناء الإداري الخاص * (إلزامي للتدقيق)</label>
                      <textarea
                        className="form-control rounded-3 p-2.5 small border-warning"
                        rows={3}
                        placeholder="e.g. تم تسليم مشروع متقدم خارج المنصة أو إنجاز تدريبي مكافئ بموافقة الإدارة..."
                        value={eligibilityReason}
                        onChange={(e) => setEligibilityReason(e.target.value)}
                        required
                        disabled={eligibilitySubmitting}
                      />
                    </div>
                  )}

                  {/* Notes */}
                  <div className="mb-3">
                    <label className="form-label small fw-bold">ملاحظات إدارية إضافية (اختياري)</label>
                    <input
                      type="text"
                      className="form-control rounded-3 p-2.5 small"
                      placeholder="e.g. تم التأكد من إكمال جميع متطلبات الورشة..."
                      value={eligibilityNotes}
                      onChange={(e) => setEligibilityNotes(e.target.value)}
                      disabled={eligibilitySubmitting}
                    />
                  </div>
                </div>

                <div className="modal-footer p-3 bg-light d-flex justify-content-between">
                  <button
                    type="button"
                    className="btn btn-outline-secondary rounded-pill px-4 small"
                    onClick={() => setEligibilityModalOpen(false)}
                    disabled={eligibilitySubmitting}
                  >
                    إلغاء
                  </button>

                  <button
                    type="submit"
                    disabled={eligibilitySubmitting || !eligibilityRoundUuid || !eligibilityEnrollmentUuid}
                    className="btn btn-primary rounded-pill px-4 py-2 small fw-bold d-flex align-items-center gap-2"
                  >
                    {eligibilitySubmitting ? (
                      <>
                        <span className="spinner-border spinner-border-sm" role="status"></span>
                        جاري الحفظ...
                      </>
                    ) : (
                      <>
                        <i className="fa-solid fa-check"></i>
                        {eligibilityMode === "manual" ? "تأكيد منح الاستحقاق" : "تأكيد منح الاستثناء الإداري"}
                      </>
                    )}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {statusModalCert && (
        <div className="modal show d-block" tabIndex={-1} style={{ backgroundColor: "rgba(15, 30, 25, 0.55)", zIndex: 2050 }}>
          <div className="modal-dialog modal-dialog-centered">
            <div className="modal-content rounded-4 border-0 shadow-lg" dir="rtl">
              <div className="modal-header border-0 pb-0">
                <h5 className="modal-title fw-bold" style={{ color: "var(--brand-primary)" }}>
                  <i className={`fa-solid ${statusModalCert.is_active ? "fa-ban text-danger" : "fa-circle-check text-success"} me-2`} />
                  {statusModalCert.is_active ? "تعطيل الشهادة" : "إعادة تفعيل الشهادة"}
                </h5>
                <button type="button" className="btn-close" aria-label="إغلاق" onClick={() => setStatusModalCert(null)} disabled={statusSubmitting} />
              </div>
              <div className="modal-body">
                <p className="text-muted small mb-3">
                  {statusModalCert.is_active
                    ? `سيتم إيقاف التحقق من الشهادة (${statusModalCert.certificate_number}) وصلاحيات تحميلها. يرجى توضيح السبب ليُسجّل في سجل التدقيق.`
                    : `ستعود الشهادة (${statusModalCert.certificate_number}) صالحة للتحقق والتحميل مرة أخرى. يمكنك إضافة ملاحظة اختيارية.`}
                </p>
                <label className="form-label small fw-bold">
                  {statusModalCert.is_active ? "سبب التعطيل (إلزامي) *" : "ملاحظة إدارية (اختياري)"}
                </label>
                <textarea
                  className="form-control"
                  rows={3}
                  value={statusReason}
                  onChange={(event) => setStatusReason(event.target.value)}
                  placeholder={statusModalCert.is_active ? "مثال: تصحيح بيانات الشهادة بناءً على طلب رسمي..." : "مثال: تمت مراجعة البيانات وتأكيد صحتها..."}
                  disabled={statusSubmitting}
                  required={statusModalCert.is_active}
                />
              </div>
              <div className="modal-footer border-0">
                <button type="button" className="ui-btn ui-btn-secondary" onClick={() => setStatusModalCert(null)} disabled={statusSubmitting}>إلغاء</button>
                <button
                  type="button"
                  className={statusModalCert.is_active ? "ui-btn ui-btn-danger" : "ui-btn ui-btn-primary"}
                  onClick={applyCertStatusChange}
                  disabled={statusSubmitting || (statusModalCert.is_active && !statusReason.trim())}
                >
                  {statusSubmitting ? "جارٍ التنفيذ..." : statusModalCert.is_active ? "تعطيل الشهادة" : "إعادة التفعيل"}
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
