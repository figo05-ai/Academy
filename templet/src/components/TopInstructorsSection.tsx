"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { teamData } from "@/data/instructors";
import { recordInstructorReferrer } from "@/components/instructors/navigation";

export default function TopInstructorsSection() {
  const sectionRef = useRef<HTMLElement>(null);
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    const target = sectionRef.current;
    if (!target) return;

    // Scroll-triggered reveal: triggers ONCE when section enters viewport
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

    observer.observe(target);

    return () => {
      observer.disconnect();
    };
  }, []);

  return (
    <section
      id="top_rating_instructor"
      ref={sectionRef}
      className="team_section section_padding"
      dir="rtl"
    >
      <div className="container" dir="rtl">
        {/* Section Header */}
        <div className={`team_title_area text-center ${isVisible ? "is_revealed" : ""}`}>
          <span className="team_eyebrow">فريقنا</span>
          <h2 className="team_main_heading">تعرف على فريق المكتب الفني</h2>
          <p className="team_description">نخبة من المتخصصين والخبراء في مجال اللآندسكيب</p>
        </div>

        {/* Team Cards Grid: 4 on desktop (col-xl-3 col-lg-3), 2 on tablet (col-md-6), 1 on mobile (col-12) */}
        <div className="row g-4 team_cards_row" dir="rtl">
          {teamData.map((member, index) => (
            <div
              key={member.id}
              className="col-xl-3 col-lg-3 col-md-6 col-12 d-flex"
            >
              <article
                className={`team_card w-100 ${isVisible ? "is_revealed" : ""}`}
                style={{
                  transitionDelay: isVisible ? `${100 + index * 70}ms` : "0ms",
                }}
                aria-label={`${member.name} - ${member.role}`}
              >
                {/* 1. Real Team Portrait */}
                <div className="team_card_image_wrapper">
                  <Link
                    href={`/instructors/${member.slug}`}
                    className="team_card_image_link"
                    onClick={recordInstructorReferrer}
                    aria-label={`الملف التعريفي لـ ${member.name}`}
                  >
                    <Image
                      src={member.image}
                      alt={member.name}
                      width={500}
                      height={500}
                      className="team_portrait_img"
                      priority={index < 2}
                    />
                  </Link>
                </div>

                {/* 2. Member Info */}
                <div className="team_card_body">
                  <h3 className="team_member_name">
                    <Link
                      href={`/instructors/${member.slug}`}
                      className="team_member_link"
                      onClick={recordInstructorReferrer}
                    >
                      {member.name}
                    </Link>
                  </h3>
                  <span className="team_member_en_name">{member.englishName}</span>
                  <div className="team_member_divider" aria-hidden="true"></div>
                  <div className="team_member_role_wrap">
                    <span className="team_member_role">{member.role}</span>
                    <span className="team_member_catalog_role">{member.catalogRole}</span>
                  </div>
                  <div className="mt-3 pt-2 border-top">
                    <Link
                      href={`/instructors/${member.slug}`}
                      className="team_member_profile_link d-inline-flex align-items-center"
                      onClick={recordInstructorReferrer}
                    >
                      <span>عرض الكورسات والملف</span>
                      <i className="fas fa-arrow-left me-2 small" aria-hidden="true"></i>
                    </Link>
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
