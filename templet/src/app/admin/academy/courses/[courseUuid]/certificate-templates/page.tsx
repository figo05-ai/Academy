"use client";

import { useEffect, useState, use } from "react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { apiRequest } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";

interface TemplateLayoutConfig {
  student_name_english?: { x: number; y: number; w?: number; h?: number; size?: number; align?: string };
  course_title?: { x: number; y: number; w?: number; h?: number; size?: number; align?: string };
  round_title?: { x: number; y: number; w?: number; h?: number; size?: number; align?: string };
  certificate_number?: { x: number; y: number; w?: number; h?: number; size?: number; align?: string };
  issue_date?: { x: number; y: number; w?: number; h?: number; size?: number; align?: string };
  qr_code?: { x: number; y: number; size?: number };
}

interface CertificateTemplateItem {
  uuid: string;
  course: {
    uuid: string;
    title: string;
  };
  name: string;
  version: string;
  layout_config: TemplateLayoutConfig | null;
  is_active: boolean;
  is_default: boolean;
  has_uploaded_template: boolean;
  created_at: string;
}

interface CourseDetails {
  uuid: string;
  title: string;
  description?: string;
}

export default function CourseCertificateTemplatesPage({
  params,
}: {
  params: Promise<{ courseUuid: string }>;
}) {
  const { courseUuid } = use(params);
  const router = useRouter();
  const { user, loading: authLoading } = useAuth();

  const [loading, setLoading] = useState(true);
  const [course, setCourse] = useState<CourseDetails | null>(null);
  const [templates, setTemplates] = useState<CertificateTemplateItem[]>([]);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Upload Form Modal State
  const [uploadModalOpen, setUploadModalOpen] = useState(false);
  const [templateName, setTemplateName] = useState("");
  const [templateVersion, setTemplateVersion] = useState("1.0");
  const [pdfFile, setPdfFile] = useState<File | null>(null);

  // Layout coordinate config form fields
  const [studentNameY, setStudentNameY] = useState(70);
  const [courseTitleY, setCourseTitleY] = useState(114);
  const [roundTitleY, setRoundTitleY] = useState(126);
  const [serialY, setSerialY] = useState(174);
  const [dateY, setDateY] = useState(181);
  const [qrX, setQrX] = useState(236);
  const [qrY, setQrY] = useState(146);
  const [qrSize, setQrSize] = useState(34);

  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  // Preview Modal State
  const [previewTemplate, setPreviewTemplate] = useState<CertificateTemplateItem | null>(null);

  const loadData = async () => {
    setLoading(true);
    setErrorMsg(null);

    // 1. Load Course details
    const courseRes = await apiRequest<{ course: CourseDetails }>(`/v1/admin/courses/${courseUuid}`);
    if (courseRes.ok && courseRes.data) {
      setCourse((courseRes.data as any).course || courseRes.data);
    }

    // 2. Load Templates
    const tplRes = await apiRequest<{ data: CertificateTemplateItem[] }>(
      `/v1/admin/courses/${courseUuid}/certificate-templates`
    );
    if (tplRes.ok && tplRes.data) {
      const list = Array.isArray(tplRes.data) ? tplRes.data : ((tplRes.data as any).data || []);
      setTemplates(list);
    } else {
      if (tplRes.status === 401) {
        router.push(`/signin?redirect=/admin/academy/courses/${courseUuid}/certificate-templates`);
        return;
      }
      setErrorMsg(tplRes.message || "تعذر تحميل قوالب شهادات الكورس.");
    }

    setLoading(false);
  };

  useEffect(() => {
    if (!authLoading) {
      if (!user) {
        router.push(`/signin?redirect=/admin/academy/courses/${courseUuid}/certificate-templates`);
      } else if (!user.is_admin) {
        router.push("/user/dashboard");
      } else {
        loadData();
      }
    }
  }, [user, authLoading, courseUuid]);

  // Handle Set Default
  const handleSetDefault = async (templateUuid: string, templateName: string) => {
    setErrorMsg(null);
    setSuccessMsg(null);

    const res = await apiRequest(
      `/v1/admin/courses/${courseUuid}/certificate-templates/${templateUuid}/set-default`,
      { method: "POST" }
    );

    if (res.ok) {
      setSuccessMsg(`تم تعيين القالب (${templateName}) كقالب افتراضي رسمي لهذا الكورس بنجاح.`);
      await loadData();
    } else {
      setErrorMsg(res.message || "تعذر تعيين القالب الافتراضي.");
    }
  };

  // Handle Upload Form Submit
  const handleUploadSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pdfFile) {
      setUploadError("يرجى اختيار ملف PDF لقالب الشهادة.");
      return;
    }

    setUploading(true);
    setUploadError(null);

    const layoutConfig = {
      student_name_english: { x: 20, y: Number(studentNameY), w: 257, h: 14, font: "Arial", style: "B", size: 22, color: [24, 43, 73], align: "C" },
      course_title: { x: 20, y: Number(courseTitleY), w: 257, h: 10, font: "Arial", style: "B", size: 16, color: [180, 130, 30], align: "C" },
      round_title: { x: 20, y: Number(roundTitleY), w: 257, h: 8, font: "Arial", style: "", size: 12, color: [71, 85, 105], align: "C" },
      certificate_number: { x: 20, y: Number(serialY), w: 100, h: 7, font: "Arial", style: "", size: 10, color: [100, 116, 139], align: "L" },
      issue_date: { x: 20, y: Number(dateY), w: 100, h: 7, font: "Arial", style: "", size: 10, color: [100, 116, 139], align: "L" },
      qr_code: { x: Number(qrX), y: Number(qrY), size: Number(qrSize) },
    };

    const formData = new FormData();
    formData.append("name", templateName.trim());
    formData.append("version", templateVersion.trim());
    formData.append("template_pdf", pdfFile);
    formData.append("is_active", "1");

    // Pass layout config fields
    Object.entries(layoutConfig).forEach(([key, val]) => {
      Object.entries(val).forEach(([subKey, subVal]) => {
        if (Array.isArray(subVal)) {
          subVal.forEach((cItem, cIdx) => {
            formData.append(`layout_config[${key}][${subKey}][${cIdx}]`, String(cItem));
          });
        } else {
          formData.append(`layout_config[${key}][${subKey}]`, String(subVal));
        }
      });
    });

    const res = await apiRequest(`/v1/admin/courses/${courseUuid}/certificate-templates`, {
      method: "POST",
      body: formData,
    });

    if (res.ok) {
      setSuccessMsg(`تم رفع قالب الشهادة الجديد (${templateName.trim()}) وتعيين إحداثيات الطباعة بنجاح.`);
      setUploadModalOpen(false);
      setTemplateName("");
      setTemplateVersion("1.0");
      setPdfFile(null);
      await loadData();
    } else {
      setUploadError(res.message || "تعذر رفع قالب الشهادة.");
    }
    setUploading(false);
  };

  return (
    <main className="main-wrapper" dir="rtl">
      <Header />

      <section className="section_padding" style={{ backgroundColor: "var(--bg-page)", minHeight: "85vh" }}>
        <div className="container">
          {/* Breadcrumb Navigation */}
          <div className="d-flex align-items-center justify-content-between mb-4 flex-wrap gap-2">
            <div className="d-flex align-items-center gap-2">
              <Link href={`/admin/academy/courses/${courseUuid}/rounds`} className="text-muted text-decoration-none small">
                <i className="fa-solid fa-arrow-right me-1"></i> العودة لدفعات الكورس
              </Link>
              <span className="text-muted small">/</span>
              <span className="fw-bold small" style={{ color: "var(--brand-primary)" }}>
                قوالب وإحداثيات الشهادات
              </span>
            </div>

            <button
              onClick={() => setUploadModalOpen(true)}
              className="btn_1 px-4 py-2 small fw-bold d-flex align-items-center gap-2 shadow-sm"
              style={{ backgroundColor: "var(--brand-action)" }}
            >
              <i className="fa-solid fa-cloud-arrow-up"></i>
              رفع قالب شهادة جديد (PDF)
            </button>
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
                  <i className="fa-solid fa-file-pdf text-danger"></i>
                  قوالب الشهادات المتجهية (Vector PDF Templates)
                </span>

                <h1 className="fw-black mb-2" style={{ color: "var(--brand-primary)", fontSize: "1.85rem" }}>
                  قوالب شهادات {course?.title || "الكورس التدريبي"}
                </h1>
                <p className="text-muted small mb-0">
                  إدارة ملفات تصميم القوالب المتجهية بصيغة PDF وتحديد إحداثيات النصوص، الأرقام المسلسلة، ورمز التحقق QR بدقة الطباعة.
                </p>
              </div>

              <div className="text-center p-3 rounded-4" style={{ backgroundColor: "var(--bg-alt)", minWidth: "140px" }}>
                <div className="fs-3 fw-black" style={{ color: "var(--brand-primary)" }}>
                  {templates.length}
                </div>
                <div className="text-muted small fw-bold">قوالب مسجلة</div>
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
              <button type="button" className="btn-close" onClick={() => setSuccessMsg(null)} aria-label="Close"></button>
            </div>
          )}

          {errorMsg && (
            <div className="alert alert-danger d-flex align-items-center justify-content-between rounded-4 p-3 mb-4 shadow-sm">
              <div className="d-flex align-items-center gap-2">
                <i className="fa-solid fa-triangle-exclamation fs-5"></i>
                <span className="small fw-bold">{errorMsg}</span>
              </div>
              <button type="button" className="btn-close" onClick={() => setErrorMsg(null)} aria-label="Close"></button>
            </div>
          )}

          {/* Templates Content */}
          {loading ? (
            <div className="card border-0 shadow-sm p-5 text-center rounded-4 mx-auto" style={{ maxWidth: "600px" }}>
              <div className="spinner-border text-success mx-auto mb-3" role="status"></div>
              <p className="text-muted small">جاري تحميل قوالب الشهادات...</p>
            </div>
          ) : templates.length === 0 ? (
            <div className="card border-0 shadow-sm p-5 text-center rounded-4 mx-auto" style={{ maxWidth: "600px" }}>
              <i className="fa-solid fa-file-circle-question text-muted fs-1 mb-3"></i>
              <h5 className="fw-bold text-muted mb-2">لا توجد قوالب شهادات مخصصة لهذا الكورس حتى الآن</h5>
              <p className="text-muted small mb-4">
                قم برفع قالب PDF متجهي جديد لتفعيل إصدار الشهادات التلقائية بدقة متناهية.
              </p>
              <button
                onClick={() => setUploadModalOpen(true)}
                className="btn_1 px-4 py-2 small fw-bold mx-auto"
                style={{ backgroundColor: "var(--brand-action)" }}
              >
                <i className="fa-solid fa-cloud-arrow-up me-1"></i> رفع القالب الأول
              </button>
            </div>
          ) : (
            <div className="row g-4">
              {templates.map((tpl) => {
                const cfg = tpl.layout_config;

                return (
                  <div className="col-lg-6" key={tpl.uuid}>
                    <div
                      className="card border-0 shadow-sm p-4 rounded-4 h-100 d-flex flex-column justify-content-between"
                      style={{
                        backgroundColor: "#ffffff",
                        border: tpl.is_default ? "2px solid #f59e0b" : "1px solid var(--border-color)",
                        borderRadius: "20px",
                        position: "relative",
                      }}
                    >
                      {tpl.is_default && (
                        <span
                          className="badge bg-warning text-dark px-3 py-1.5 rounded-pill fw-bold"
                          style={{ position: "absolute", top: "16px", left: "16px" }}
                        >
                          <i className="fa-solid fa-star me-1"></i> القالب الافتراضي للكورس
                        </span>
                      )}

                      <div>
                        {/* Template Header */}
                        <div className="mb-3">
                          <h4 className="fw-black mb-1" style={{ color: "var(--brand-primary)" }}>
                            {tpl.name}
                          </h4>
                          <div className="d-flex align-items-center gap-2 text-muted small">
                            <span>الإصدار: <strong>v{tpl.version}</strong></span>
                            <span>•</span>
                            <span>تاريخ الرفع: <strong>{tpl.created_at?.slice(0, 10)}</strong></span>
                          </div>
                        </div>

                        {/* Coordinate snapshot info */}
                        <div
                          className="p-3 rounded-3 mb-3 small"
                          style={{ backgroundColor: "var(--bg-alt)", border: "1px solid var(--border-color)" }}
                        >
                          <div className="fw-bold mb-2 text-muted">إحداثيات الطباعة المسجلة (Layout Coordinates):</div>
                          <div className="row g-2">
                            <div className="col-6">
                              <span className="text-muted">اسم المتدرب: </span>
                              <strong>Y: {cfg?.student_name_english?.y ?? 70}mm</strong>
                            </div>
                            <div className="col-6">
                              <span className="text-muted">عنوان الكورس: </span>
                              <strong>Y: {cfg?.course_title?.y ?? 114}mm</strong>
                            </div>
                            <div className="col-6">
                              <span className="text-muted">الدفعة: </span>
                              <strong>Y: {cfg?.round_title?.y ?? 126}mm</strong>
                            </div>
                            <div className="col-6">
                              <span className="text-muted">الرقم المسلسل: </span>
                              <strong>Y: {cfg?.certificate_number?.y ?? 174}mm</strong>
                            </div>
                            <div className="col-6">
                              <span className="text-muted">تاريخ الإصدار: </span>
                              <strong>Y: {cfg?.issue_date?.y ?? 181}mm</strong>
                            </div>
                            <div className="col-6">
                              <span className="text-muted">موضع رمز QR: </span>
                              <strong>X: {cfg?.qr_code?.x ?? 236}, Y: {cfg?.qr_code?.y ?? 146}</strong>
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* Action Buttons */}
                      <div className="pt-2 d-flex gap-2 flex-wrap">
                        {!tpl.is_default && (
                          <button
                            onClick={() => handleSetDefault(tpl.uuid, tpl.name)}
                            className="btn btn-sm btn-outline-warning text-dark rounded-pill px-3 py-1.5 fw-bold"
                          >
                            <i className="fa-solid fa-check me-1"></i> تعيين كافتراضي
                          </button>
                        )}

                        <button
                          onClick={() => setPreviewTemplate(tpl)}
                          className="btn btn-sm btn-outline-secondary rounded-pill px-3 py-1.5 fw-bold"
                        >
                          <i className="fa-solid fa-eye me-1"></i> معاينة المخطط
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* Upload New Template Modal */}
      {uploadModalOpen && (
        <div className="modal show d-block" style={{ backgroundColor: "rgba(0, 0, 0, 0.6)", zIndex: 1050 }} tabIndex={-1}>
          <div className="modal-dialog modal-dialog-centered modal-lg">
            <div className="modal-content border-0 rounded-4 shadow-lg overflow-hidden" dir="rtl">
              <div className="modal-header p-4" style={{ backgroundColor: "var(--brand-primary)", color: "#ffffff" }}>
                <div className="d-flex align-items-center gap-2">
                  <i className="fa-solid fa-cloud-arrow-up text-warning fs-5"></i>
                  <h5 className="modal-title fw-bold mb-0">رفع قالب شهادة متجهي جديد (PDF)</h5>
                </div>
                <button
                  type="button"
                  className="btn-close btn-close-white"
                  onClick={() => setUploadModalOpen(false)}
                  disabled={uploading}
                ></button>
              </div>

              <form onSubmit={handleUploadSubmit}>
                <div className="modal-body p-4" style={{ maxHeight: "70vh", overflowY: "auto" }}>
                  {uploadError && (
                    <div className="alert alert-danger rounded-3 p-3 mb-3 small d-flex align-items-center gap-2">
                      <i className="fa-solid fa-triangle-exclamation flex-shrink-0"></i>
                      <div>{uploadError}</div>
                    </div>
                  )}

                  <div className="row g-3 mb-4">
                    <div className="col-md-8">
                      <label className="form-label small fw-bold">اسم القالب التعريفي *</label>
                      <input
                        type="text"
                        className="form-control rounded-3 p-2.5 small"
                        placeholder="e.g. Executive Landscape Gold Template 2026"
                        value={templateName}
                        onChange={(e) => setTemplateName(e.target.value)}
                        required
                        disabled={uploading}
                      />
                    </div>

                    <div className="col-md-4">
                      <label className="form-label small fw-bold">رقم الإصدار *</label>
                      <input
                        type="text"
                        className="form-control rounded-3 p-2.5 small"
                        placeholder="e.g. 1.0"
                        dir="ltr"
                        value={templateVersion}
                        onChange={(e) => setTemplateVersion(e.target.value)}
                        required
                        disabled={uploading}
                      />
                    </div>

                    <div className="col-12">
                      <label className="form-label small fw-bold">ملف PDF القالب الأصلي (A4 Landscape متجهي) *</label>
                      <input
                        type="file"
                        accept="application/pdf"
                        className="form-control rounded-3 p-2.5 small"
                        onChange={(e) => setPdfFile(e.target.files?.[0] || null)}
                        required
                        disabled={uploading}
                      />
                      <div className="form-text small">
                        يجب أن يكون الملف بصيغة PDF أفقية (A4 Landscape: 297mm × 210mm).
                      </div>
                    </div>
                  </div>

                  {/* Coordinate Configuration Section */}
                  <h6 className="fw-bold mb-3 border-bottom pb-2" style={{ color: "var(--brand-primary)" }}>
                    <i className="fa-solid fa-crosshairs me-1 text-warning"></i>
                    تحديد إحداثيات الطباعة على الصفحة (بالمليمتر mm)
                  </h6>

                  <div className="row g-3">
                    <div className="col-md-4">
                      <label className="form-label small text-muted">ارتفاع اسم المتدرب (Y mm)</label>
                      <input
                        type="number"
                        className="form-control rounded-3 p-2 small"
                        value={studentNameY}
                        onChange={(e) => setStudentNameY(Number(e.target.value))}
                        disabled={uploading}
                      />
                    </div>

                    <div className="col-md-4">
                      <label className="form-label small text-muted">ارتفاع عنوان الكورس (Y mm)</label>
                      <input
                        type="number"
                        className="form-control rounded-3 p-2 small"
                        value={courseTitleY}
                        onChange={(e) => setCourseTitleY(Number(e.target.value))}
                        disabled={uploading}
                      />
                    </div>

                    <div className="col-md-4">
                      <label className="form-label small text-muted">ارتفاع الدفعة (Y mm)</label>
                      <input
                        type="number"
                        className="form-control rounded-3 p-2 small"
                        value={roundTitleY}
                        onChange={(e) => setRoundTitleY(Number(e.target.value))}
                        disabled={uploading}
                      />
                    </div>

                    <div className="col-md-4">
                      <label className="form-label small text-muted">ارتفاع الرقم المسلسل (Y mm)</label>
                      <input
                        type="number"
                        className="form-control rounded-3 p-2 small"
                        value={serialY}
                        onChange={(e) => setSerialY(Number(e.target.value))}
                        disabled={uploading}
                      />
                    </div>

                    <div className="col-md-4">
                      <label className="form-label small text-muted">ارتفاع تاريخ الإصدار (Y mm)</label>
                      <input
                        type="number"
                        className="form-control rounded-3 p-2 small"
                        value={dateY}
                        onChange={(e) => setDateY(Number(e.target.value))}
                        disabled={uploading}
                      />
                    </div>

                    <div className="col-md-4">
                      <label className="form-label small text-muted">حجم رمز QR (mm)</label>
                      <input
                        type="number"
                        className="form-control rounded-3 p-2 small"
                        value={qrSize}
                        onChange={(e) => setQrSize(Number(e.target.value))}
                        disabled={uploading}
                      />
                    </div>

                    <div className="col-md-6">
                      <label className="form-label small text-muted">موضع QR الأفقي (X mm)</label>
                      <input
                        type="number"
                        className="form-control rounded-3 p-2 small"
                        value={qrX}
                        onChange={(e) => setQrX(Number(e.target.value))}
                        disabled={uploading}
                      />
                    </div>

                    <div className="col-md-6">
                      <label className="form-label small text-muted">موضع QR الرأسي (Y mm)</label>
                      <input
                        type="number"
                        className="form-control rounded-3 p-2 small"
                        value={qrY}
                        onChange={(e) => setQrY(Number(e.target.value))}
                        disabled={uploading}
                      />
                    </div>
                  </div>
                </div>

                <div className="modal-footer p-3 bg-light d-flex justify-content-between">
                  <button
                    type="button"
                    className="btn btn-outline-secondary rounded-pill px-4 small"
                    onClick={() => setUploadModalOpen(false)}
                    disabled={uploading}
                  >
                    إلغاء
                  </button>

                  <button
                    type="submit"
                    disabled={uploading || !pdfFile || !templateName.trim()}
                    className="btn_1 rounded-pill px-4 py-2 small fw-bold d-flex align-items-center gap-2"
                    style={{ backgroundColor: "var(--brand-action)" }}
                  >
                    {uploading ? (
                      <>
                        <span className="spinner-border spinner-border-sm" role="status"></span>
                        جاري رفع القالب...
                      </>
                    ) : (
                      <>
                        <i className="fa-solid fa-cloud-arrow-up"></i>
                        تأكيد رفع القالب
                      </>
                    )}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* Visual Coordinate Preview Modal */}
      {previewTemplate && (
        <div className="modal show d-block" style={{ backgroundColor: "rgba(0, 0, 0, 0.6)", zIndex: 1050 }} tabIndex={-1}>
          <div className="modal-dialog modal-dialog-centered modal-lg">
            <div className="modal-content border-0 rounded-4 shadow-lg overflow-hidden" dir="rtl">
              <div className="modal-header p-4" style={{ backgroundColor: "var(--brand-primary)", color: "#ffffff" }}>
                <div className="d-flex align-items-center gap-2">
                  <i className="fa-solid fa-eye text-warning fs-5"></i>
                  <h5 className="modal-title fw-bold mb-0">مخطط إحداثيات القالب: {previewTemplate.name}</h5>
                </div>
                <button
                  type="button"
                  className="btn-close btn-close-white"
                  onClick={() => setPreviewTemplate(null)}
                ></button>
              </div>

              <div className="modal-body p-4 text-center">
                {/* Visual Canvas Representation of A4 Landscape (297x210 mm) */}
                <div
                  className="mx-auto rounded-3 p-3 position-relative shadow-sm"
                  style={{
                    width: "100%",
                    maxWidth: "600px",
                    aspectRatio: "297 / 210",
                    backgroundColor: "#f8fafc",
                    border: "3px double #d4af37",
                  }}
                >
                  <div className="small fw-bold text-muted mb-2">ACADEMY VECTOR CANVAS (A4 LANDSCAPE)</div>

                  {/* Student Name Placeholder */}
                  <div
                    className="position-absolute bg-primary-subtle text-primary border border-primary px-2 py-1 rounded small fw-bold"
                    style={{
                      top: `${((previewTemplate.layout_config?.student_name_english?.y ?? 70) / 210) * 100}%`,
                      left: "15%",
                      right: "15%",
                    }}
                  >
                    [Student Official English Name]
                  </div>

                  {/* Course Title Placeholder */}
                  <div
                    className="position-absolute bg-warning-subtle text-warning-emphasis border border-warning px-2 py-0.5 rounded small"
                    style={{
                      top: `${((previewTemplate.layout_config?.course_title?.y ?? 114) / 210) * 100}%`,
                      left: "20%",
                      right: "20%",
                    }}
                  >
                    [Course Title]
                  </div>

                  {/* Round Placeholder */}
                  <div
                    className="position-absolute text-muted small"
                    style={{
                      top: `${((previewTemplate.layout_config?.round_title?.y ?? 126) / 210) * 100}%`,
                      left: "20%",
                      right: "20%",
                    }}
                  >
                    [Round Title & Year]
                  </div>

                  {/* Serial & Date Placeholders */}
                  <div
                    className="position-absolute text-start small text-muted"
                    style={{
                      top: `${((previewTemplate.layout_config?.certificate_number?.y ?? 174) / 210) * 100}%`,
                      left: "8%",
                    }}
                  >
                    <div>Serial: ACAD-2026-XXXX</div>
                    <div>Date: 2026-11-23</div>
                  </div>

                  {/* QR Code Placeholder */}
                  <div
                    className="position-absolute border border-dark rounded d-flex align-items-center justify-content-center bg-white"
                    style={{
                      top: `${((previewTemplate.layout_config?.qr_code?.y ?? 146) / 210) * 100}%`,
                      right: `${100 - ((previewTemplate.layout_config?.qr_code?.x ?? 236) / 297) * 100}%`,
                      width: "48px",
                      height: "48px",
                    }}
                  >
                    <i className="fa-solid fa-qrcode fs-4"></i>
                  </div>
                </div>
              </div>

              <div className="modal-footer p-3 bg-light">
                <button
                  type="button"
                  className="btn btn-outline-secondary rounded-pill px-4 small"
                  onClick={() => setPreviewTemplate(null)}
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
