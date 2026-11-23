"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { featuredCourses } from "@/data/featuredCourses";

export default function BestSellingSection() {
  const sectionRef = useRef<HTMLElement>(null);
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    const currentRef = sectionRef.current;
    if (!currentRef) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const [entry] = entries;
        if (entry.isIntersecting) {
          setIsVisible(true);
          observer.disconnect(); // Trigger entrance reveal only once
        }
      },
      {
        threshold: 0.1,
        rootMargin: "0px 0px -12% 0px",
      }
    );

    observer.observe(currentRef);

    return () => {
      observer.disconnect();
    };
  }, []);

  return (
    <section
      id="featured-courses"
      ref={sectionRef}
      className="featured_courses_section section_padding"
      dir="rtl"
    >
      <div className="container" dir="rtl">
        {/* Section Title Area */}
        <div className={`featured_courses_title_area text-center ${isVisible ? "is_revealed" : ""}`}>
          <span className="featured_courses_eyebrow">برامجنا التدريبية</span>
          <h2 className="featured_courses_main_heading">اكتشف دوراتنا وبرامجنا المتخصصة</h2>
          <p className="featured_courses_subtitle_desc">
            برامج تدريبية في أعمال المكتب الفني وتصميم اللاندسكيب وشبكات الري، باستخدام البرامج والأدوات المطلوبة في سوق العمل.
          </p>
        </div>

        {/* 6 Featured Course Cards Grid: 3x2 Desktop, 2x3 Tablet, 1x6 Mobile */}
        <div className="row g-4 featured_courses_grid" dir="rtl">
          {featuredCourses.map((course, index) => (
            <div
              key={course.id}
              className="col-xl-4 col-lg-4 col-md-6 col-12 d-flex"
            >
              <article
                className={`featured_course_card w-100 ${isVisible ? "is_revealed" : ""}`}
                style={{
                  transitionDelay: isVisible ? `${70 + index * 70}ms` : "0ms",
                }}
                aria-label={course.title}
              >
                {/* 1. Program Thumbnail Image (16:9 ratio) */}
                <div className="featured_course_img_wrapper">
                  <Image
                    src={course.image}
                    alt={course.title}
                    width={640}
                    height={360}
                    className="featured_course_img"
                    sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                    priority={index < 3}
                  />
                </div>

                {/* 2. Program Details Body */}
                <div className="featured_course_body d-flex flex-column flex-grow-1">
                  {/* Category Badge */}
                  <div className="featured_course_badge_wrap">
                    <span className="featured_course_badge">{course.category}</span>
                  </div>

                  {/* Arabic Title */}
                  <h3 className="featured_course_title">{course.title}</h3>

                  {/* English Secondary Title (Isolated LTR) */}
                  <span className="featured_course_subtitle" dir="ltr">
                    {course.titleEn}
                  </span>

                  {/* Short Description */}
                  <p className="featured_course_desc flex-grow-1">
                    {course.description}
                  </p>

                  {/* 3. Card Action Footer */}
                  <div className="featured_course_footer mt-auto">
                    <button
                      type="button"
                      disabled
                      aria-disabled="true"
                      className="featured_course_cta"
                      title="التفاصيل الكاملة ستتوفر قريباً عند فتح باب التسجيل"
                    >
                      <span>عرض التفاصيل</span>
                      <i className="fas fa-arrow-left" aria-hidden="true"></i>
                    </button>
                  </div>
                </div>
              </article>
            </div>
          ))}
        </div>

        {/* Section-level Action Button */}
        <div className={`featured_section_footer text-center ${isVisible ? "is_revealed" : ""}`}>
          <Link href="/course-list" className="featured_section_cta">
            <span>عرض جميع الكورسات</span>
            <i className="fas fa-arrow-left" aria-hidden="true"></i>
          </Link>
        </div>
      </div>
    </section>
  );
}
