"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import type { TeamMember } from "@/data/instructors";

interface InstructorProfileHeroProps {
  instructor: TeamMember;
  courseCount: number;
}

export default function InstructorProfileHero({
  instructor,
  courseCount,
}: InstructorProfileHeroProps) {
  const [isRevealed, setIsRevealed] = useState(false);

  useEffect(() => {
    // Smooth reveal on mount
    const timer = setTimeout(() => {
      setIsRevealed(true);
    }, 60);
    return () => clearTimeout(timer);
  }, []);

  return (
    <section className="instructor-profile-hero" dir="rtl">
      <div className="container">
        <div className="row align-items-center g-4 g-lg-5">
          {/* Information Column (RIGHT in RTL on desktop) */}
          <div className="col-lg-7 col-12 order-2 order-lg-1">
            <div
              className={`instructor-info-card motion-reveal-right ${
                isRevealed ? "is_revealed" : ""
              }`}
            >
              {/* Eyebrow & Badges */}
              <div className="d-flex flex-wrap align-items-center gap-2 mb-3">
                <span className="instructor-eyebrow-pill d-inline-flex align-items-center">
                  <i className="fas fa-chalkboard-user me-2 text-emerald" aria-hidden="true"></i>
                  <span>فريق التدريب الهندسي</span>
                </span>
                <span className="instructor-role-badge">
                  {instructor.role}
                </span>
                <span className="instructor-catalog-badge" dir="ltr">
                  {instructor.catalogRole}
                </span>
              </div>

              {/* Names */}
              <h1 className="instructor-main-name mb-1">
                {instructor.name}
              </h1>
              <div className="instructor-en-name mb-4" dir="ltr">
                {instructor.englishName}
              </div>

              {/* Specialization Box */}
              <div className="instructor-spec-box p-3 p-md-4 rounded-3 mb-3">
                <div className="d-flex align-items-start">
                  <div className="spec-icon-wrap me-3">
                    <i className="fas fa-layer-group text-emerald" aria-hidden="true"></i>
                  </div>
                  <div>
                    <h2 className="spec-label h6 fw-bold mb-1 text-emerald-dark">المجال الهندسي والتخصص</h2>
                    <p className="spec-text mb-0 leading-relaxed text-secondary">{instructor.specialization}</p>
                  </div>
                </div>
              </div>

              {/* Verified Biography Box */}
              <div className="instructor-bio-box p-3 p-md-4 rounded-3 mb-4">
                <div className="d-flex align-items-start">
                  <div className="bio-icon-wrap me-3">
                    <i className="fas fa-certificate text-emerald" aria-hidden="true"></i>
                  </div>
                  <div>
                    <h2 className="bio-label h6 fw-bold mb-1 text-emerald-dark">نبذة مهنية معتمدة</h2>
                    <div className="bio-text mb-0 leading-relaxed text-secondary">
                      {instructor.bio.split(/\r?\n\s*\r?\n/).map((paragraph, index, paragraphs) => (
                        <p
                          key={index}
                          className={index === paragraphs.length - 1 ? "mb-0" : "mb-3"}
                        >
                          {paragraph}
                        </p>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              {/* Quick Metrics Bar */}
              <div className="instructor-metrics-bar d-flex flex-wrap gap-3 pt-3 border-top">
                <div className="metric-item d-flex align-items-center">
                  <i className="fas fa-building text-emerald me-2" aria-hidden="true"></i>
                  <span className="text-muted small">الجهة:</span>
                  <span className="fw-bold ms-1 small">المكتب الفني لأعمال اللآندسكيب</span>
                </div>
                <div className="metric-item d-flex align-items-center">
                  <i className="fas fa-book-bookmark text-emerald me-2" aria-hidden="true"></i>
                  <span className="text-muted small">الكورسات والبرامج:</span>
                  <span className="fw-bold ms-1 small">{courseCount} برامج تدريبية</span>
                </div>
                <div className="metric-item d-flex align-items-center">
                  <i className="fas fa-circle-check text-success me-2" aria-hidden="true"></i>
                  <span className="text-muted small">حالة التدريب:</span>
                  <span className="fw-bold ms-1 small text-success">متاح للتسجيل الحالي</span>
                </div>
              </div>
            </div>
          </div>

          {/* Portrait Column (LEFT in RTL on desktop) */}
          <div className="col-lg-5 col-12 order-1 order-lg-2">
            <div
              className={`instructor-portrait-card motion-reveal-up ${
                isRevealed ? "is_revealed" : ""
              }`}
            >
              <div className="instructor-portrait-frame">
                <Image
                  src={instructor.image}
                  alt={instructor.name}
                  width={500}
                  height={500}
                  priority
                  className="instructor-portrait-image"
                />
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
