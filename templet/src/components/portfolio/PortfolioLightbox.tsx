"use client";

import { useState, useEffect, useCallback, useRef } from "react";

export interface PortfolioImageItem {
  src: string;
  filename: string;
}

interface PortfolioLightboxProps {
  images: PortfolioImageItem[];
  activeIndex: number | null;
  altPrefix: string;
  onClose: () => void;
  onChangeIndex: (newIndex: number) => void;
}

const MIN_ZOOM = 1;
const MAX_ZOOM = 3;
const ZOOM_STEP = 0.5;

export default function PortfolioLightbox({
  images,
  activeIndex,
  altPrefix,
  onClose,
  onChangeIndex,
}: PortfolioLightboxProps) {
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const dragStartRef = useRef<{ x: number; y: number; panX: number; panY: number } | null>(null);
  const touchStartX = useRef<number | null>(null);

  const resetZoom = useCallback(() => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
  }, []);

  useEffect(() => {
    resetZoom();
  }, [activeIndex, resetZoom]);

  const showNext = useCallback(() => {
    if (activeIndex === null || images.length === 0) return;
    onChangeIndex((activeIndex + 1) % images.length);
  }, [activeIndex, images.length, onChangeIndex]);

  const showPrev = useCallback(() => {
    if (activeIndex === null || images.length === 0) return;
    onChangeIndex((activeIndex - 1 + images.length) % images.length);
  }, [activeIndex, images.length, onChangeIndex]);

  const zoomIn = useCallback(() => {
    setZoom((z) => Math.min(MAX_ZOOM, +(z + ZOOM_STEP).toFixed(2)));
  }, []);

  const zoomOut = useCallback(() => {
    setZoom((z) => {
      const next = Math.max(MIN_ZOOM, +(z - ZOOM_STEP).toFixed(2));
      if (next === 1) setPan({ x: 0, y: 0 });
      return next;
    });
  }, []);

  useEffect(() => {
    if (activeIndex === null) return;

    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
      } else if (e.key === "ArrowLeft") {
        showNext();
      } else if (e.key === "ArrowRight") {
        showPrev();
      } else if (e.key === "+" || e.key === "=") {
        zoomIn();
      } else if (e.key === "-") {
        zoomOut();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = originalOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [activeIndex, onClose, showNext, showPrev, zoomIn, zoomOut]);

  if (activeIndex === null || !images[activeIndex]) return null;
  const activeImage = images[activeIndex];

  const handlePointerDown = (e: React.PointerEvent) => {
    if (zoom <= 1) return;
    setIsDragging(true);
    dragStartRef.current = {
      x: e.clientX,
      y: e.clientY,
      panX: pan.x,
      panY: pan.y,
    };
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (!isDragging || !dragStartRef.current || zoom <= 1) return;
    const dx = e.clientX - dragStartRef.current.x;
    const dy = e.clientY - dragStartRef.current.y;
    setPan({
      x: dragStartRef.current.panX + dx,
      y: dragStartRef.current.panY + dy,
    });
  };

  const handlePointerUp = () => {
    setIsDragging(false);
    dragStartRef.current = null;
  };

  const handleTouchStart = (e: React.TouchEvent) => {
    if (zoom > 1) return;
    touchStartX.current = e.touches[0]?.clientX ?? null;
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (zoom > 1 || touchStartX.current === null) return;
    const endX = e.changedTouches[0]?.clientX ?? null;
    if (endX === null) return;
    const diff = touchStartX.current - endX;
    if (Math.abs(diff) > 40) {
      if (diff > 0) showNext();
      else showPrev();
    }
    touchStartX.current = null;
  };

  return (
    <div
      className="trainee-lightbox-overlay"
      role="dialog"
      aria-modal="true"
      aria-label={`${altPrefix} (${activeIndex + 1} من ${images.length})`}
      onClick={onClose}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
    >
      <div
        className="trainee-lightbox-container"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="trainee-lightbox-header d-flex align-items-center justify-content-between mb-3 gap-2">
          <span className="lightbox-project-badge" aria-live="polite">
            {activeIndex + 1} / {images.length}
          </span>

          <div className="d-flex align-items-center gap-2">
            <button
              type="button"
              className="trainee-lightbox-close-btn"
              onClick={zoomOut}
              disabled={zoom <= MIN_ZOOM}
              aria-label="تصغير الصورة"
              title="تصغير"
              style={{ opacity: zoom <= MIN_ZOOM ? 0.45 : 1 }}
            >
              <i className="fa-solid fa-magnifying-glass-minus" aria-hidden="true"></i>
            </button>
            <button
              type="button"
              className="trainee-lightbox-close-btn"
              onClick={resetZoom}
              aria-label="إعادة ضبط التكبير"
              title="100%"
              style={{ width: "auto", paddingInline: "10px", fontSize: "0.85rem" }}
            >
              {Math.round(zoom * 100)}%
            </button>
            <button
              type="button"
              className="trainee-lightbox-close-btn"
              onClick={zoomIn}
              disabled={zoom >= MAX_ZOOM}
              aria-label="تكبير الصورة"
              title="تكبير"
              style={{ opacity: zoom >= MAX_ZOOM ? 0.45 : 1 }}
            >
              <i className="fa-solid fa-magnifying-glass-plus" aria-hidden="true"></i>
            </button>
            <button
              type="button"
              className="trainee-lightbox-close-btn"
              onClick={onClose}
              aria-label="إغلاق العارض"
            >
              <i className="fa-solid fa-xmark" aria-hidden="true"></i>
            </button>
          </div>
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

          <div
            className="lightbox-img-wrapper mx-auto overflow-hidden"
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerLeave={handlePointerUp}
            style={{
              cursor: zoom > 1 ? (isDragging ? "grabbing" : "grab") : "default",
              touchAction: zoom > 1 ? "none" : "pan-y",
            }}
          >
            <img
              src={activeImage.src}
              alt={`${altPrefix} - ${activeImage.filename}`}
              className="trainee-lightbox-img rounded-3 shadow-lg"
              draggable={false}
              style={{
                transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
                transition: isDragging ? "none" : "transform 0.2s ease",
                transformOrigin: "center center",
              }}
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
  );
}
