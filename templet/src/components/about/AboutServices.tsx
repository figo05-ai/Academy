"use client";

import Link from "next/link";
import Image from "next/image";
import { aboutCompanyData } from "@/data/about";
import { useScrollReveal } from "@/hooks/useScrollReveal";

export default function AboutServices() {
  const { services } = aboutCompanyData;
  const { ref, isRevealed } = useScrollReveal<HTMLElement>({
    sectionId: services.id,
  });

  return (
    <section
      id={services.id}
      ref={ref}
      className="about-section about-services-section"
      dir="rtl"
    >
      <div className="container">
        <div
          className={`row justify-content-center mb-5 motion-reveal-up ${
            isRevealed ? "is_revealed" : ""
          }`}
        >
          <div className="col-lg-8 text-center">
            <span className="about-section-badge mb-2 d-inline-block">مجالات العمل</span>
            <h2 className="about-section-title mb-2">{services.heading}</h2>
            <p className="about-section-subtitle text-muted mx-auto mb-0">
              {services.subtitle}
            </p>
          </div>
        </div>

        {/* Exactly TWO Primary Service Cards (70ms stagger) */}
        <div className="row g-4 g-lg-5 justify-content-center">
          {services.cards.map((card, idx) => (
            <div key={card.id} className="col-md-6 col-lg-5">
              <div
                className={`about-service-card h-100 d-flex flex-column motion-reveal-up motion-card-hover ${
                  isRevealed ? "is_revealed" : ""
                }`}
                style={{
                  transitionDelay: isRevealed ? `${80 + idx * 70}ms` : "0ms",
                }}
              >
                <div className="about-service-image-wrap">
                  <Image
                    src={card.image}
                    alt={card.title}
                    width={560}
                    height={320}
                    className="about-service-img"
                  />
                  <div className="about-service-badge d-inline-flex align-items-center gap-2">
                    <span>{card.title}</span>
                    <i className={`fas ${card.icon}`} aria-hidden="true"></i>
                  </div>
                </div>

                <div className="about-service-body p-4 d-flex flex-column flex-grow-1">
                  <h3 className="about-service-title mb-3">{card.title}</h3>
                  <p className="about-service-desc text-muted mb-4 flex-grow-1">
                    {card.description}
                  </p>
                  <div>
                    <Link href={card.ctaHref} className="btn_1 about-service-cta w-100 text-center">
                      <span>{card.ctaText}</span>
                      <i className="fas fa-arrow-left ms-2 me-0" aria-hidden="true"></i>
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
