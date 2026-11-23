"use client";

import Image from "next/image";
import Link from "next/link";
import { trainingPageData } from "@/data/training";
import { recordInstructorReferrer } from "@/components/instructors/navigation";
import { useScrollReveal } from "@/hooks/useScrollReveal";

export default function LandscapeCourses() {
  const { landscapeCourses } = trainingPageData;
  const { ref: headerRef, isRevealed: headerRevealed } = useScrollReveal<HTMLDivElement>({
    sectionId: landscapeCourses.id,
  });
  const { ref: row1Ref, isRevealed: row1Revealed } = useScrollReveal<HTMLDivElement>({
    sectionId: landscapeCourses.id,
  });
  const { ref: row2Ref, isRevealed: row2Revealed } = useScrollReveal<HTMLDivElement>({
    sectionId: landscapeCourses.id,
  });
  const { ref: row3Ref, isRevealed: row3Revealed } = useScrollReveal<HTMLDivElement>({
    sectionId: landscapeCourses.id,
  });

  const getRowState = (idx: number) => {
    if (idx < 3) return row1Revealed;
    if (idx < 6) return row2Revealed;
    return row3Revealed;
  };

  const isLogoCard = (id: string) =>
    [
      "manual-design",
      "autocad-2d",
      "realtime-landscaping",
      "sketchup",
      "lumion",
      "3ds-max",
      "corona-renderer",
      "d5-render",
    ].includes(id);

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
                  <span>8 برامج متخصصة (2D & 3D)</span>
                  <i className="fas fa-cubes me-2 text-emerald" aria-hidden="true"></i>
                </span>
              </div>

              <p className="tod-overview-text mb-4 leading-relaxed">
                {landscapeCourses.overview}
              </p>

              <div className="tod-cta-box d-flex flex-wrap align-items-center gap-3">
                <a
                  href={`https://wa.me/201021481109?text=${encodeURIComponent(
                    "مرحباً المكتب الفني لأعمال اللاندسكيب، أود الاستفسار والتسجيل في برامج تصميم اللاندسكيب مع م. جورج ألكسندر وم. ميادة إبراهيم"
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-emerald-landscape px-4 py-2 d-inline-flex align-items-center gap-2"
                >
                  <span>استفسر أو احجز مقعدك في برامج اللاندسكيب</span>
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

        {/* Notice Heading before Course Cards */}
        <div className="tod-curriculum-notice mb-4 text-center">
          <span className="badge-curriculum-pill d-inline-flex align-items-center mb-2">
            <span>{landscapeCourses.curriculumNotice}</span>
            <i className="fas fa-layer-group me-2" aria-hidden="true"></i>
          </span>
        </div>

        {/* Row 1 (Courses 1-3) */}
        <div ref={row1Ref} className="row g-4 justify-content-center mb-4">
          {landscapeCourses.courses.slice(0, 3).map((course, idx) => {
            const isRevealed = getRowState(idx);
            return (
              <div key={course.id} className="col-lg-4 col-md-6 d-flex">
                <article
                  className={`landscape-course-card w-100 d-flex flex-column motion-reveal-up motion-card-hover ${
                    isRevealed ? "is_revealed" : ""
                  }`}
                  style={{
                    transitionDelay: isRevealed ? `${idx * 70}ms` : "0ms",
                  }}
                >
                  {/* Course Image Wrapper */}
                  <div className="landscape-course-image-wrap position-relative">
                    <Image
                      src={course.image}
                      alt={course.title}
                      width={640}
                      height={360}
                      className={`landscape-course-img ${
                        isLogoCard(course.id) ? "landscape-course-img--contain" : ""
                      }`}
                      priority={idx < 3}
                    />
                    <div className="course-mode-badge-wrap position-absolute top-0 end-0 m-3">
                      {course.isLiveOnly ? (
                        <span className="badge-live-only d-inline-flex align-items-center">
                          <span>مباشر تفاعلي فقط (Live Only)</span>
                          <span className="live-dot me-2" aria-hidden="true"></span>
                        </span>
                      ) : (
                        <span className="badge-live-recorded d-inline-flex align-items-center">
                          <span>مباشر ومسجل</span>
                          <i className="fas fa-video me-2" aria-hidden="true"></i>
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Card Body */}
                  <div className="landscape-course-body p-4 d-flex flex-column flex-grow-1">
                    <div className="course-instructors-row d-flex align-items-center mb-2">
                      <span className="course-instructor-label text-muted small">المحاضر</span>
                      <i className="fas fa-user-tie text-emerald mx-2" aria-hidden="true"></i>
                      <span className="course-instructor-colon text-muted small me-2">:</span>
                      <span className="course-instructors-text">
                        {course.instructors.map((inst, i) => {
                          const slug = inst.includes("جورج")
                            ? "george-alexander"
                            : "miada-ibrahim";
                          return (
                            <span key={i}>
                              {i > 0 && " & "}
                              <Link
                                href={`/instructors/${slug}`}
                                className="course-instructor-name-link"
                                onClick={recordInstructorReferrer}
                              >
                                {inst}
                              </Link>
                            </span>
                          );
                        })}
                      </span>
                    </div>

                    <h3 className="course-title h5 mb-1">{course.title}</h3>
                    <span className="course-en-title text-muted small mb-3 d-block" dir="ltr">
                      {course.titleEn}
                    </span>

                    <p className="course-desc text-muted mb-3 flex-grow-1">
                      {course.description}
                    </p>

                    {/* Topics List */}
                    <div className="course-topics-box p-3 mb-3 rounded">
                      <span className="topics-heading d-inline-flex align-items-center mb-2 font-weight-bold">
                        <span>أبرز محاور الكورس</span>
                        <i className="fas fa-check-circle text-success mx-2" aria-hidden="true"></i>
                        <span>:</span>
                      </span>
                      <ul className="topics-list list-unstyled mb-0">
                        {course.topics.map((topic, i) => (
                          <li key={i} className="topic-item mb-1 d-flex align-items-baseline">
                            <span className="topic-bullet me-2">•</span>
                            <span>{topic}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    {/* WhatsApp Inquiry CTA */}
                    <div className="course-cta-wrap mt-auto pt-2">
                      <a
                        href={`https://wa.me/201021481109?text=${encodeURIComponent(
                          `مرحباً المكتب الفني لأعمال اللاندسكيب، أود الاستفسار عن تفاصيل ومواعيد كورس: ${course.title} (${course.titleEn})`
                        )}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="course-inquire-btn"
                      >
                        <span>استفسر أو احجز مقعدك</span>
                        <i className="fab fa-whatsapp me-2" aria-hidden="true"></i>
                      </a>
                    </div>
                  </div>
                </article>
              </div>
            );
          })}
        </div>

        {/* Row 2 (Courses 4-6) */}
        <div ref={row2Ref} className="row g-4 justify-content-center mb-4">
          {landscapeCourses.courses.slice(3, 6).map((course, idx) => {
            const isRevealed = getRowState(3 + idx);
            return (
              <div key={course.id} className="col-lg-4 col-md-6 d-flex">
                <article
                  className={`landscape-course-card w-100 d-flex flex-column motion-reveal-up motion-card-hover ${
                    isRevealed ? "is_revealed" : ""
                  }`}
                  style={{
                    transitionDelay: isRevealed ? `${idx * 70}ms` : "0ms",
                  }}
                >
                  {/* Course Image Wrapper */}
                  <div className="landscape-course-image-wrap position-relative">
                    <Image
                      src={course.image}
                      alt={course.title}
                      width={640}
                      height={360}
                      className={`landscape-course-img ${
                        isLogoCard(course.id) ? "landscape-course-img--contain" : ""
                      }`}
                    />
                    <div className="course-mode-badge-wrap position-absolute top-0 end-0 m-3">
                      {course.isLiveOnly ? (
                        <span className="badge-live-only d-inline-flex align-items-center">
                          <span>مباشر تفاعلي فقط (Live Only)</span>
                          <span className="live-dot me-2" aria-hidden="true"></span>
                        </span>
                      ) : (
                        <span className="badge-live-recorded d-inline-flex align-items-center">
                          <span>مباشر ومسجل</span>
                          <i className="fas fa-video me-2" aria-hidden="true"></i>
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Card Body */}
                  <div className="landscape-course-body p-4 d-flex flex-column flex-grow-1">
                    <div className="course-instructors-row d-flex align-items-center mb-2">
                      <span className="course-instructor-label text-muted small">المحاضر</span>
                      <i className="fas fa-user-tie text-emerald mx-2" aria-hidden="true"></i>
                      <span className="course-instructor-colon text-muted small me-2">:</span>
                      <span className="course-instructors-text">
                        {course.instructors.join(" & ")}
                      </span>
                    </div>

                    <h3 className="course-title h5 mb-1">{course.title}</h3>
                    <span className="course-en-title text-muted small mb-3 d-block" dir="ltr">
                      {course.titleEn}
                    </span>

                    <p className="course-desc text-muted mb-3 flex-grow-1">
                      {course.description}
                    </p>

                    {/* Topics List */}
                    <div className="course-topics-box p-3 mb-3 rounded">
                      <span className="topics-heading d-inline-flex align-items-center mb-2 font-weight-bold">
                        <span>أبرز محاور الكورس</span>
                        <i className="fas fa-check-circle text-success mx-2" aria-hidden="true"></i>
                        <span>:</span>
                      </span>
                      <ul className="topics-list list-unstyled mb-0">
                        {course.topics.map((topic, i) => (
                          <li key={i} className="topic-item mb-1 d-flex align-items-baseline">
                            <span className="topic-bullet me-2">•</span>
                            <span>{topic}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    {/* WhatsApp Inquiry CTA */}
                    <div className="course-cta-wrap mt-auto pt-2">
                      <a
                        href={`https://wa.me/201021481109?text=${encodeURIComponent(
                          `مرحباً المكتب الفني لأعمال اللاندسكيب، أود الاستفسار عن تفاصيل ومواعيد كورس: ${course.title} (${course.titleEn})`
                        )}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="course-inquire-btn"
                      >
                        <span>استفسر أو احجز مقعدك</span>
                        <i className="fab fa-whatsapp me-2" aria-hidden="true"></i>
                      </a>
                    </div>
                  </div>
                </article>
              </div>
            );
          })}
        </div>

        {/* Row 3 (Courses 7 & 8 - Centered) */}
        <div ref={row3Ref} className="row g-4 justify-content-center">
          {landscapeCourses.courses.slice(6, 8).map((course, idx) => {
            const isRevealed = getRowState(6 + idx);
            return (
              <div key={course.id} className="col-lg-4 col-md-6 d-flex">
                <article
                  className={`landscape-course-card w-100 d-flex flex-column motion-reveal-up motion-card-hover ${
                    isRevealed ? "is_revealed" : ""
                  }`}
                  style={{
                    transitionDelay: isRevealed ? `${idx * 70}ms` : "0ms",
                  }}
                >
                  {/* Course Image Wrapper */}
                  <div className="landscape-course-image-wrap position-relative">
                    <Image
                      src={course.image}
                      alt={course.title}
                      width={640}
                      height={360}
                      className={`landscape-course-img ${
                        isLogoCard(course.id) ? "landscape-course-img--contain" : ""
                      }`}
                    />
                    <div className="course-mode-badge-wrap position-absolute top-0 end-0 m-3">
                      {course.isLiveOnly ? (
                        <span className="badge-live-only d-inline-flex align-items-center">
                          <span>مباشر تفاعلي فقط (Live Only)</span>
                          <span className="live-dot me-2" aria-hidden="true"></span>
                        </span>
                      ) : (
                        <span className="badge-live-recorded d-inline-flex align-items-center">
                          <span>مباشر ومسجل</span>
                          <i className="fas fa-video me-2" aria-hidden="true"></i>
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Card Body */}
                  <div className="landscape-course-body p-4 d-flex flex-column flex-grow-1">
                    <div className="course-instructors-row d-flex align-items-center mb-2">
                      <span className="course-instructor-label text-muted small">المحاضر</span>
                      <i className="fas fa-user-tie text-emerald mx-2" aria-hidden="true"></i>
                      <span className="course-instructor-colon text-muted small me-2">:</span>
                      <span className="course-instructors-text">
                        {course.instructors.join(" & ")}
                      </span>
                    </div>

                    <h3 className="course-title h5 mb-1">{course.title}</h3>
                    <span className="course-en-title text-muted small mb-3 d-block" dir="ltr">
                      {course.titleEn}
                    </span>

                    <p className="course-desc text-muted mb-3 flex-grow-1">
                      {course.description}
                    </p>

                    {/* Topics List */}
                    <div className="course-topics-box p-3 mb-3 rounded">
                      <span className="topics-heading d-inline-flex align-items-center mb-2 font-weight-bold">
                        <span>أبرز محاور الكورس</span>
                        <i className="fas fa-check-circle text-success mx-2" aria-hidden="true"></i>
                        <span>:</span>
                      </span>
                      <ul className="topics-list list-unstyled mb-0">
                        {course.topics.map((topic, i) => (
                          <li key={i} className="topic-item mb-1 d-flex align-items-baseline">
                            <span className="topic-bullet me-2">•</span>
                            <span>{topic}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    {/* WhatsApp Inquiry CTA */}
                    <div className="course-cta-wrap mt-auto pt-2">
                      <a
                        href={`https://wa.me/201021481109?text=${encodeURIComponent(
                          `مرحباً المكتب الفني لأعمال اللاندسكيب، أود الاستفسار عن تفاصيل ومواعيد كورس: ${course.title} (${course.titleEn})`
                        )}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="course-inquire-btn"
                      >
                        <span>استفسر أو احجز مقعدك</span>
                        <i className="fab fa-whatsapp me-2" aria-hidden="true"></i>
                      </a>
                    </div>
                  </div>
                </article>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
