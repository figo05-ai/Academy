"use client";

import { aboutCompanyData } from "@/data/about";
import { useScrollReveal } from "@/hooks/useScrollReveal";

export default function AboutVision() {
  const { vision } = aboutCompanyData;
  const { ref, isRevealed } = useScrollReveal<HTMLElement>({
    sectionId: vision.id,
  });

  return (
    <section
      id={vision.id}
      ref={ref}
      className="about-section about-vision-section"
      dir="rtl"
    >
      <div className="container">
        <div className="row justify-content-center">
          <div className="col-lg-10 col-xl-9 text-center">
            {/* Visual 2030 Vision Target Pill */}
            <div
              className={`about-vision-badge mb-3 d-inline-flex align-items-center gap-2 motion-reveal-up ${
                isRevealed ? "is_revealed" : ""
              }`}
            >
              <span>الهدف الاستراتيجي — رؤية {vision.targetYear}</span>
              <i className="fas fa-bullseye text-lime" aria-hidden="true"></i>
            </div>

            <h2
              className={`about-vision-title mb-4 motion-reveal-up ${
                isRevealed ? "is_revealed" : ""
              }`}
              style={{
                transitionDelay: isRevealed ? "60ms" : "0ms",
              }}
            >
              {vision.heading}
            </h2>

            <div
              className={`about-vision-card mx-auto motion-reveal-up motion-card-hover ${
                isRevealed ? "is_revealed" : ""
              }`}
              style={{
                transitionDelay: isRevealed ? "120ms" : "0ms",
              }}
            >
              {/* Prominent 2030 Indicator with subtle entrance emphasis */}
              <div
                className={`about-vision-year-highlight mb-3 motion-fade-in ${
                  isRevealed ? "is_revealed" : ""
                }`}
                style={{
                  transitionDelay: isRevealed ? "180ms" : "0ms",
                }}
              >
                <span className="vision-year-number">{vision.targetYear}</span>
                <span className="vision-year-caption">نحو ريادة هندسة اللآندسكيب</span>
              </div>

              <blockquote
                className={`about-vision-quote mb-4 motion-fade-in ${
                  isRevealed ? "is_revealed" : ""
                }`}
                style={{
                  transitionDelay: isRevealed ? "220ms" : "0ms",
                }}
              >
                {vision.text}
              </blockquote>

              <p className="about-vision-note mb-0 d-inline-flex align-items-center gap-2">
                <span>{vision.note}</span>
                <i className="fas fa-info-circle text-muted" aria-hidden="true"></i>
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
