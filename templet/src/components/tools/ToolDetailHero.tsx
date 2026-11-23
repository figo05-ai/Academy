import Link from "next/link";
import { ToolItem } from "@/data/tools";

interface ToolDetailHeroProps {
  tool: ToolItem;
}

export default function ToolDetailHero({ tool }: ToolDetailHeroProps) {
  return (
    <section className="tool-detail-hero py-4 py-lg-5" dir="rtl">
      <div className="container">
        <div className="row align-items-center">
          <div className="col-lg-10 mx-auto text-center">
            {/* Breadcrumb */}
            <nav aria-label="مسار التنقل" className="tools-breadcrumb-nav mb-3">
              <ol className="breadcrumb justify-content-center mb-0">
                <li className="breadcrumb-item">
                  <Link href="/" className="tools-breadcrumb-link">
                    الرئيسية
                  </Link>
                </li>
                <li className="breadcrumb-item">
                  <Link href="/tools" className="tools-breadcrumb-link">
                    الأدوات
                  </Link>
                </li>
                <li className="breadcrumb-item active" aria-current="page">
                  {tool.title}
                </li>
              </ol>
            </nav>

            {/* Official Brand Badge & Software Category */}
            <div className="tools-brand-tag mb-3 d-inline-flex flex-wrap justify-content-center align-items-center gap-1 gap-sm-2 text-center">
              <span className="tools-brand-dot" aria-hidden="true"></span>
              <span>{tool.badge}</span>
              <span className="tools-brand-divider d-none d-sm-inline" aria-hidden="true">•</span>
              <span className="tools-brand-sub d-block d-sm-inline w-100 w-sm-auto">المكتب الفني لأعمال اللاندسكيب</span>
            </div>

            {/* Tool Icon & Titles */}
            <div className="d-flex flex-column align-items-center mb-3">
              <div
                className="tool-detail-icon-wrap mb-3 d-inline-flex align-items-center justify-content-center"
                style={{
                  backgroundColor: tool.iconBg,
                  color: tool.iconColor,
                }}
                aria-hidden="true"
              >
                {tool.id === "autocad" && (
                  <svg
                    width="36"
                    height="36"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <polygon points="12 2 2 22 8.5 22 10.5 17 13.5 17 15.5 22 22 22 12 2" />
                    <line x1="10.5" y1="17" x2="13.5" y2="17" />
                  </svg>
                )}
                {tool.id === "sketchup" && (
                  <svg
                    width="36"
                    height="36"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z" />
                    <polyline points="3.27 6.96 12 12.01 20.73 6.96" />
                    <line x1="12" y1="22.08" x2="12" y2="12" />
                  </svg>
                )}
                {tool.id === "3dsmax" && (
                  <svg
                    width="36"
                    height="36"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <rect x="2" y="7" width="20" height="14" rx="2" ry="2" />
                    <path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16" />
                    <line x1="12" y1="11" x2="12" y2="17" />
                  </svg>
                )}
              </div>

              <div className="d-flex align-items-center justify-content-center gap-2 mb-2">
                <h1 className="tool-detail-title mb-0">{tool.title}</h1>
                <span className="tool-version-pill fs-6">{tool.version}</span>
              </div>
              <h2 className="tool-detail-subtitle mb-0">{tool.subtitle}</h2>
            </div>

            {/* Description */}
            <p className="tool-detail-lead mx-auto mb-4 text-center">
              {tool.detailedDescription}
            </p>

            {/* Quick Hero Download & Explore Action */}
            <div className="d-flex flex-wrap align-items-center justify-content-center gap-3">
              <a
                href={tool.downloadUrl}
                download={tool.fileName}
                className="tool-action-btn tool-detail-hero-btn"
                title={`تحميل ${tool.title} الآن`}
              >
                <i className="fas fa-download tool-btn-icon" aria-hidden="true"></i>
                <span className="fw-bold">{tool.ctaText}</span>
                <span className="tool-btn-sub">({tool.fileName.endsWith('.exe') ? 'EXE' : 'RBZ'})</span>
              </a>
              <Link href="/signin" className="activation-contact-btn tool-detail-hero-btn">
                <i className="fas fa-user-circle ms-2" aria-hidden="true"></i>
                <span>تسجيل الدخول للترخيص</span>
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
