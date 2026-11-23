"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { whyChooseUsData } from "@/data/whyChooseUs";

export default function EarningStepsSection() {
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
          observer.disconnect(); // Runs only once!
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
      id="why_choose_us"
      ref={sectionRef}
      className="why_choose_us_section section_padding"
      dir="rtl"
    >
      <div className="container" dir="rtl">
        <div className="row align-items-center gy-5">
          {/* RIGHT COLUMN (RTL Start) — Introduction */}
          <div className="col-lg-6 col-md-12 order-lg-1 order-1">
            <div className={`why_intro_wrapper ${isVisible ? "is_revealed" : ""}`}>
              <div className="why_eyebrow_wrap">
                <span className="why_eyebrow">{whyChooseUsData.eyebrow}</span>
              </div>
              <h2 className="why_main_heading">{whyChooseUsData.mainHeading}</h2>
              <p className="why_description">{whyChooseUsData.description}</p>
              <div className="why_cta_wrap">
                <Link href={whyChooseUsData.ctaLink} className="why_cta_btn">
                  <span>{whyChooseUsData.ctaText}</span>
                  <i className="fas fa-arrow-left ms-2" aria-hidden="true"></i>
                </Link>
              </div>
            </div>
          </div>

          {/* LEFT COLUMN (RTL End) — Training Advantages Card */}
          <div className="col-lg-6 col-md-12 order-lg-2 order-2">
            <div className={`why_card_wrapper ${isVisible ? "is_revealed" : ""}`}>
              <h3 className="why_card_heading">{whyChooseUsData.cardHeading}</h3>
              <div className="why_advantages_list">
                {whyChooseUsData.advantages.map((item, index) => (
                  <div
                    key={item.id}
                    className={`why_advantage_item ${isVisible ? "is_revealed" : ""}`}
                    style={{
                      transitionDelay: isVisible ? `${100 + index * 70}ms` : "0ms",
                    }}
                  >
                    <div className="why_number_circle" aria-hidden="true">
                      {item.number}
                    </div>
                    <div className="why_item_content">
                      <h4 className="why_item_title">{item.title}</h4>
                      <p className="why_item_desc">{item.description}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
