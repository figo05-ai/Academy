"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { featuredCourses } from "@/data/featuredCourses";
import { apiRequest } from "@/lib/api";

interface LiveCourse {
  uuid: string;
  title: string;
  image_url: string | null;
}

/** Normalize Arabic letters so production titles and static catalog labels can be compared. */
function normalizeArabic(value: string): string {
  return value
    .replace(/[\u064B-\u0652\u0670\u0640]/g, "")
    .replace(/[أإآٱ]/g, "ا")
    .replace(/ى/g, "ي")
    .replace(/ة/g, "ه");
}

export default function BestSellingSection() {
  const sectionRef = useRef<HTMLElement>(null);
  const [isVisible, setIsVisible] = useState(false);
  const [liveCourses, setLiveCourses] = useState<LiveCourse[]>([]);

  useEffect(() => {
    let cancelled = false;

    apiRequest<{ success: boolean; data: LiveCourse[] }>("/v1/courses")
      .then((response) => {
        const courses = response.data?.data;
        if (!cancelled && response.ok && Array.isArray(courses)) {
          setLiveCourses(courses);
        }
      })
      .catch(() => {
        // Keep the curated static cards when the live catalogue is unavailable.
      });

    return () => {
      cancelled = true;
    };
  }, []);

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

  const resolvedCourses = featuredCourses.map((course) => {
    if (!course.matchKeywords?.length) {
      return { course, isLive: false };
    }

    const keywords = course.matchKeywords.map(normalizeArabic);
    const liveMatch = liveCourses.find((candidate) => {
      const title = normalizeArabic(candidate.title || "");
      return keywords.every((keyword) => title.includes(keyword));
    });

    if (!liveMatch) {
      return { course, isLive: false };
    }

    return {
      course: {
        ...course,
        image: liveMatch.image_url || course.image,
        href: `/single-course?id=${liveMatch.uuid}`,
      },
      isLive: true,
    };
  });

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
            برامج تدريبية في أعمال المكتب الفني وتصميم اللآندسكيب وشبكات الري، باستخدام البرامج والأدوات المطلوبة في سوق العمل.
          </p>
        </div>

        {/* 6 Featured Course Cards Grid: 3x2 Desktop, 2x3 Tablet, 1x6 Mobile */}
        <div className="row g-4 featured_courses_grid" dir="rtl">
          {resolvedCourses.map(({ course, isLive }, index) => (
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
                    unoptimized={isLive}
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
                    <Link
                      href={course.href}
                      className="featured_course_cta"
                      aria-label={`عرض تفاصيل ${course.title}`}
                    >
                      <span>عرض التفاصيل</span>
                      <i className="fas fa-arrow-left" aria-hidden="true"></i>
                    </Link>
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
