"use client";

import Image from "next/image";
import Link from "next/link";
import { trainingPageData } from "@/data/training";
import { recordInstructorReferrer } from "@/components/instructors/navigation";
import { useScrollReveal } from "@/hooks/useScrollReveal";
import DynamicProgramCourses from "./DynamicProgramCourses";

export default function IrrigationSection() {
  const { irrigationDiploma } = trainingPageData;
  const { ref: headerRef, isRevealed: headerRevealed } = useScrollReveal<HTMLDivElement>({
    sectionId: irrigationDiploma.id,
  });
  return (
    <section id={irrigationDiploma.id} className="training-section-block bg-light-surface" dir="rtl">
      <div className="container">
        {/* Section Header */}
        <div
          ref={headerRef}
          className={`section-header-wrap text-center mb-5 motion-reveal-up ${
            headerRevealed ? "is_revealed" : ""
          }`}
        >
          <span className="section-eyebrow-badge">{irrigationDiploma.eyebrow}</span>
          <h2 className="section-main-heading">{irrigationDiploma.heading}</h2>
          <p className="section-lead-text mx-auto">{irrigationDiploma.subtitle}</p>
        </div>

        {/* Feature Spotlight Card */}
        <div
          className={`irrigation-spotlight-card mb-5 p-4 p-lg-5 rounded-4 shadow-sm motion-reveal-up motion-card-hover ${
            headerRevealed ? "is_revealed" : ""
          }`}
          style={{
            transitionDelay: headerRevealed ? "80ms" : "0ms",
          }}
        >
          <div className="row align-items-center g-4">
            {/* Instructor Portrait & Bio */}
            <div className="col-lg-4 col-md-5 text-center text-md-end">
              <div className="tod-instructor-box p-3 rounded-3 text-center">
                <Link
                  href="/instructors/khedr-shaarawy"
                  className="tod-instructor-spotlight-link d-block"
                  onClick={recordInstructorReferrer}
                  aria-label="الملف التعريفي لم. خضر شعراوي"
                >
                  <div className="tod-instructor-img-wrap mb-3 mx-auto">
                    <Image
                      src={irrigationDiploma.instructor.image}
                      alt={irrigationDiploma.instructor.name}
                      width={220}
                      height={220}
                      className="tod-instructor-img rounded-circle"
                    />
                  </div>
                  <h3 className="tod-instructor-name h5 mb-1">
                    {irrigationDiploma.instructor.name}
                  </h3>
                </Link>
                <span className="tod-instructor-role text-muted small d-block mb-1">
                  {irrigationDiploma.instructor.title}
                </span>
                <span className="tod-instructor-catalog-role bg-soft-teal" dir="ltr">
                  {irrigationDiploma.instructor.catalogRole}
                </span>
              </div>
            </div>

            {/* Overview & Key Badges */}
            <div className="col-lg-8 col-md-7">
              <div className="tod-badges-row d-flex flex-wrap gap-2 mb-3">
                <span className="badge-live-only d-inline-flex align-items-center">
                  <span>{irrigationDiploma.deliveryBadge}</span>
                  <span className="live-dot me-2" aria-hidden="true"></span>
                </span>
                <span className="badge-teal-pill d-inline-flex align-items-center">
                  <span>{irrigationDiploma.statsBadge}</span>
                  <i className="fas fa-users-viewfinder me-2 text-teal" aria-hidden="true"></i>
                </span>
                <span className="badge-teal-pill d-inline-flex align-items-center">
                  <span>مستويا الأساسيات والاحترافية</span>
                  <i className="fas fa-droplet me-2 text-teal" aria-hidden="true"></i>
                </span>
              </div>

              <p className="tod-overview-text mb-4 leading-relaxed">
                {irrigationDiploma.overview}
              </p>

              <div className="tod-cta-box d-flex flex-wrap align-items-center gap-3">
                <a
                  href={`https://wa.me/201021481109?text=${encodeURIComponent(
                    "مرحباً المكتب الفني لأعمال اللاندسكيب، أود الاستفسار والتسجيل في دبلومة تصميم شبكات الري مع م. خضر شعراوي"
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-teal-irrigation px-4 py-2 d-inline-flex align-items-center gap-2"
                >
                  <span>احجز مقعدك في دبلومة الري</span>
                  <i className="fab fa-whatsapp" aria-hidden="true"></i>
                </a>
                <span className="tod-guarantee-note text-muted small d-inline-flex align-items-center">
                  <span>تطبيقات هيدروليكية على مشاريع واقعية</span>
                  <i className="fas fa-check-double text-teal me-2" aria-hidden="true"></i>
                </span>
              </div>
            </div>
          </div>
        </div>

        <DynamicProgramCourses program="irrigation" />
      </div>
    </section>
  );
}
