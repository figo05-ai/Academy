"use client";

import { aboutCompanyData } from "@/data/about";
import { useScrollReveal } from "@/hooks/useScrollReveal";

export default function AboutLegal() {
  const { legal } = aboutCompanyData;
  const { ref, isRevealed } = useScrollReveal<HTMLElement>({
    sectionId: legal.id,
  });

  return (
    <section
      id={legal.id}
      ref={ref}
      className="about-section about-legal-section"
      dir="rtl"
    >
      <div className="container">
        <div
          className={`row justify-content-center mb-4 motion-reveal-up ${
            isRevealed ? "is_revealed" : ""
          }`}
        >
          <div className="col-lg-8 text-center">
            <span className="about-section-badge mb-2 d-inline-block">الاعتماد والتوثيق</span>
            <h2 className="about-section-title mb-3">{legal.heading}</h2>
            <div className="about-legal-status-pill d-inline-flex align-items-center gap-2 px-3 py-2">
              <span className="fw-semibold">{legal.officialStatus}</span>
              <i className="fas fa-shield-halved text-success" aria-hidden="true"></i>
            </div>
          </div>
        </div>

        {/* Two Document Informational Cards (70ms stagger) */}
        <div className="row g-4 justify-content-center mt-2">
          {legal.documents.map((doc, idx) => (
            <div key={doc.id} className="col-md-6 col-lg-5">
              <div
                className={`about-legal-card p-4 p-lg-5 h-100 d-flex flex-column motion-reveal-up motion-card-hover ${
                  isRevealed ? "is_revealed" : ""
                }`}
                style={{
                  transitionDelay: isRevealed ? `${80 + idx * 70}ms` : "0ms",
                }}
              >
                <div className="d-flex justify-content-between align-items-start mb-4">
                  <div className="about-legal-icon" aria-hidden="true">
                    <i className={`fas ${doc.icon}`}></i>
                  </div>
                  <span className="about-legal-badge d-inline-flex align-items-center gap-1">
                    <span>{doc.badge}</span>
                    <i className="fas fa-check-circle text-success" aria-hidden="true"></i>
                  </span>
                </div>

                <h3 className="about-legal-card-title mb-3">{doc.title}</h3>
                <p className="about-legal-card-desc text-muted mb-4 flex-grow-1">
                  {doc.description}
                </p>

                <div className="about-legal-footer pt-3 border-top d-flex align-items-center justify-content-between">
                  <span className="text-muted small">الوضع القانوني:</span>
                  <span className="badge-legal-verified fw-semibold text-success">
                    معتمد رسمياً
                  </span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
