import Link from "next/link";
import { ToolItem } from "@/data/tools";

interface ToolDetailContentProps {
  tool: ToolItem;
}

export default function ToolDetailContent({ tool }: ToolDetailContentProps) {
  return (
    <section className="tool-detail-body py-5" dir="rtl">
      <div className="container">
        <div className="row g-4">
          {/* Main Content Column (Right in RTL) */}
          <div className="col-lg-8">
            {/* 1. Core Verified Features */}
            <div className="tool-detail-card mb-4 p-4 p-md-5">
              <div className="d-flex align-items-center gap-3 mb-4 border-bottom pb-3">
                <div
                  className="tool-detail-section-icon"
                  style={{ backgroundColor: tool.iconBg, color: tool.iconColor }}
                  aria-hidden="true"
                >
                  <i className="fas fa-layer-group"></i>
                </div>
                <div>
                  <h3 className="h4 fw-bold mb-1 text-forest">المميزات والقدرات الهندسية</h3>
                  <p className="text-muted small mb-0">
                    أبرز الوظائف المؤتمتة المعتمدة في إصدار {tool.version}
                  </p>
                </div>
              </div>

              <div className="tool-features-grid">
                {tool.features.map((feature, idx) => (
                  <div key={idx} className="tool-feature-item d-flex align-items-start gap-3">
                    <div className="tool-feature-check" aria-hidden="true">
                      <i className="fas fa-check"></i>
                    </div>
                    <span className="tool-feature-text">{feature}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* 2. Installation Instructions (Numbered Steps) */}
            <div className="tool-detail-card mb-4 p-4 p-md-5">
              <div className="d-flex align-items-center gap-3 mb-4 border-bottom pb-3">
                <div
                  className="tool-detail-section-icon"
                  style={{ backgroundColor: "rgba(21, 74, 48, 0.1)", color: "#154a30" }}
                  aria-hidden="true"
                >
                  <i className="fas fa-laptop-code"></i>
                </div>
                <div>
                  <h3 className="h4 fw-bold mb-1 text-forest">دليل وخطوات التثبيت والتشغيل</h3>
                  <p className="text-muted small mb-0">
                    إرشادات التشغيل والتكامل المباشر مع برنامج التصميم
                  </p>
                </div>
              </div>

              <div className="tool-install-steps">
                {tool.installationSteps.map((step) => (
                  <div key={step.step} className="tool-install-step-card d-flex gap-3 mb-3">
                    <div className="tool-step-number" aria-hidden="true">
                      {step.step}
                    </div>
                    <div className="tool-step-content flex-grow-1">
                      <h4 className="h6 fw-bold mb-1 text-forest">{step.title}</h4>
                      <p className="text-secondary small mb-0">{step.description}</p>
                    </div>
                  </div>
                ))}
              </div>

              <div className="tool-instructions-note mt-3 p-3 rounded-3 d-flex align-items-center gap-2">
                <i className="fas fa-info-circle text-primary" aria-hidden="true"></i>
                <span className="small text-muted">{tool.instructions}</span>
              </div>
            </div>

            {/* 3. Licensing & Authentication Guide */}
            <div className="tool-detail-card mb-4 p-4 p-md-5">
              <div className="d-flex align-items-center gap-3 mb-4 border-bottom pb-3">
                <div
                  className="tool-detail-section-icon"
                  style={{ backgroundColor: "rgba(245, 158, 11, 0.12)", color: "#b45309" }}
                  aria-hidden="true"
                >
                  <i className="fas fa-shield-alt"></i>
                </div>
                <div>
                  <h3 className="h4 fw-bold mb-1 text-forest">شروط وتفعيل الترخيص</h3>
                  <p className="text-muted small mb-0">
                    سياسة الاستخدام وحماية التراخيص المستقلة لكل منتج
                  </p>
                </div>
              </div>

              <div className="tool-license-highlight mb-4 p-3 rounded-3">
                <div className="d-flex align-items-start gap-2">
                  <i className="fas fa-key text-warning mt-1" aria-hidden="true"></i>
                  <div>
                    <strong className="d-block text-dark mb-1">متطلبات الترخيص:</strong>
                    <span className="small text-secondary">{tool.licenseRequirement}</span>
                  </div>
                </div>
              </div>

              <ul className="tool-license-guide-list list-unstyled mb-4">
                {tool.licensingGuide.map((item, idx) => (
                  <li key={idx} className="d-flex align-items-start gap-2 mb-2 text-secondary small">
                    <i className="fas fa-circle-dot text-mint mt-1" style={{ fontSize: "10px" }} aria-hidden="true"></i>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>

              <div className="tool-license-action-box d-flex flex-wrap align-items-center justify-content-between gap-3 p-3 rounded-3">
                <div className="small">
                  <span className="fw-bold d-block text-forest">هل تواجه مشكلة في تفعيل الرخصة؟</span>
                  <span className="text-muted">تواصل مع إدارة الأكاديمية أو سجّل دخولك لتفويض جهازك</span>
                </div>
                <div className="d-flex align-items-center gap-2">
                  <Link href="/signin" className="activation-signin-btn">
                    <i className="fas fa-sign-in-alt ms-1" aria-hidden="true"></i>
                    تسجيل الدخول
                  </Link>
                  <Link href="/contact" className="activation-contact-btn">
                    <i className="fas fa-headset ms-1" aria-hidden="true"></i>
                    طلب المساعدة
                  </Link>
                </div>
              </div>
            </div>
          </div>

          {/* Sidebar / Specifications Column (Left in RTL) */}
          <div className="col-lg-4">
            <div className="tool-detail-sidebar position-sticky" style={{ top: "100px" }}>
              {/* Primary Download Card */}
              <div className="tool-detail-card p-4 mb-4 text-center">
                <div
                  className="tool-download-badge mx-auto mb-3"
                  style={{ backgroundColor: tool.iconBg, color: tool.iconColor }}
                  aria-hidden="true"
                >
                  <i className="fas fa-box-open fs-3"></i>
                </div>
                <h3 className="h5 fw-bold text-forest mb-1 text-break" style={{ wordBreak: "break-all" }}>
                  {tool.fileName}
                </h3>
                <span className="badge bg-light text-dark border px-3 py-1 mb-3">
                  {tool.fileSize} • {tool.version}
                </span>

                <div className="d-grid gap-2 mb-3">
                  <a
                    href={tool.downloadUrl}
                    download={tool.fileName}
                    className="tool-action-btn w-100 justify-content-center"
                    title={`تحميل ${tool.title}`}
                  >
                    <i className="fas fa-download tool-btn-icon" aria-hidden="true"></i>
                    <span>{tool.ctaText}</span>
                  </a>
                </div>

                <div className="tool-verified-tag d-inline-flex align-items-center gap-2 small text-muted">
                  <i className="fas fa-shield-check text-success" aria-hidden="true"></i>
                  <span>حزمة برمجية رسمية وموثقة</span>
                </div>
              </div>

              {/* Technical Specifications */}
              <div className="tool-detail-card p-4 mb-4">
                <h4 className="h6 fw-bold text-forest mb-3 border-bottom pb-2">
                  المواصفات الفنية والمتطلبات
                </h4>
                <div className="tool-specs-list">
                  {tool.specs.map((spec, idx) => (
                    <div
                      key={idx}
                      className="tool-spec-row d-flex justify-content-between align-items-center py-2 border-bottom border-light"
                    >
                      <span className="tool-spec-label text-muted small">{spec.label}</span>
                      <span
                        className="tool-spec-value fw-semibold small text-dark"
                        dir={spec.dir || "rtl"}
                      >
                        {spec.value}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Navigation Back Link */}
              <div className="text-center">
                <Link
                  href="/tools"
                  className="tool-back-link d-inline-flex align-items-center justify-content-center gap-2 w-100 py-2"
                >
                  <i className="fas fa-th-large" aria-hidden="true"></i>
                  <span>استعراض كافة الأدوات الهندسية</span>
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
