"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";

export default function NewsletterSection() {
  const sectionRef = useRef<HTMLElement>(null);
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    const target = sectionRef.current;
    if (!target) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const [entry] = entries;
        if (entry.isIntersecting) {
          setIsVisible(true);
          observer.disconnect();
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

  return (
    <section ref={sectionRef} className="contact_cta_section py-5" dir="rtl">
      <div className="container" dir="rtl">
        <div className={`contact_cta_card ${isVisible ? "is_revealed" : ""}`}>
          <div className="row align-items-center gy-4" dir="rtl">
            {/* Right Column: Title & Description */}
            <div className={`col-lg-7 col-md-12 text-center text-lg-end contact_cta_text_col ${isVisible ? "is_revealed" : ""}`}>
              <span className="contact_cta_eyebrow">المكتب الفني لأعمال اللآندسكيب</span>
              <h2 className="contact_cta_heading">تواصل معنا</h2>
              <p className="contact_cta_description mb-0">
                تعرف على برامجنا التدريبية وخدمات التصميم المتخصصة في مجال اللآندسكيب.
              </p>
            </div>

            {/* Left Column: Action Buttons */}
            <div className="col-lg-5 col-md-12">
              <div className={`contact_cta_actions d-flex flex-wrap justify-content-center justify-content-lg-start gap-3 ${isVisible ? "is_revealed" : ""}`}>
                <Link href="/contact" className="contact_cta_btn_primary">
                  <span>تواصل معنا</span>
                  <i className="fas fa-arrow-left ms-2" aria-hidden="true"></i>
                </Link>
                <Link href="/course-list" className="contact_cta_btn_secondary">
                  <span>استكشف برامج التدريب</span>
                  <i className="fas fa-graduation-cap ms-2" aria-hidden="true"></i>
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
