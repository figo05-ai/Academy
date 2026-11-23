"use client";

import Link from "next/link";
import { trainingPageData } from "@/data/training";
import { useScrollReveal } from "@/hooks/useScrollReveal";

export default function TrainingCta() {
  const { cta } = trainingPageData;
  const { ref: ctaRef, isRevealed } = useScrollReveal<HTMLDivElement>();

  return (
    <section className="training-cta-section text-white text-center" dir="rtl">
      <div className="container">
        <div className="row justify-content-center">
          <div
            ref={ctaRef}
            className={`col-lg-8 col-md-10 motion-reveal-up ${isRevealed ? "is_revealed is-revealed" : ""}`}
          >
            <span className="training-cta-eyebrow mb-2 d-inline-flex align-items-center gap-2">
              <span>تأهيل هندسي احترافي لسوق العمل</span>
              <i className="fas fa-graduation-cap" aria-hidden="true"></i>
            </span>
            <h2 className="training-cta-heading mb-3">{cta.title}</h2>
            <p className="training-cta-desc mb-4 text-white-50">{cta.description}</p>
            <div className="training-cta-buttons d-flex flex-wrap justify-content-center gap-3">
              <a
                href={`https://wa.me/201021481109?text=${encodeURIComponent(
                  "مرحباً المكتب الفني لأعمال اللاندسكيب، أود الاستفسار والتسجيل في برامج التدريب"
                )}`}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-cta-whatsapp d-inline-flex align-items-center gap-2"
              >
                <span>{cta.whatsappText}</span>
                <i className="fab fa-whatsapp" aria-hidden="true"></i>
              </a>
              <Link
                href={cta.contactHref}
                className="btn btn-cta-secondary d-inline-flex align-items-center gap-2"
              >
                <span>{cta.contactText}</span>
                <i className="fas fa-envelope" aria-hidden="true"></i>
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
