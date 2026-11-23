"use client";

import { useState, useEffect } from "react";
import Image from "next/image";
import { trainingPageData, ReviewItem } from "@/data/training";
import { useScrollReveal } from "@/hooks/useScrollReveal";

export default function ReviewsSection() {
  const { reviews } = trainingPageData;
  const [selectedReview, setSelectedReview] = useState<ReviewItem | null>(null);
  const { ref, isRevealed } = useScrollReveal<HTMLElement>({
    sectionId: reviews.id,
  });

  useEffect(() => {
    if (selectedReview) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "unset";
    }
    return () => {
      document.body.style.overflow = "unset";
    };
  }, [selectedReview]);

  const openModal = (review: ReviewItem) => {
    setSelectedReview(review);
  };

  const closeModal = () => {
    setSelectedReview(null);
  };

  return (
    <section id={reviews.id} ref={ref} className="training-section-block bg-light-surface" dir="rtl">
      <div className="container">
        {/* Section Header */}
        <div
          className={`section-header-wrap text-center mb-5 motion-reveal-up ${
            isRevealed ? "is_revealed" : ""
          }`}
        >
          <span className="section-eyebrow-badge">{reviews.eyebrow}</span>
          <h2 className="section-main-heading">{reviews.heading}</h2>
          <p className="section-lead-text mx-auto">{reviews.subtitle}</p>
        </div>

        {/* 8 Real Reviews Grid (70ms stagger in groups of 4) */}
        <div className="row g-4 justify-content-center">
          {reviews.items.map((review, idx) => (
            <div key={review.id} className="col-xl-3 col-lg-4 col-md-6 col-12 d-flex">
              <div
                className={`review-feedback-card w-100 p-3 rounded-4 shadow-sm d-flex flex-column motion-reveal-up motion-card-hover ${
                  isRevealed ? "is_revealed" : ""
                }`}
                style={{
                  transitionDelay: isRevealed ? `${(idx % 4) * 70}ms` : "0ms",
                }}
                onClick={() => openModal(review)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    openModal(review);
                  }
                }}
                aria-label={`عرض تقييم متدرب: ${review.highlight}`}
              >
                {/* Screenshot Container */}
                <div className="review-screenshot-wrap position-relative rounded-3 overflow-hidden mb-3">
                  <Image
                    src={review.image}
                    alt={`تقييم متدرب - ${review.highlight}`}
                    width={288}
                    height={640}
                    className="review-screenshot-img"
                  />
                  <div className="review-zoom-overlay d-flex align-items-center justify-content-center">
                    <span className="zoom-pill d-inline-flex align-items-center gap-1">
                      <span>تكبير المحادثة</span>
                      <i className="fas fa-magnifying-glass-plus" aria-hidden="true"></i>
                    </span>
                  </div>
                </div>

                {/* Rating Stars & Highlight */}
                <div className="review-card-meta mb-2 d-flex justify-content-between align-items-center">
                  <span className="review-highlight-tag small">{review.highlight}</span>
                  <div className="review-stars-wrap text-warning small" aria-label="تقييم 5 من 5">
                    <i className="fas fa-star" aria-hidden="true"></i>
                    <i className="fas fa-star" aria-hidden="true"></i>
                    <i className="fas fa-star" aria-hidden="true"></i>
                    <i className="fas fa-star" aria-hidden="true"></i>
                    <i className="fas fa-star" aria-hidden="true"></i>
                  </div>
                </div>

                {/* Trainee Quote Description */}
                <p className="review-quote-text text-muted small mb-0 flex-grow-1">
                  {review.quote}
                </p>
              </div>
            </div>
          ))}
        </div>

        {/* Catalog Official Gratitude Note */}
        <div
          className={`reviews-footer-note mt-5 text-center motion-fade-in ${
            isRevealed ? "is_revealed" : ""
          }`}
          style={{
            transitionDelay: isRevealed ? "240ms" : "0ms",
          }}
        >
          <div className="d-inline-flex align-items-center gap-2 p-3 px-4 rounded-pill bg-white shadow-xs">
            <span className="font-weight-bold text-dark">
              شكراً من القلب لكل من يثق بنا ويدعمنا ويجعلنا خياره الأول
            </span>
            <i className="fas fa-heart text-danger" aria-hidden="true"></i>
          </div>
        </div>
      </div>

      {/* Screenshot Lightbox Modal */}
      {selectedReview && (
        <div
          className="review-lightbox-modal"
          onClick={closeModal}
          role="dialog"
          aria-modal="true"
          aria-label="تكبير تقييم المتدرب"
        >
          <div
            className="review-lightbox-dialog"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              className="review-lightbox-close"
              onClick={closeModal}
              aria-label="إغلاق المعاينة"
            >
              <i className="fas fa-times" aria-hidden="true"></i>
            </button>
            <div className="review-lightbox-content text-center">
              <div className="review-lightbox-img-wrap mb-3">
                <Image
                  src={selectedReview.image}
                  alt={`تكبير تقييم: ${selectedReview.highlight}`}
                  width={380}
                  height={800}
                  className="review-lightbox-img rounded-3"
                  style={{ maxHeight: "78vh", width: "auto", objectFit: "contain" }}
                />
              </div>
              <span className="badge bg-soft-emerald text-emerald mb-1 d-inline-block">
                {selectedReview.highlight}
              </span>
              <p className="text-white small mb-0 px-3">{selectedReview.quote}</p>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
