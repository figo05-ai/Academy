"use client";

import { aboutCompanyData } from "@/data/about";
import { useScrollReveal } from "@/hooks/useScrollReveal";

export default function AboutMission() {
  const { mission } = aboutCompanyData;
  const { ref, isRevealed } = useScrollReveal<HTMLElement>({
    sectionId: mission.id,
  });

  return (
    <section
      id={mission.id}
      ref={ref}
      className="about-section about-mission-section"
      dir="rtl"
    >
      <div className="container">
        <div
          className={`row justify-content-center mb-4 motion-reveal-up ${
            isRevealed ? "is_revealed" : ""
          }`}
        >
          <div className="col-lg-8 text-center">
            <span className="about-section-badge mb-2 d-inline-block">رسالة التطوير والتمكين</span>
            <h2 className="about-section-title">{mission.heading}</h2>
          </div>
        </div>

        {/* Opening Belief Statement */}
        <div className="row justify-content-center mb-5">
          <div className="col-lg-10">
            <div
              className={`about-mission-quote-card text-center p-4 p-md-5 motion-reveal-up motion-card-hover ${
                isRevealed ? "is_revealed" : ""
              }`}
              style={{
                transitionDelay: isRevealed ? "70ms" : "0ms",
              }}
            >
              <div className="about-quote-icon mb-3" aria-hidden="true">
                <i className="fas fa-quote-right"></i>
              </div>
              <p className="about-mission-quote-text mb-0">
                {mission.openingStatement}
              </p>
            </div>
          </div>
        </div>

        {/* Primary Mission Statement */}
        <div className="row justify-content-center mb-5">
          <div className="col-lg-10">
            <div
              className={`about-primary-mission-banner d-flex align-items-center gap-3 p-4 motion-reveal-up motion-card-hover ${
                isRevealed ? "is_revealed" : ""
              }`}
              style={{
                transitionDelay: isRevealed ? "140ms" : "0ms",
              }}
            >
              <div className="about-primary-mission-icon" aria-hidden="true">
                <i className="fas fa-compass"></i>
              </div>
              <div>
                <span className="about-primary-mission-label d-block mb-1">الغاية الأساسية:</span>
                <h3 className="about-primary-mission-heading mb-0">{mission.primaryMission}</h3>
              </div>
            </div>
          </div>
        </div>

        {/* Two Public Service Pillars with short stagger */}
        <div className="row g-4 justify-content-center">
          {mission.pillars.map((pillar, idx) => (
            <div key={pillar.id} className="col-md-6 col-lg-5">
              <div
                className={`about-pillar-card p-4 h-100 d-flex flex-column motion-reveal-up motion-card-hover ${
                  isRevealed ? "is_revealed" : ""
                }`}
                style={{
                  transitionDelay: isRevealed ? `${210 + idx * 70}ms` : "0ms",
                }}
              >
                <div className="d-flex align-items-center gap-3 mb-3">
                  <div className="about-pillar-icon" aria-hidden="true">
                    <i className={`fas ${pillar.icon}`}></i>
                  </div>
                  <div>
                    <span className="about-pillar-num">الركيزة 0{idx + 1}</span>
                    <h3 className="about-pillar-title mb-0">{pillar.title}</h3>
                  </div>
                </div>
                <p className="about-pillar-text mb-0 flex-grow-1">
                  {pillar.text}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
