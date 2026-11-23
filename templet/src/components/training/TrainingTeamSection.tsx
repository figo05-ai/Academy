"use client";

import Image from "next/image";
import Link from "next/link";
import { teamData } from "@/data/instructors";
import { recordInstructorReferrer } from "@/components/instructors/navigation";
import { useScrollReveal } from "@/hooks/useScrollReveal";

export default function TrainingTeamSection() {
  const { ref, isRevealed } = useScrollReveal<HTMLElement>({
    sectionId: "team",
  });

  return (
    <section id="team" ref={ref} className="training-section-block bg-light-surface" dir="rtl">
      <div className="container" dir="rtl">
        {/* Section Header */}
        <div
          className={`section-header-wrap text-center mb-5 motion-reveal-up ${
            isRevealed ? "is_revealed" : ""
          }`}
        >
          <span className="section-eyebrow-badge">فريقنا</span>
          <h2 className="section-main-heading">نخبة المحاضرين والمتخصصين</h2>
          <p className="section-lead-text mx-auto">
            مهندسون وخبراء ممارسون ينقلون إليك الخبرة العملية والتطبيقية المباشرة من واقع كبرى المشروعات
          </p>
        </div>

        {/* 4 Team Members Grid (70ms stagger matching Homepage) */}
        <div className="row g-4 team_cards_row" dir="rtl">
          {teamData.map((member, index) => (
            <div key={member.id} className="col-xl-3 col-lg-3 col-md-6 col-12 d-flex">
              <article
                className={`team_card w-100 motion-card-hover ${isRevealed ? "is_revealed" : ""}`}
                style={{
                  transitionDelay: isRevealed ? `${80 + index * 70}ms` : "0ms",
                }}
                aria-label={`${member.name} - ${member.role}`}
              >
                {/* 1. Portrait Image */}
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

                {/* 2. Info */}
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
