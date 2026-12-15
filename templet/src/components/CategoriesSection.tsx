"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { categoriesData } from "@/data/categories";
import { apiRequest } from "@/lib/api";

interface LiveCourseImage {
  uuid: string;
  title: string;
  image_url: string | null;
}

export default function CategoriesSection() {
  const headingRef = useRef<HTMLDivElement>(null);
  const [isVisible, setIsVisible] = useState(false);
  const [technicalOfficeImage, setTechnicalOfficeImage] = useState<string | null>(null);

  useEffect(() => {
    const target = headingRef.current;
    if (!target) return;

    // Scroll-triggered reveal: triggers ONCE when heading is comfortably inside viewport
    const observer = new IntersectionObserver(
      (entries) => {
        const [entry] = entries;
        if (entry.isIntersecting) {
          setIsVisible(true);
          observer.disconnect(); // Trigger ONLY ONCE
        }
      },
      {
        threshold: 0.1,
        rootMargin: "0px 0px -12% 0px",
      }
    );

    observer.observe(target);

    return () => {
      observer.disconnect();
    };
  }, []);

  useEffect(() => {
    let cancelled = false;

    apiRequest<{ success: boolean; data: LiveCourseImage[] }>("/v1/courses")
      .then((response) => {
        const courses = response.data?.data;
        if (!cancelled && response.ok && Array.isArray(courses)) {
          const technicalOffice = courses.find((course) =>
            course.title.includes("دبلومة المكتب الفني")
          );
          if (technicalOffice?.image_url) {
            setTechnicalOfficeImage(technicalOffice.image_url);
          }
        }
      })
      .catch(() => {
        // Keep the curated category image if the live catalogue is unavailable.
      });

    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <section id="category" className="categories_section section_padding" dir="rtl">
      <div className="container" dir="rtl">
        {/* Section Heading Area (Observed Trigger) */}
        <div ref={headingRef} className="categories_title_area text-center">
          <span className={`categories_eyebrow ${isVisible ? "is_revealed" : ""}`}>
            برامجنا التدريبية
          </span>
          <h2 className={`categories_main_heading ${isVisible ? "is_revealed" : ""}`}>
            استكشف مساراتنا التدريبية
          </h2>
          <p className={`categories_subtitle_desc ${isVisible ? "is_revealed" : ""}`}>
            برامج متخصصة في تصميم اللآندسكيب وشبكات الري وأعمال المكتب الفني، إلى جانب برامجنا التطوعية المجانية.
          </p>
        </div>

        {/* Categories Cards Grid: 4 cards on desktop (col-xl-3 col-lg-3), 2 on tablet (col-md-6), 1 on mobile (col-12) */}
        <div className="row g-4 categories_cards_row" dir="rtl">
          {categoriesData.map((category, index) => {
            const usesLiveImage =
              category.id === "technical-office" && Boolean(technicalOfficeImage);
            const categoryImage = usesLiveImage
              ? technicalOfficeImage!
              : category.image;

            return (
            <div key={category.id} className="col-xl-3 col-lg-3 col-md-6 col-12 d-flex">
              <article
                className={`category_card_item w-100 ${isVisible ? "is_revealed" : ""}`}
                style={{
                  transitionDelay: isVisible ? `${210 + index * 70}ms` : "0ms",
                }}
                aria-label={category.title}
              >
                {/* 1. Top Image Area */}
                <div className="category_card_image_wrapper">
                  <Image
                    src={categoryImage}
                    alt={category.title}
                    width={600}
                    height={380}
                    className="category_card_img"
                    sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 25vw"
                    priority={index < 2}
                    unoptimized={usesLiveImage}
                  />
                </div>

                {/* 2. Text Content & CTA Area */}
                <div className="category_card_body d-flex flex-column flex-grow-1">
                  <h3 className="category_card_title">{category.title}</h3>
                  <span className="category_card_english">{category.titleEn}</span>
                  <p className="category_card_description flex-grow-1">{category.description}</p>

                  {/* 3. CTA Action Button */}
                  <div className="category_card_footer">
                    <Link href={category.href} className="category_explore_btn">
                      <span>استكشف المسار</span>
                      <i className="fas fa-arrow-left" aria-hidden="true"></i>
                    </Link>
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
