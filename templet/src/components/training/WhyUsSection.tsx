"use client";

import { whyChooseUsData } from "@/data/whyChooseUs";
import { useScrollReveal } from "@/hooks/useScrollReveal";

export default function WhyUsSection() {
  const { ref, isRevealed } = useScrollReveal<HTMLElement>({
    sectionId: "why-us",
  });

  return (
    <section id="why-us" ref={ref} className="training-section-block" dir="rtl">
      <div className="container" dir="rtl">
        {/* Section Header (enters softly from the right) */}
        <div
          className={`section-header-wrap text-center mb-5 motion-reveal-right ${
            isRevealed ? "is_revealed" : ""
          }`}
        >
          <span className="section-eyebrow-badge">{whyChooseUsData.eyebrow}</span>
          <h2 className="section-main-heading">{whyChooseUsData.mainHeading}</h2>
          <p className="section-lead-text mx-auto">{whyChooseUsData.description}</p>
        </div>

        {/* 5 Advantages Cards Grid (70ms stagger) */}
        <div className="row g-4 justify-content-center">
          {whyChooseUsData.advantages.map((item, index) => (
            <div
              key={item.id}
              className={`col-lg-4 col-md-6 d-flex ${
                index >= 3 ? "col-xl-6 col-lg-6" : ""
              }`}
            >
              <div
                className={`why-us-advantage-card w-100 p-4 p-md-5 rounded-4 shadow-sm d-flex flex-column motion-reveal-up motion-card-hover ${
                  isRevealed ? "is_revealed" : ""
                }`}
                style={{
                  transitionDelay: isRevealed ? `${80 + index * 70}ms` : "0ms",
                }}
              >
                <div className="d-flex justify-content-between align-items-center mb-3">
                  <span className="advantage-num font-monospace">{item.number}</span>
                  <div className="advantage-icon-circle">
                    <i className="fas fa-award text-emerald" aria-hidden="true"></i>
                  </div>
                </div>

                <h3 className="advantage-title h5 mb-3 font-weight-bold">{item.title}</h3>

                <p className="advantage-desc text-muted mb-0 leading-relaxed flex-grow-1">
                  {item.description}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
