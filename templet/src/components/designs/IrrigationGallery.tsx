"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";

export interface IrrigationImageItem {
  src: string;
  filename: string;
}

interface IrrigationGalleryProps {
  images: IrrigationImageItem[];
}

const INITIAL_VISIBLE_COUNT = 12;
const LOAD_MORE_STEP = 12;

export default function IrrigationGallery({ images }: IrrigationGalleryProps) {
  const [visibleCount, setVisibleCount] = useState(INITIAL_VISIBLE_COUNT);
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const touchStartX = useRef<number | null>(null);

  const visibleImages = images.slice(0, visibleCount);
  const hasMore = visibleCount < images.length;

  const openLightbox = (index: number) => {
    setActiveIndex(index);
  };

  const closeLightbox = useCallback(() => {
    setActiveIndex(null);
  }, []);

  const showNext = useCallback(() => {
    setActiveIndex((prev) => {
      if (prev === null || images.length === 0) return null;
      return (prev + 1) % images.length;
    });
  }, [images.length]);

  const showPrev = useCallback(() => {
    setActiveIndex((prev) => {
      if (prev === null || images.length === 0) return null;
      return (prev - 1 + images.length) % images.length;
    });
  }, [images.length]);

  // Lock body scroll and register keyboard navigation when lightbox is open
  useEffect(() => {
    if (activeIndex === null) return;

    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        closeLightbox();
      } else if (e.key === "ArrowLeft") {
        showNext();
      } else if (e.key === "ArrowRight") {
        showPrev();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = originalOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [activeIndex, closeLightbox, showNext, showPrev]);

  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.touches[0]?.clientX ?? null;
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStartX.current === null) return;
    const endX = e.changedTouches[0]?.clientX ?? null;
    if (endX === null) return;
    const diff = touchStartX.current - endX;
    if (Math.abs(diff) > 40) {
      if (diff > 0) {
        showNext();
      } else {
        showPrev();
      }
    }
    touchStartX.current = null;
  };

  const activeImage = activeIndex !== null ? images[activeIndex] : null;

  return (
    <div dir="rtl" className="d-flex flex-column min-vh-100">
      <Header />

      <main className="flex-grow-1 py-5" style={{ backgroundColor: "#F8FAF9" }}>
        <div className="container py-3">
          <div className="text-center mb-5">
            <h1 className="fw-bold mb-0" style={{ color: "#1F5E48", fontSize: "clamp(1.75rem, 3vw, 2.5rem)" }}>
              تصاميم شبكات الري
            </h1>
          </div>

          {images.length === 0 ? (
            <div className="text-center py-5 text-muted">
              لا توجد صور متاحة حالياً.
            </div>
          ) : (
            <>
              <div className="row g-4">
                {visibleImages.map((img, idx) => (
                  <div key={img.src} className="col-12 col-md-6 col-lg-4">
                    <button
                      type="button"
                      onClick={() => openLightbox(idx)}
                      aria-label={`عرض تصميم شبكة الري ${img.filename}`}
                      className="w-100 p-2 bg-white rounded-4 border shadow-sm text-start d-block"
                      style={{
                        cursor: "pointer",
                        transition: "transform 0.22s ease, box-shadow 0.22s ease",
                      }}
                      onMouseEnter={(e) => {
                        e.currentTarget.style.transform = "translateY(-4px)";
                        e.currentTarget.style.boxShadow = "0 12px 24px rgba(31, 94, 72, 0.12)";
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.transform = "translateY(0)";
                        e.currentTarget.style.boxShadow = "";
                      }}
                    >
                      <div
                        className="w-100 rounded-3 overflow-hidden d-flex align-items-center justify-content-center"
                        style={{
                          aspectRatio: "16 / 10",
                          backgroundColor: "#F3F6F4",
                        }}
                      >
                        <img
                          src={img.src}
                          alt={`تصميم شبكة ري - ${img.filename}`}
                          loading={idx < 6 ? "eager" : "lazy"}
                          decoding="async"
                          style={{
                            maxWidth: "100%",
                            maxHeight: "100%",
                            width: "auto",
                            height: "auto",
                            objectFit: "contain",
                            display: "block",
                          }}
                        />
                      </div>
                    </button>
                  </div>
                ))}
              </div>

              {hasMore && (
                <div className="text-center mt-5">
                  <button
                    type="button"
                    onClick={() => setVisibleCount((prev) => prev + LOAD_MORE_STEP)}
                    className="btn px-5 py-2 rounded-pill fw-semibold"
                    style={{
                      backgroundColor: "#1F5E48",
                      color: "#FFFFFF",
                      border: "none",
                    }}
                  >
                    عرض المزيد ({images.length - visibleCount})
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </main>

      <Footer />

      {/* Fullscreen Lightbox */}
      {activeImage && activeIndex !== null && (
        <div
          className="trainee-lightbox-overlay"
          role="dialog"
          aria-modal="true"
          aria-label={`عارض صور تصاميم شبكات الري (${activeIndex + 1} من ${images.length})`}
          onClick={closeLightbox}
          onTouchStart={handleTouchStart}
          onTouchEnd={handleTouchEnd}
        >
          <div
            className="trainee-lightbox-container"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="trainee-lightbox-header d-flex align-items-center justify-content-between mb-3">
              <span className="lightbox-project-badge" aria-live="polite">
                {activeIndex + 1} / {images.length}
              </span>
              <button
                type="button"
                className="trainee-lightbox-close-btn"
                onClick={closeLightbox}
                aria-label="إغلاق العارض"
              >
                <i className="fa-solid fa-xmark" aria-hidden="true"></i>
              </button>
            </div>

            <div className="trainee-lightbox-body position-relative text-center">
              <button
                type="button"
                className="lightbox-nav-btn nav-btn-prev"
                onClick={showPrev}
                aria-label="الصورة السابقة"
              >
                <i className="fa-solid fa-chevron-right" aria-hidden="true"></i>
              </button>

              <div className="lightbox-img-wrapper mx-auto">
                <img
                  src={activeImage.src}
                  alt={`تصميم شبكة ري - ${activeImage.filename}`}
                  className="trainee-lightbox-img rounded-3 shadow-lg"
                />
              </div>

              <button
                type="button"
                className="lightbox-nav-btn nav-btn-next"
                onClick={showNext}
                aria-label="الصورة التالية"
              >
                <i className="fa-solid fa-chevron-left" aria-hidden="true"></i>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
