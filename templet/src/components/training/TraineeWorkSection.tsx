"use client";

import { useState, useEffect, useCallback, useMemo } from "react";
import Image from "next/image";
import { trainingPageData } from "@/data/training";
import { useScrollReveal } from "@/hooks/useScrollReveal";

export default function TraineeWorkSection() {
  const { traineeWork } = trainingPageData;
  const { ref, isRevealed } = useScrollReveal<HTMLElement>({
    sectionId: traineeWork.id,
  });

  const allProjects = useMemo(
    () => [...traineeWork.projectsRow1, ...traineeWork.projectsRow2],
    [traineeWork.projectsRow1, traineeWork.projectsRow2]
  );

  const [selectedProjectIndex, setSelectedProjectIndex] = useState<number | null>(null);

  const closeModal = useCallback(() => {
    setSelectedProjectIndex(null);
  }, []);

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

  // Lock body scroll and register keyboard navigation when lightbox is open
  useEffect(() => {
    if (selectedProjectIndex === null) {
      document.body.style.overflow = "unset";
      return;
    }

    document.body.style.overflow = "hidden";

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        closeModal();
      } else if (e.key === "ArrowLeft") {
        // Next in LTR / Prev in RTL flow
        showNext();
      } else if (e.key === "ArrowRight") {
        showPrev();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = "unset";
    };
  }, [selectedProjectIndex, closeModal, showNext, showPrev]);

  return (
    <section
      id={traineeWork.id}
      ref={ref}
      className="training-section-block trainee-gallery-section"
      dir="rtl"
    >
      <div className="container">
        {/* Section Header */}
        <div
          className={`section-header-wrap text-center mb-5 motion-reveal-up ${
            isRevealed ? "is_revealed" : ""
          }`}
        >
          <span className="section-eyebrow-badge">{traineeWork.eyebrow}</span>
          <h2 className="section-main-heading">{traineeWork.heading}</h2>
          <p className="section-lead-text mx-auto">{traineeWork.subtitle}</p>
        </div>
      </div>

      {/* Marquee Showcase Container (Full-width with edge gradient masks) */}
      <div
        className={`trainee-gallery-marquee-container motion-reveal-up ${
          isRevealed ? "is_revealed" : ""
        }`}
        style={{
          transitionDelay: isRevealed ? "120ms" : "0ms",
        }}
      >
        {/* Row 1: Right to Left (20 items + 20 duplicates for seamless loop) */}
        <div
          className="trainee-marquee-row mb-3 mb-md-4"
          dir="ltr"
          aria-label="معرض مشاريع اللاندسكيب - الصف الأول"
        >
          <div className="trainee-marquee-track track-scroll-left">
            {[...traineeWork.projectsRow1, ...traineeWork.projectsRow1].map((img, idx) => {
              const originalIndex = idx % traineeWork.projectsRow1.length;
              return (
                <div
                  key={`row1-${idx}`}
                  className="trainee-project-tile"
                  role="button"
                  tabIndex={0}
                  onClick={() => setSelectedProjectIndex(originalIndex)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      setSelectedProjectIndex(originalIndex);
                    }
                  }}
                  aria-label={`معاينة مشروع لاندسكيب رقم ${originalIndex + 1}`}
                >
                  <div className="trainee-tile-img-box">
                    <Image
                      src={img}
                      alt="مشروع لاندسكيب من أعمال متدربينا"
                      width={320}
                      height={190}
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

        {/* Row 2: Left to Right (20 items + 20 duplicates for seamless loop) */}
        <div
          className="trainee-marquee-row"
          dir="ltr"
          aria-label="معرض مشاريع اللاندسكيب - الصف الثاني"
        >
          <div className="trainee-marquee-track track-scroll-right">
            {[...traineeWork.projectsRow2, ...traineeWork.projectsRow2].map((img, idx) => {
              const originalIndex =
                traineeWork.projectsRow1.length + (idx % traineeWork.projectsRow2.length);
              return (
                <div
                  key={`row2-${idx}`}
                  className="trainee-project-tile"
                  role="button"
                  tabIndex={0}
                  onClick={() => setSelectedProjectIndex(originalIndex)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      setSelectedProjectIndex(originalIndex);
                    }
                  }}
                  aria-label={`معاينة مشروع لاندسكيب رقم ${originalIndex + 1}`}
                >
                  <div className="trainee-tile-img-box">
                    <Image
                      src={img}
                      alt="مشروع لاندسكيب من أعمال متدربينا"
                      width={320}
                      height={190}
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
      </div>

      {/* Gallery Bottom Verification Badge & Clean Action CTA */}
      <div className="container mt-4 mt-lg-5">
        <div
          className={`trainee-gallery-bottom-bar text-center motion-reveal-up ${
            isRevealed ? "is_revealed" : ""
          }`}
          style={{
            transitionDelay: isRevealed ? "220ms" : "0ms",
          }}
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

      {/* Lightbox Modal Preview */}
      {selectedProjectIndex !== null && (
        <div
          className="trainee-lightbox-overlay"
          onClick={closeModal}
          role="dialog"
          aria-modal="true"
          aria-label="معاينة مشروع المتدرب"
        >
          <div
            className="trainee-lightbox-container"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header Bar */}
            <div className="trainee-lightbox-header d-flex align-items-center justify-content-between mb-3">
              <div className="d-flex align-items-center gap-2">
                <span className="lightbox-project-badge">
                  مشروع {selectedProjectIndex + 1} من {allProjects.length}
                </span>
                <span className="lightbox-tag text-muted small d-none d-sm-inline">
                  أعمال متدربي اللاندسكيب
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

            {/* Modal Image Box with Nav Arrows */}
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
                  alt={`مشروع لاندسكيب رقم ${selectedProjectIndex + 1}`}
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

            {/* Modal Footer Caption */}
            <div className="trainee-lightbox-footer text-center mt-3">
              <p className="lightbox-caption text-white-50 small mb-0">
                مشروع تطبيقي معتمد تم تنفيذه وإخراجه بواسطة متدربينا ضمن برامج تصميم اللاندسكيب والإظهار المعماري
              </p>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
