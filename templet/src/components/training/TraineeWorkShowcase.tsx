"use client";

import { useCallback, useEffect, useState } from "react";
import Image from "next/image";
import { trainingPageData } from "@/data/training";
import { useScrollReveal } from "@/hooks/useScrollReveal";

interface TraineeWorkShowcaseProps {
  id: string;
  eyebrow?: string;
  heading: string;
  subtitle?: string;
  rows: string[][];
  showCta?: boolean;
}

export default function TraineeWorkShowcase({
  id,
  eyebrow = "معرض التطبيقات العملية",
  heading,
  subtitle,
  rows,
  showCta = true,
}: TraineeWorkShowcaseProps) {
  const { traineeWork } = trainingPageData;
  const { ref, isRevealed } = useScrollReveal<HTMLElement>({ sectionId: id });
  const allProjects = rows.flat();
  const [selectedProjectIndex, setSelectedProjectIndex] = useState<number | null>(null);

  const closeModal = useCallback(() => setSelectedProjectIndex(null), []);

  const showNext = useCallback(() => {
    setSelectedProjectIndex((prev) =>
      prev === null ? null : (prev + 1) % allProjects.length
    );
  }, [allProjects.length]);

  const showPrev = useCallback(() => {
    setSelectedProjectIndex((prev) =>
      prev === null ? null : (prev - 1 + allProjects.length) % allProjects.length
    );
  }, [allProjects.length]);

  useEffect(() => {
    if (selectedProjectIndex === null) {
      document.body.style.overflow = "unset";
      return;
    }

    document.body.style.overflow = "hidden";

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") closeModal();
      else if (event.key === "ArrowLeft") showNext();
      else if (event.key === "ArrowRight") showPrev();
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = "unset";
    };
  }, [selectedProjectIndex, closeModal, showNext, showPrev]);

  if (allProjects.length === 0) return null;

  return (
    <section
      id={id}
      ref={ref}
      className="training-section-block trainee-gallery-section"
      dir="rtl"
    >
      <div className="container">
        <div
          className={`section-header-wrap text-center mb-5 motion-reveal-up ${
            isRevealed ? "is_revealed" : ""
          }`}
        >
          <span className="section-eyebrow-badge">{eyebrow}</span>
          <h2 className="section-main-heading">{heading}</h2>
          {subtitle && <p className="section-lead-text mx-auto">{subtitle}</p>}
        </div>
      </div>

      <div
        className={`trainee-gallery-marquee-container motion-reveal-up ${
          isRevealed ? "is_revealed" : ""
        }`}
        style={{ transitionDelay: isRevealed ? "120ms" : "0ms" }}
      >
        {rows.map((row, rowIndex) => {
          const offset = rows
            .slice(0, rowIndex)
            .reduce((sum, current) => sum + current.length, 0);

          return (
            <div
              key={`${id}-row-${rowIndex}`}
              className="trainee-marquee-row mb-3 mb-md-4"
              dir="ltr"
              aria-label={`${heading} - الصف ${rowIndex + 1}`}
            >
              <div
                className={`trainee-marquee-track ${
                  rowIndex % 2 === 0 ? "track-scroll-left" : "track-scroll-right"
                }`}
              >
                {[...row, ...row].map((img, idx) => {
                  const originalIndex = offset + (idx % row.length);
                  return (
                    <div
                      key={`${id}-${rowIndex}-${idx}`}
                      className="trainee-project-tile"
                      role="button"
                      tabIndex={0}
                      onClick={() => setSelectedProjectIndex(originalIndex)}
                      onKeyDown={(event) => {
                        if (event.key === "Enter" || event.key === " ") {
                          event.preventDefault();
                          setSelectedProjectIndex(originalIndex);
                        }
                      }}
                      aria-label={`معاينة ${heading} رقم ${originalIndex + 1}`}
                    >
                      <div className="trainee-tile-img-box">
                        <Image
                          src={img}
                          alt={`${heading} - نموذج ${originalIndex + 1}`}
                          width={320}
                          height={190}
                          sizes="(max-width: 576px) 230px, (max-width: 991px) 270px, 320px"
                          className="trainee-project-img"
                          loading="lazy"
                        />
                        <div className="trainee-tile-overlay">
                          <span className="tile-zoom-badge">
                            <i className="fas fa-magnifying-glass-plus me-1" aria-hidden="true"></i>
                            <span>تكبير</span>
                          </span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>

      {showCta && (
        <div className="container mt-4 mt-lg-5">
          <div
            className={`trainee-gallery-bottom-bar text-center motion-reveal-up ${
              isRevealed ? "is_revealed" : ""
            }`}
            style={{ transitionDelay: isRevealed ? "220ms" : "0ms" }}
          >
            <div className="trainee-gallery-cta-card d-inline-flex flex-column flex-md-row align-items-center justify-content-between gap-3 p-3 px-4 rounded-4 shadow-sm">
              <div className="d-flex align-items-center gap-2 text-start text-md-end">
                <span className="trainee-stat-badge-icon">
                  <i className="fas fa-layer-group text-emerald" aria-hidden="true"></i>
                </span>
                <span className="trainee-stat-text fw-bold text-dark">
                  {traineeWork.ctaBadge}
                </span>
              </div>

              <a
                href={`https://wa.me/201021481109?text=${encodeURIComponent(
                  traineeWork.ctaWhatsappMsg
                )}`}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-emerald-gallery px-4 py-2 d-inline-flex align-items-center gap-2"
              >
                <span>{traineeWork.ctaButton}</span>
                <i className="fab fa-whatsapp" aria-hidden="true"></i>
              </a>
            </div>
          </div>
        </div>
      )}

      {selectedProjectIndex !== null && (
        <div
          className="trainee-lightbox-overlay"
          onClick={closeModal}
          role="dialog"
          aria-modal="true"
          aria-label={`معاينة ${heading}`}
        >
          <div
            className="trainee-lightbox-container"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="trainee-lightbox-header d-flex align-items-center justify-content-between mb-3">
              <div className="d-flex align-items-center gap-2">
                <span className="lightbox-project-badge">
                  مشروع {selectedProjectIndex + 1} من {allProjects.length}
                </span>
                <span className="lightbox-tag text-muted small d-none d-sm-inline">
                  {heading}
                </span>
              </div>

              <button
                type="button"
                className="trainee-lightbox-close-btn"
                onClick={closeModal}
                aria-label="إغلاق المعاينة"
              >
                <i className="fas fa-times" aria-hidden="true"></i>
              </button>
            </div>

            <div className="trainee-lightbox-body position-relative text-center">
              <button
                type="button"
                className="lightbox-nav-btn nav-btn-prev"
                onClick={showPrev}
                aria-label="المشروع السابق"
              >
                <i className="fas fa-chevron-right" aria-hidden="true"></i>
              </button>

              <div className="lightbox-img-wrapper mx-auto">
                <Image
                  src={allProjects[selectedProjectIndex]}
                  alt={`${heading} - نموذج ${selectedProjectIndex + 1}`}
                  width={1100}
                  height={620}
                  className="trainee-lightbox-img rounded-3 shadow-lg"
                  priority
                />
              </div>

              <button
                type="button"
                className="lightbox-nav-btn nav-btn-next"
                onClick={showNext}
                aria-label="المشروع التالي"
              >
                <i className="fas fa-chevron-left" aria-hidden="true"></i>
              </button>
            </div>

            <div className="trainee-lightbox-footer text-center mt-3">
              <p className="lightbox-caption text-white-50 small mb-0">
                مشروع تطبيقي معتمد تم تنفيذه وإخراجه بواسطة متدربينا ضمن برامج الأكاديمية
              </p>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
