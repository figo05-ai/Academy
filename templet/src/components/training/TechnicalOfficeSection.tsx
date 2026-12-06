"use client";

import Image from "next/image";
import Link from "next/link";
import { trainingPageData } from "@/data/training";
import { recordInstructorReferrer } from "@/components/instructors/navigation";
import { useScrollReveal } from "@/hooks/useScrollReveal";
import DynamicProgramCourses from "./DynamicProgramCourses";

export default function TechnicalOfficeSection() {
  const { technicalOfficeDiploma } = trainingPageData;
  const { ref: headerRef, isRevealed: headerRevealed } = useScrollReveal<HTMLDivElement>({
    sectionId: technicalOfficeDiploma.id,
  });
  const { ref: curriculumRef, isRevealed: curriculumRevealed } = useScrollReveal<HTMLDivElement>({
    sectionId: technicalOfficeDiploma.id,
  });

  return (
    <section id={technicalOfficeDiploma.id} className="training-section-block" dir="rtl">
      <div className="container">
        {/* Section Header */}
        <div
          ref={headerRef}
          className={`section-header-wrap text-center mb-5 motion-reveal-up ${
            headerRevealed ? "is_revealed" : ""
          }`}
        >
          <span className="section-eyebrow-badge">{technicalOfficeDiploma.eyebrow}</span>
          <h2 className="section-main-heading">{technicalOfficeDiploma.heading}</h2>
          <p className="section-lead-text mx-auto">{technicalOfficeDiploma.subtitle}</p>
        </div>

        {/* Feature Spotlight Card */}
        <div
          className={`tod-spotlight-card mb-5 p-4 p-lg-5 rounded-4 shadow-sm motion-reveal-up motion-card-hover ${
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
                  href="/instructors/eslam-elshaer"
                  className="tod-instructor-spotlight-link d-block"
                  onClick={recordInstructorReferrer}
                  aria-label="الملف التعريفي لم. إسلام الشاعر"
                >
                  <div className="tod-instructor-img-wrap mb-3 mx-auto">
                    <Image
                      src={technicalOfficeDiploma.instructor.image}
                      alt={technicalOfficeDiploma.instructor.name}
                      width={220}
                      height={220}
                      className="tod-instructor-img rounded-circle"
                    />
                  </div>
                  <h3 className="tod-instructor-name h5 mb-1">
                    {technicalOfficeDiploma.instructor.name}
                  </h3>
                </Link>
                <span className="tod-instructor-role text-muted small d-block mb-1">
                  {technicalOfficeDiploma.instructor.title}
                </span>
                <span className="tod-instructor-catalog-role bg-soft-primary" dir="ltr">
                  {technicalOfficeDiploma.instructor.catalogRole}
                </span>
              </div>
            </div>

            {/* Overview & Key Badges */}
            <div className="col-lg-8 col-md-7">
              <div className="tod-badges-row d-flex flex-wrap gap-2 mb-3">
                <span className="badge-live-only d-inline-flex align-items-center">
                  <span>{technicalOfficeDiploma.deliveryBadge}</span>
                  <span className="live-dot me-2" aria-hidden="true"></span>
                </span>
                <span className="badge-stat-pill d-inline-flex align-items-center">
                  <span>{technicalOfficeDiploma.statsBadge}</span>
                  <i className="fas fa-users-viewfinder me-2 text-primary" aria-hidden="true"></i>
                </span>
                <span className="badge-curriculum-pill d-inline-flex align-items-center">
                  <span>تطبيق عملي شامل الري والزراعة</span>
                  <i className="fas fa-layer-group me-2 text-success" aria-hidden="true"></i>
                </span>
              </div>

              <p className="tod-overview-text mb-4 leading-relaxed">
                {technicalOfficeDiploma.overview}
              </p>

              <div className="tod-cta-box d-flex flex-wrap align-items-center gap-3">
                <a
                  href={`https://wa.me/201021481109?text=${encodeURIComponent(
                    "مرحباً المكتب الفني لأعمال اللآندسكيب، أود الاستفسار والتسجيل في دبلومة المكتب الفني الشاملة (TOD) مع م. إسلام الشاعر"
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-primary-tod px-4 py-2 d-inline-flex align-items-center gap-2"
                >
                  <span>احجز مقعدك في الدفعة القادمة</span>
                  <i className="fab fa-whatsapp" aria-hidden="true"></i>
                </a>
                <span className="tod-guarantee-note text-muted small d-inline-flex align-items-center">
                  <span>متابعة وتطبيق عملي مستمر بعد المحاضرات</span>
                  <i className="fas fa-shield-halved text-success me-2" aria-hidden="true"></i>
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* The 8 Curriculum Blocks Title */}
        <div
          ref={curriculumRef}
          className={`curriculum-intro-header mb-4 text-center motion-reveal-up ${
            curriculumRevealed ? "is_revealed" : ""
          }`}
        >
          <h3 className="h4 font-weight-bold mb-2">المحاور الثمانية الرئيسية للدبلومة الشاملة</h3>
          <p className="text-muted small mb-0">{technicalOfficeDiploma.curriculumNotice}</p>
        </div>

        {/* 8 Curriculum Cards Grid (in small groups of 4 with 70ms stagger) */}
        <div className="row g-4">
          {technicalOfficeDiploma.curriculum.map((item, idx) => (
            <div key={item.id} className="col-lg-3 col-md-6 d-flex">
              <div
                className={`tod-curriculum-card w-100 p-4 rounded-3 d-flex flex-column motion-reveal-up motion-card-hover ${
                  curriculumRevealed ? "is_revealed" : ""
                }`}
                style={{
                  transitionDelay: curriculumRevealed ? `${(idx % 4) * 70}ms` : "0ms",
                }}
              >
                <div className="d-flex justify-content-between align-items-center mb-3">
                  <span className="tod-curriculum-number font-monospace">{item.number}</span>
                  <div className="tod-curriculum-icon">
                    <i className={`fas ${item.icon}`} aria-hidden="true"></i>
                  </div>
                </div>

                <h4 className="tod-curriculum-ar-title h6 mb-1">{item.titleAr}</h4>
                <span className="tod-curriculum-en-title text-muted small mb-2 d-block" dir="ltr">
                  {item.title}
                </span>

                <p className="tod-curriculum-desc text-muted small mb-0 flex-grow-1">
                  {item.description}
                </p>
              </div>
            </div>
          ))}
        </div>

        <DynamicProgramCourses program="technical_office_diploma" />
      </div>
    </section>
  );
}
