"use client";

import Image from "next/image";
import { aboutCompanyData } from "@/data/about";
import { useScrollReveal } from "@/hooks/useScrollReveal";

export default function AboutWhoWeAre() {
  const { whoWeAre } = aboutCompanyData;
  const { ref, isRevealed } = useScrollReveal<HTMLElement>({
    sectionId: whoWeAre.id,
  });

  return (
    <section
      id={whoWeAre.id}
      ref={ref}
      className="about-section about-who-we-are-section"
      dir="rtl"
    >
      <div className="container">
        <div className="row align-items-center g-4 g-lg-5">
          {/* Text Content Column */}
          <div className="col-lg-7 order-2 order-lg-1">
            <div className="about-content-block">
              <div
                className={`about-section-header mb-3 motion-reveal-up ${
                  isRevealed ? "is_revealed" : ""
                }`}
              >
                <span className="about-section-badge">نبذة عنا</span>
                <h2 className="about-section-title mt-2">{whoWeAre.heading}</h2>
              </div>

              <p
                className={`about-main-text mb-4 motion-reveal-right ${
                  isRevealed ? "is_revealed" : ""
                }`}
                style={{
                  transitionDelay: isRevealed ? "70ms" : "0ms",
                }}
              >
                {whoWeAre.text}
              </p>

              {/* Core Attributes */}
              <div className="about-features-list">
                <div
                  className={`about-feature-item d-flex align-items-start gap-3 mb-3 motion-reveal-up ${
                    isRevealed ? "is_revealed" : ""
                  }`}
                  style={{
                    transitionDelay: isRevealed ? "140ms" : "0ms",
                  }}
                >
                  <div className="about-feature-icon" aria-hidden="true">
                    <i className="fas fa-check"></i>
                  </div>
                  <div>
                    <h3 className="about-feature-title">تخصص رائد في اللاندسكيب</h3>
                    <p className="about-feature-desc mb-0">
                      خبرة متكاملة في هندسة اللاندسكيب وشبكات الري والأعمال الفنية للمشروعات.
                    </p>
                  </div>
                </div>

                <div
                  className={`about-feature-item d-flex align-items-start gap-3 mb-3 motion-reveal-up ${
                    isRevealed ? "is_revealed" : ""
                  }`}
                  style={{
                    transitionDelay: isRevealed ? "210ms" : "0ms",
                  }}
                >
                  <div className="about-feature-icon" aria-hidden="true">
                    <i className="fas fa-check"></i>
                  </div>
                  <div>
                    <h3 className="about-feature-title">تأهيل المهندسين والشركات</h3>
                    <p className="about-feature-desc mb-0">
                      برامج تدريبية متخصصة ترفع الكفاءة وتواكب متطلبات سوق العمل الهندسي.
                    </p>
                  </div>
                </div>

                <div
                  className={`about-feature-item d-flex align-items-start gap-3 motion-reveal-up ${
                    isRevealed ? "is_revealed" : ""
                  }`}
                  style={{
                    transitionDelay: isRevealed ? "280ms" : "0ms",
                  }}
                >
                  <div className="about-feature-icon" aria-hidden="true">
                    <i className="fas fa-check"></i>
                  </div>
                  <div>
                    <h3 className="about-feature-title">تصميم عن بُعد بأعلى جودة</h3>
                    <p className="about-feature-desc mb-0">
                      تقديم تصميمات ومخططات دقيقة لدعم الشركات والأفراد في تنفيذ مشروعاتهم.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Founder Portrait Column */}
          <div className="col-lg-5 order-1 order-lg-2">
            <div
              className={`about-founder-card motion-reveal-up motion-card-hover ${
                isRevealed ? "is_revealed" : ""
              }`}
              style={{
                transitionDelay: isRevealed ? "100ms" : "0ms",
              }}
            >
              <div className="about-founder-image-wrap">
                <Image
                  src={whoWeAre.founder.image}
                  alt={whoWeAre.founder.name}
                  width={460}
                  height={460}
                  className="about-founder-img"
                  priority
                />
              </div>
              <div className="about-founder-meta">
                <h3 className="about-founder-name mb-1">{whoWeAre.founder.name}</h3>
                <p className="about-founder-role mb-1">{whoWeAre.founder.title}</p>
                <span className="about-founder-company">{whoWeAre.founder.company}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
