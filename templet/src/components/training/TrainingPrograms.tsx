"use client";

import Link from "next/link";
import { trainingPageData } from "@/data/training";
import { recordInstructorReferrer } from "@/components/instructors/navigation";
import { useScrollReveal } from "@/hooks/useScrollReveal";

export default function TrainingPrograms() {
  const { programsOverview } = trainingPageData;
  const { ref, isRevealed } = useScrollReveal<HTMLElement>({
    sectionId: programsOverview.id,
  });

  return (
    <section
      id={programsOverview.id}
      ref={ref}
      className="training-section-block"
      dir="rtl"
    >
      <div className="container">
        {/* Section Header */}
        <div
          className={`section-header-wrap text-center mb-5 motion-reveal-up ${
            isRevealed ? "is_revealed" : ""
          }`}
        >
          <span className="section-eyebrow-badge">{programsOverview.eyebrow}</span>
          <h2 className="section-main-heading">{programsOverview.heading}</h2>
          <p className="section-lead-text mx-auto">{programsOverview.description}</p>
        </div>

        {/* 3 Programs Cards Grid (70ms stagger) */}
        <div className="row g-4">
          {programsOverview.programs.map((prog, idx) => (
            <div key={prog.id} className="col-lg-4 col-md-6 d-flex">
              <div
                className={`program-overview-card program-card-${prog.accent} w-100 d-flex flex-column motion-reveal-up motion-card-hover ${
                  isRevealed ? "is_revealed" : ""
                }`}
                style={{
                  transitionDelay: isRevealed ? `${80 + idx * 70}ms` : "0ms",
                }}
              >
                <div className="program-card-top d-flex justify-content-between align-items-center mb-3">
                  <div className="program-card-icon-wrap">
                    <i className={`fas ${prog.icon}`} aria-hidden="true"></i>
                  </div>
                  <span className="program-card-badge">{prog.badge}</span>
                </div>

                <h3 className="program-card-title mb-1">{prog.title}</h3>
                <span className="program-card-en-title text-muted mb-3 d-block" dir="ltr">
                  {prog.titleEn}
                </span>

                <p className="program-card-desc flex-grow-1">{prog.description}</p>

                <div className="program-card-meta mt-auto pt-3 border-top">
                  <div className="d-flex align-items-center justify-content-between mb-2">
                    <span className="meta-label d-inline-flex align-items-center">
                      <span>المحاضر</span>
                      <i className="fas fa-chalkboard-user text-primary mx-2" aria-hidden="true"></i>
                      <span>:</span>
                    </span>
                    <span className="meta-value font-weight-bold">
                      {prog.id === "landscape" ? (
                        <>
                          <Link
                            href="/instructors/george-alexander"
                            className="program-instructor-link"
                            onClick={recordInstructorReferrer}
                          >
                            م. جورج ألكسندر
                          </Link>
                          <span className="mx-1">&</span>
                          <Link
                            href="/instructors/miada-ibrahim"
                            className="program-instructor-link"
                            onClick={recordInstructorReferrer}
                          >
                            م. ميادة إبراهيم
                          </Link>
                        </>
                      ) : prog.id === "technical-office" ? (
                        <Link
                          href="/instructors/eslam-elshaer"
                          className="program-instructor-link"
                          onClick={recordInstructorReferrer}
                        >
                          م. إسلام الشاعر
                        </Link>
                      ) : prog.id === "volunteer" ? (
                        <span>فريق المكتب الفني</span>
                      ) : (
                        <Link
                          href="/instructors/khedr-shaarawy"
                          className="program-instructor-link"
                          onClick={recordInstructorReferrer}
                        >
                          م. خضر شعراوي
                        </Link>
                      )}
                    </span>
                  </div>
                  <div className="d-flex align-items-center justify-content-between mb-2">
                    <span className="meta-label d-inline-flex align-items-center">
                      <span>نظام الحضور</span>
                      <i className="fas fa-video text-success mx-2" aria-hidden="true"></i>
                      <span>:</span>
                    </span>
                    <span className="meta-value">{prog.mode}</span>
                  </div>
                  <div className="d-flex align-items-center justify-content-between mb-3">
                    <span className="meta-label d-inline-flex align-items-center">
                      <span>المشتركون</span>
                      <i className="fas fa-users-viewfinder text-primary mx-2" aria-hidden="true"></i>
                      <span>:</span>
                    </span>
                    <span className="meta-value fw-bold text-success">{prog.subscribers}</span>
                  </div>

                  <a href={prog.href} className="program-card-btn w-100">
                    <span>عرض تفاصيل ومحاور البرنامج</span>
                    <i className="fas fa-arrow-left me-2" aria-hidden="true"></i>
                  </a>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
