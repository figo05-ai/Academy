import Link from "next/link";
import { engineeringToolsData, ToolItem } from "@/data/tools";

export default function ToolCardsSection() {
  return (
    <section className="tools-cards-section pt-2 pb-5" dir="rtl">
      <div className="container">
        {/* Exactly Three Tool Cards in 1 Row on Desktop, 2 on Tablet, 1 on Mobile */}
        <div className="row g-4 justify-content-center">
          {engineeringToolsData.map((tool: ToolItem, index: number) => {
            return (
              <div
                key={tool.id}
                id={tool.anchorId}
                className="col-lg-4 col-md-6 col-12 d-flex"
                style={{ scrollMarginTop: "120px" }}
              >
                <article
                  className="tool-card d-flex flex-column w-100"
                  style={{ animationDelay: `${index * 70}ms` }}
                >
                  {/* Card Header & Software Badge */}
                  <div className="tool-card-top d-flex justify-content-between align-items-center mb-3">
                    <Link
                      href={tool.href}
                      className="tool-icon-wrapper d-inline-flex align-items-center justify-content-center text-decoration-none"
                      style={{
                        backgroundColor: tool.iconBg,
                        color: tool.iconColor,
                      }}
                      title={`استكشف أداة ${tool.title}`}
                      aria-label={tool.title}
                    >
                      {tool.id === "autocad" && (
                        <svg
                          width="28"
                          height="28"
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
                          width="28"
                          height="28"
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
                          width="28"
                          height="28"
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
                    </Link>

                    <div className="d-flex flex-column align-items-end gap-1">
                      <span className="tool-badge">{tool.badge}</span>
                      <span className="tool-version-pill">{tool.version}</span>
                    </div>
                  </div>

                  {/* Title & Subtitle */}
                  <div className="tool-card-headings mb-3 text-start">
                    <h3 className="tool-title mb-1">
                      <Link href={tool.href} className="tool-title-link">
                        {tool.title}
                      </Link>
                    </h3>
                    <h4 className="tool-subtitle mb-0">{tool.subtitle}</h4>
                  </div>

                  {/* Short Description */}
                  <p className="tool-description mb-3 flex-grow-0 text-start">
                    {tool.description}
                  </p>

                  {/* Technical Metadata Spec Grid */}
                  <div className="tool-specs-grid mb-3">
                    <div className="tool-spec-item text-start">
                      <span className="tool-spec-label">الصيغة</span>
                      <strong className="tool-spec-val">{tool.fileType}</strong>
                    </div>
                    <div className="tool-spec-item text-start">
                      <span className="tool-spec-label">الحجم</span>
                      <strong className="tool-spec-val" dir="ltr">{tool.fileSize}</strong>
                    </div>
                    <div className="tool-spec-item tool-spec-full text-start">
                      <span className="tool-spec-label">التوافق</span>
                      <strong className="tool-spec-val" dir="ltr">{tool.compatibility}</strong>
                    </div>
                  </div>

                  {/* Key Features List */}
                  <div className="tool-features-list mb-3 text-start">
                    <span className="tool-features-title d-block mb-2">الوظائف المعتمدة:</span>
                    <ul className="list-unstyled mb-0 d-flex flex-column gap-2">
                      {tool.features.map((feat, fIdx) => (
                        <li key={fIdx} className="d-flex align-items-start gap-2 tool-feature-item">
                          <i className="fas fa-check-circle tool-check-icon mt-1" aria-hidden="true"></i>
                          <span>{feat}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  {/* Execution / Licensing Requirement Note */}
                  <div className="tool-license-note mb-4 mt-auto text-start">
                    <div className="d-flex align-items-start gap-2">
                      <i className="fas fa-info-circle tool-info-icon mt-1" aria-hidden="true"></i>
                      <div className="tool-note-text">
                        <p className="mb-1 text-muted small">{tool.instructions}</p>
                        <p className="mb-0 text-muted small fw-semibold">{tool.licenseRequirement}</p>
                      </div>
                    </div>
                  </div>

                  {/* Call to Actions: 1) Explore Tool (Individual Page) 2) Download Tool */}
                  <div className="tool-card-cta d-flex flex-column gap-2 mt-auto">
                    <Link
                      href={tool.href}
                      className="tool-explore-btn w-100 d-inline-flex align-items-center justify-content-center gap-2"
                      title={`استكشف أداة ${tool.title} بالتفصيل`}
                    >
                      <span className="fw-bold">استكشف الأداة</span>
                      <i className="fas fa-arrow-left tool-explore-icon" aria-hidden="true"></i>
                    </Link>
                    <a
                      href={tool.downloadUrl}
                      download={tool.fileName}
                      className="tool-action-btn w-100"
                      title={`${tool.ctaText} — ${tool.title}`}
                    >
                      <i className="fas fa-download tool-btn-icon" aria-hidden="true"></i>
                      <span className="fw-bold">{tool.ctaText}</span>
                      <span className="tool-btn-sub">({tool.fileName.endsWith('.exe') ? 'EXE' : 'RBZ'})</span>
                    </a>
                  </div>
                </article>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
