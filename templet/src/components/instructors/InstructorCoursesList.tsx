"use client";

import Image from "next/image";
import Link from "next/link";
import type { InstructorCourse } from "@/data/instructors";
import { useScrollReveal } from "@/hooks/useScrollReveal";

interface InstructorCoursesListProps {
  courses: InstructorCourse[];
  instructorName: string;
}

export default function InstructorCoursesList({
  courses,
  instructorName,
}: InstructorCoursesListProps) {
  const { ref, isRevealed } = useScrollReveal<HTMLElement>({
    threshold: 0.1,
  });

  // Responsive column sizing depending on course count
  const getColClass = (count: number) => {
    if (count === 1) return "col-lg-8 col-md-10 col-12 mx-auto";
    if (count === 2 || count === 4) return "col-lg-6 col-md-6 col-12";
    return "col-lg-4 col-md-6 col-12";
  };

  const colClass = getColClass(courses.length);

  return (
    <section ref={ref} className="instructor-courses-section py-5" dir="rtl">
      <div className="container">
        {/* Section Header */}
        <div
          className={`section-header-wrap text-center mb-5 motion-reveal-up ${
            isRevealed ? "is_revealed" : ""
          }`}
        >
          <span className="section-eyebrow-badge">المسار التدريبي المعتمد</span>
          <h2 className="section-main-heading">الكورسات التي يقدمها</h2>
          <p className="section-lead-text mx-auto">
            البرامج والدبلومات الهندسية المعتمدة التي يقدمها {instructorName} بالتطبيق العملي المباشر
          </p>
        </div>

        {/* Courses Grid */}
        <div className="row g-4 justify-content-center">
          {courses.map((course, idx) => (
            <div key={course.id} className={`${colClass} d-flex`}>
              <article
                className={`instructor-course-card w-100 d-flex flex-column motion-reveal-up motion-card-hover ${
                  isRevealed ? "is_revealed" : ""
                }`}
                style={{
                  transitionDelay: isRevealed ? `${80 + idx * 70}ms` : "0ms",
                }}
              >
                {/* Course Image & Delivery Badge */}
                <div className="course-card-image-wrap position-relative">
                  <Image
                    src={course.image}
                    alt={course.title}
                    width={600}
                    height={340}
                    className="course-card-img"
                  />
                  <div className="course-card-mode-badge position-absolute top-0 end-0 m-3">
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

                {/* Course Card Body */}
                <div className="course-card-body p-4 d-flex flex-column flex-grow-1">
                  <div className="course-card-title-wrap mb-2">
                    <h3 className="course-card-title h5 mb-1">{course.title}</h3>
                    <span className="course-card-en-title text-muted small d-block" dir="ltr">
                      {course.titleEn}
                    </span>
                  </div>

                  <p className="course-card-desc text-muted mb-4 flex-grow-1">
                    {course.description}
                  </p>

                  {/* Delivery Format Strip */}
                  <div className="course-card-delivery-strip p-2 px-3 rounded mb-3 d-flex align-items-center justify-content-between">
                    <span className="small text-muted d-inline-flex align-items-center">
                      <i className="fas fa-chalkboard-user text-emerald me-2" aria-hidden="true"></i>
                      <span>نظام التدريب</span>
                    </span>
                    <span className="small fw-bold text-dark">
                      {course.modes.join(" / ")}
                    </span>
                  </div>

                  {/* Actions: View in Training Curriculum & WhatsApp Consultation */}
                  <div className="course-card-actions pt-2 mt-auto d-flex flex-column gap-2">
                    <Link
                      href={course.trainingAnchor}
                      className="btn-course-details-anchor d-flex align-items-center justify-content-center"
                    >
                      <span>عرض محاور الكورس في صفحة التدريب</span>
                      <i className="fas fa-arrow-left me-2" aria-hidden="true"></i>
                    </Link>

                    <a
                      href={`https://wa.me/201021481109?text=${encodeURIComponent(course.whatsappMessage)}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn-course-whatsapp-action d-flex align-items-center justify-content-center"
                    >
                      <i className="fab fa-whatsapp me-2" aria-hidden="true"></i>
                      <span>استفسار أو حجز مقعد عبر واتساب</span>
                    </a>
                  </div>
                </div>
              </article>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
