"use client";

import Image from "next/image";
import Link from "next/link";
import { trainingPageData } from "@/data/training";
import { recordInstructorReferrer } from "@/components/instructors/navigation";
import { useScrollReveal } from "@/hooks/useScrollReveal";
import DynamicProgramCourses from "./DynamicProgramCourses";

export default function LandscapeCourses() {
  const { landscapeCourses } = trainingPageData;
  const { ref: headerRef, isRevealed: headerRevealed } = useScrollReveal<HTMLDivElement>({
    sectionId: landscapeCourses.id,
  });
  return (
    <section id={landscapeCourses.id} className="training-section-block bg-light-surface" dir="rtl">
      <div className="container">
        {/* Section Header */}
        <div
          ref={headerRef}
          className={`section-header-wrap text-center mb-5 motion-reveal-up ${
            headerRevealed ? "is_revealed" : ""
          }`}
        >
          <span className="section-eyebrow-badge">{landscapeCourses.eyebrow}</span>
          <h2 className="section-main-heading">{landscapeCourses.heading}</h2>
          <p className="section-lead-text mx-auto">{landscapeCourses.description}</p>
        </div>

        {/* Feature Spotlight Card: Instructors & Track Overview */}
        <div
          className={`landscape-spotlight-card mb-5 p-4 p-lg-5 rounded-4 shadow-sm motion-reveal-up motion-card-hover ${
            headerRevealed ? "is_revealed" : ""
          }`}
          style={{
            transitionDelay: headerRevealed ? "80ms" : "0ms",
          }}
        >
          <div className="row align-items-center g-4">
            {/* Instructors Portraits & Bios (George & Mayada) */}
            <div className="col-lg-5 col-md-12">
              <div className="landscape-instructors-box p-3 p-lg-4 rounded-3 text-center">
                <span className="text-muted small fw-bold d-block mb-3">المحاضرون والمدربون بالمسار</span>
                <div className="row g-3 justify-content-center">
                  {/* Instructor 1: George Alexander */}
                  <div className="col-6">
                    <div className="landscape-instructor-item text-center">
                      <Link
                        href="/instructors/george-alexander"
                        className="landscape-instructor-spotlight-link d-block"
                        onClick={recordInstructorReferrer}
                        aria-label="الملف التعريفي لم. جورج ألكسندر"
                      >
                        <div className="landscape-instructor-img-wrap mb-2 mx-auto">
                          <Image
                            src={landscapeCourses.instructors[0].image}
                            alt={landscapeCourses.instructors[0].name}
                            width={110}
                            height={110}
                            className="landscape-instructor-img rounded-circle"
                          />
                        </div>
                        <h3 className="landscape-instructor-name h6 mb-1 fw-bold">
                          {landscapeCourses.instructors[0].name}
                        </h3>
                      </Link>
                      <span className="landscape-instructor-role text-muted small d-block mb-1">
                        {landscapeCourses.instructors[0].title}
                      </span>
                      <span className="landscape-instructor-catalog-role bg-soft-emerald" dir="ltr">
                        {landscapeCourses.instructors[0].catalogRole}
                      </span>
                    </div>
                  </div>

                  {/* Instructor 2: Mayada Ibrahim */}
                  <div className="col-6">
                    <div className="landscape-instructor-item text-center">
                      <Link
                        href="/instructors/miada-ibrahim"
                        className="landscape-instructor-spotlight-link d-block"
                        onClick={recordInstructorReferrer}
                        aria-label="الملف التعريفي لم. ميادة إبراهيم"
                      >
                        <div className="landscape-instructor-img-wrap mb-2 mx-auto">
                          <Image
                            src={landscapeCourses.instructors[1].image}
                            alt={landscapeCourses.instructors[1].name}
                            width={110}
                            height={110}
                            className="landscape-instructor-img rounded-circle"
                          />
                        </div>
                        <h3 className="landscape-instructor-name h6 mb-1 fw-bold">
                          {landscapeCourses.instructors[1].name}
                        </h3>
                      </Link>
                      <span className="landscape-instructor-role text-muted small d-block mb-1">
                        {landscapeCourses.instructors[1].title}
                      </span>
                      <span className="landscape-instructor-catalog-role bg-soft-emerald" dir="ltr">
                        {landscapeCourses.instructors[1].catalogRole}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Overview & Key Badges */}
            <div className="col-lg-7 col-md-12">
              <div className="tod-badges-row d-flex flex-wrap gap-2 mb-3">
                <span className="badge-live-recorded d-inline-flex align-items-center">
                  <span>{landscapeCourses.deliveryBadge}</span>
                  <i className="fas fa-video me-2" aria-hidden="true"></i>
                </span>
                <span className="badge-emerald-pill d-inline-flex align-items-center">
                  <span>{landscapeCourses.statsBadge}</span>
                  <i className="fas fa-users-viewfinder me-2 text-emerald" aria-hidden="true"></i>
                </span>
                <span className="badge-emerald-pill d-inline-flex align-items-center">
                  <span>8 برامج متخصصة (2D &amp; 3D)</span>
                  <i className="fas fa-cubes me-2 text-emerald" aria-hidden="true"></i>
                </span>
              </div>

              <p className="tod-overview-text mb-4 leading-relaxed">
                {landscapeCourses.overview}
              </p>

              <div className="tod-cta-box d-flex flex-wrap align-items-center gap-3">
                <a
                  href={`https://wa.me/201021481109?text=${encodeURIComponent(
                    "مرحباً المكتب الفني لأعمال اللآندسكيب، أود الاستفسار والتسجيل في برامج تصميم اللآندسكيب مع م. جورج ألكسندر وم. ميادة إبراهيم"
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-emerald-landscape px-4 py-2 d-inline-flex align-items-center gap-2"
                >
                  <span>استفسر أو احجز مقعدك في برامج اللآندسكيب</span>
                  <i className="fab fa-whatsapp" aria-hidden="true"></i>
                </a>
                <span className="tod-guarantee-note text-muted small d-inline-flex align-items-center">
                  <span>تطبيق عملي شامل من الاسكتش اليدوي حتى الرندر</span>
                  <i className="fas fa-check-double text-success me-2" aria-hidden="true"></i>
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Courses now come from the academy catalogue managed in the admin panel */}
        <div className="tod-curriculum-notice mb-4 text-center">
          <span className="badge-curriculum-pill d-inline-flex align-items-center mb-2">
            <span>{landscapeCourses.curriculumNotice}</span>
            <i className="fas fa-layer-group me-2" aria-hidden="true"></i>
          </span>
        </div>

        <DynamicProgramCourses program="landscape_design" />
      </div>
    </section>
  );
}
