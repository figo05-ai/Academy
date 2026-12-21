"use client";

import { useState, useEffect, useCallback } from "react";
import Image from "next/image";
import { trainingPageData } from "@/data/training";
import { traineeWorkGalleries } from "@/data/traineeWork";
import { useScrollReveal } from "@/hooks/useScrollReveal";

export default function TraineeWorkSection() {
  const { traineeWork } = trainingPageData;
  const { ref, isRevealed } = useScrollReveal<HTMLElement>({
    sectionId: traineeWork.id,
  });

  const groups: Array<{
    id: "landscape" | "irrigation" | "technical-office";
    title: string;
    rows: string[][];
    empty: string;
  }> = [
    {
      id: "landscape",
      title: "أعمال تصميم اللآندسكيب",
      rows: [traineeWork.projectsRow1, traineeWork.projectsRow2],
      empty: "",
    },
    {
      id: "irrigation",
      title: traineeWorkGalleries.irrigation.title,
      rows: traineeWorkGalleries.irrigation.rows,
      empty: "",
    },
    {
      id: "technical-office",
      title: traineeWorkGalleries["technical-office"].title,
      rows: traineeWorkGalleries["technical-office"].rows,
      empty: "",
    },
  ];

  const [activeGroupId, setActiveGroupId] = useState<"landscape" | "irrigation" | "technical-office">("landscape");
  const activeGroup = groups.find((group) => group.id === activeGroupId) ?? groups[0];
  const rows = activeGroup.rows;
  const allProjects = rows.flat();

  const [selectedProjectIndex, setSelectedProjectIndex] = useState<number | null>(null);

  const selectGroup = (groupId: "landscape" | "irrigation" | "technical-office") => {
    setActiveGroupId(groupId);
    setSelectedProjectIndex(null);
  };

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

        {/* Category tabs: landscape, irrigation, technical office */}
        <div className="d-flex flex-wrap justify-content-center gap-2 mb-4" role="tablist" aria-label="مجموعات أعمال المتدربين">
          {groups.map((group) => {
            const active = group.id === activeGroupId;
            return (
              <button
                key={group.id}
                id={`trainee-tab-${group.id}`}
                type="button"
                role="tab"
                aria-controls={`trainee-panel-${group.id}`}
                aria-selected={active}
                className={`btn btn-sm rounded-pill px-4 fw-semibold ${active ? "btn-success" : "btn-light border"}`}
                style={active ? { backgroundColor: "#1F5E48", color: "#fff" } : { color: "#1F5E48", backgroundColor: "#fff" }}
                onClick={() => selectGroup(group.id)}
              >
                {group.title}
              </button>
            );
          })}
        </div>
      </div>

      {/* Marquee Showcase Container (Full-width with edge gradient masks) */}
      <div
        id={`trainee-panel-${activeGroupId}`}
        role="tabpanel"
        aria-labelledby={`trainee-tab-${activeGroupId}`}
        className={`trainee-gallery-marquee-container motion-reveal-up ${
          isRevealed ? "is_revealed" : ""
        }`}
        style={{
          transitionDelay: isRevealed ? "120ms" : "0ms",
        }}
      >
        {rows.length > 0 ? (
          rows.map((row, rowIndex) => {
            const offset = rows.slice(0, rowIndex).reduce((sum, current) => sum + current.length, 0);
            return (
              <div
                key={`${activeGroupId}-row-${rowIndex}`}
                className="trainee-marquee-row mb-3 mb-md-4"
                dir="ltr"
                aria-label={`${activeGroup.title} - الصف ${rowIndex + 1}`}
              >
                <div className={`trainee-marquee-track ${rowIndex % 2 === 0 ? "track-scroll-left" : "track-scroll-right"}`}>
                  {[...row, ...row].map((img, idx) => {
                    const originalIndex = offset + (idx % row.length);
                    return (
                      <div
                        key={`${activeGroupId}-${rowIndex}-${idx}`}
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
                        aria-label={`معاينة ${activeGroup.title} رقم ${originalIndex + 1}`}
                      >
                        <div className="trainee-tile-img-box">
                          <Image
                            src={img}
                            alt={`${activeGroup.title} من أعمال متدربينا`}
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
            );
          })
        ) : (
          <div className="container py-5 text-center text-muted">
            <div className="mb-3">
              <i className="fas fa-folder-open fa-2x text-success" aria-hidden="true"></i>
            </div>
            <h3 className="h5 fw-bold mb-2" style={{ color: "#1F5E48" }}>أعمال المكتب الفني</h3>
            <p className="mb-0">{activeGroup.empty}</p>
          </div>
        )}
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
              href={`https://wa.me/201080537163?text=${encodeURIComponent(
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
                  {activeGroup.title}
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
                  alt={`مشروع لآندسكيب رقم ${selectedProjectIndex + 1}`}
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
                مشروع تطبيقي معتمد تم تنفيذه وإخراجه بواسطة متدربينا ضمن برامج الأكاديمية
              </p>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
