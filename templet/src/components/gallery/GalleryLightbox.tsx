"use client";

import Image from "next/image";
import { useCallback, useEffect, useRef, useState } from "react";
import { toSameOriginMediaUrl } from "@/lib/media";

export interface GalleryLightboxImage {
  uuid: string;
  view_url: string;
  width?: number;
  height?: number;
}

export interface GalleryLightboxProject {
  uuid: string;
  project_title: string;
  student_name: string;
  course_title: string;
  round_number?: number;
  images: GalleryLightboxImage[];
}

interface GalleryLightboxProps {
  project: GalleryLightboxProject | null;
  activeIndex: number;
  onClose: () => void;
  onChangeIndex: (index: number) => void;
  isAdmin?: boolean;
  unpublishing?: boolean;
  onUnpublish?: () => void;
}

const MIN_ZOOM = 1;
const MAX_ZOOM = 3;
const ZOOM_STEP = 0.5;

export default function GalleryLightbox({
  project,
  activeIndex,
  onClose,
  onChangeIndex,
  isAdmin = false,
  unpublishing = false,
  onUnpublish,
}: GalleryLightboxProps) {
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const shellRef = useRef<HTMLDivElement>(null);
  const dragStartRef = useRef<{ x: number; y: number; panX: number; panY: number } | null>(null);
  const touchStartRef = useRef<{ x: number; y: number } | null>(null);

  const images = project?.images ?? [];
  const safeIndex = images.length > 0 ? Math.min(Math.max(activeIndex, 0), images.length - 1) : 0;
  const activeImage = images[safeIndex];

  const resetZoom = useCallback(() => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
  }, []);

  useEffect(() => {
    resetZoom();
    setLoaded(false);
  }, [project?.uuid, safeIndex, resetZoom]);

  const showNext = useCallback(() => {
    if (images.length < 2) return;
    onChangeIndex((safeIndex + 1) % images.length);
  }, [images.length, onChangeIndex, safeIndex]);

  const showPrev = useCallback(() => {
    if (images.length < 2) return;
    onChangeIndex((safeIndex - 1 + images.length) % images.length);
  }, [images.length, onChangeIndex, safeIndex]);

  const zoomIn = useCallback(() => {
    setZoom((value) => Math.min(MAX_ZOOM, +(value + ZOOM_STEP).toFixed(2)));
  }, []);

  const zoomOut = useCallback(() => {
    setZoom((value) => {
      const next = Math.max(MIN_ZOOM, +(value - ZOOM_STEP).toFixed(2));
      if (next === 1) setPan({ x: 0, y: 0 });
      return next;
    });
  }, []);

  const toggleFullscreen = useCallback(async () => {
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen();
      } else if (shellRef.current?.requestFullscreen) {
        await shellRef.current.requestFullscreen();
      }
    } catch {
      // Fullscreen is a progressive enhancement; ignore unsupported browsers.
    }
  }, []);

  useEffect(() => {
    if (!project) return;

    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        if (document.fullscreenElement) {
          document.exitFullscreen().catch(() => {});
        } else {
          onClose();
        }
      } else if (event.key === "ArrowLeft") {
        showNext();
      } else if (event.key === "ArrowRight") {
        showPrev();
      } else if (event.key === "+" || event.key === "=") {
        zoomIn();
      } else if (event.key === "-") {
        zoomOut();
      } else if (event.key === "0") {
        resetZoom();
      } else if (event.key.toLowerCase() === "f") {
        toggleFullscreen();
      }
    };

    const handleFullscreenChange = () => setIsFullscreen(Boolean(document.fullscreenElement));

    window.addEventListener("keydown", handleKeyDown);
    document.addEventListener("fullscreenchange", handleFullscreenChange);

    return () => {
      document.body.style.overflow = originalOverflow;
      window.removeEventListener("keydown", handleKeyDown);
      document.removeEventListener("fullscreenchange", handleFullscreenChange);
    };
  }, [project, onClose, showNext, showPrev, zoomIn, zoomOut, resetZoom, toggleFullscreen]);

  // Only leave fullscreen when the viewer itself unmounts, not when the user
  // moves between images inside the viewer.
  useEffect(() => {
    return () => {
      if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    };
  }, []);

  if (!project || !activeImage) return null;

  const handlePointerDown = (event: React.PointerEvent) => {
    if (zoom <= 1) return;
    setIsDragging(true);
    dragStartRef.current = {
      x: event.clientX,
      y: event.clientY,
      panX: pan.x,
      panY: pan.y,
    };
  };

  const handlePointerMove = (event: React.PointerEvent) => {
    if (!isDragging || !dragStartRef.current || zoom <= 1) return;
    const dx = event.clientX - dragStartRef.current.x;
    const dy = event.clientY - dragStartRef.current.y;
    setPan({
      x: dragStartRef.current.panX + dx,
      y: dragStartRef.current.panY + dy,
    });
  };

  const handlePointerUp = () => {
    setIsDragging(false);
    dragStartRef.current = null;
  };

  const handleTouchStart = (event: React.TouchEvent) => {
    if (zoom > 1) return;
    const touch = event.touches[0];
    if (touch) touchStartRef.current = { x: touch.clientX, y: touch.clientY };
  };

  const handleTouchEnd = (event: React.TouchEvent) => {
    if (zoom > 1 || !touchStartRef.current) return;
    const touch = event.changedTouches[0];
    if (!touch) return;
    const dx = touchStartRef.current.x - touch.clientX;
    const dy = touchStartRef.current.y - touch.clientY;
    if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy)) {
      if (dx > 0) showNext();
      else showPrev();
    }
    touchStartRef.current = null;
  };

  const handleDoubleClick = () => {
    if (zoom > 1) {
      resetZoom();
    } else {
      setZoom(2);
    }
  };

  return (
    <div
      className="gallery-lightbox-overlay"
      role="dialog"
      aria-modal="true"
      aria-label={`${project.project_title} — صورة ${safeIndex + 1} من ${images.length}`}
      onClick={onClose}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
    >
      <div
        ref={shellRef}
        className={`gallery-lightbox-shell ${isFullscreen ? "is-fullscreen" : ""}`}
        onClick={(event) => event.stopPropagation()}
      >
        <header className="gallery-lightbox-head">
          <div className="gallery-lightbox-heading">
            <span className="lightbox-project-badge" aria-live="polite">
              {safeIndex + 1} / {images.length}
            </span>
            <div className="gallery-lightbox-titles">
              <h2 className="gallery-lightbox-title">{project.project_title}</h2>
              <p className="gallery-lightbox-meta">
                <span>
                  <i className="fa-solid fa-user-graduate" aria-hidden="true" /> {project.student_name}
                </span>
                <span>
                  <i className="fa-solid fa-book-open" aria-hidden="true" /> {project.course_title}
                </span>
                {project.round_number ? <span>الدفعة #{project.round_number}</span> : null}
              </p>
            </div>
          </div>

          <div className="gallery-lightbox-actions">
            {isAdmin && onUnpublish && (
              <button
                type="button"
                className="gallery-lightbox-icon-btn gallery-lightbox-danger-btn"
                onClick={onUnpublish}
                disabled={unpublishing}
                aria-label="إلغاء نشر المشروع من المعرض"
                title="إلغاء النشر من المعرض"
              >
                {unpublishing ? (
                  <span className="spinner-border spinner-border-sm" role="status" aria-hidden="true" />
                ) : (
                  <i className="fa-solid fa-eye-slash" aria-hidden="true" />
                )}
              </button>
            )}

            <a
              href={toSameOriginMediaUrl(activeImage.view_url)}
              target="_blank"
              rel="noopener noreferrer"
              className="gallery-lightbox-icon-btn"
              aria-label="فتح الصورة بالحجم الأصلي في تبويب جديد"
              title="فتح الصورة الأصلية"
            >
              <i className="fa-solid fa-up-right-from-square" aria-hidden="true" />
            </a>

            <button
              type="button"
              className="gallery-lightbox-icon-btn"
              onClick={toggleFullscreen}
              aria-label={isFullscreen ? "الخروج من ملء الشاشة" : "ملء الشاشة"}
              title={isFullscreen ? "الخروج من ملء الشاشة" : "ملء الشاشة"}
            >
              <i className={`fa-solid ${isFullscreen ? "fa-compress" : "fa-expand"}`} aria-hidden="true" />
            </button>

            <button
              type="button"
              className="gallery-lightbox-icon-btn"
              onClick={zoomOut}
              disabled={zoom <= MIN_ZOOM}
              aria-label="تصغير الصورة"
              title="تصغير"
            >
              <i className="fa-solid fa-magnifying-glass-minus" aria-hidden="true" />
            </button>
            <button
              type="button"
              className="gallery-lightbox-zoom-value"
              onClick={resetZoom}
              aria-label="إعادة ضبط التكبير"
              title="إعادة الضبط"
            >
              {Math.round(zoom * 100)}%
            </button>
            <button
              type="button"
              className="gallery-lightbox-icon-btn"
              onClick={zoomIn}
              disabled={zoom >= MAX_ZOOM}
              aria-label="تكبير الصورة"
              title="تكبير"
            >
              <i className="fa-solid fa-magnifying-glass-plus" aria-hidden="true" />
            </button>

            <button
              type="button"
              className="gallery-lightbox-icon-btn gallery-lightbox-close-btn"
              onClick={onClose}
              aria-label="إغلاق العارض"
              title="إغلاق"
            >
              <i className="fa-solid fa-xmark" aria-hidden="true" />
            </button>
          </div>
        </header>

        <div className="gallery-lightbox-stage">
          {images.length > 1 && (
            <button
              type="button"
              className="gallery-lightbox-nav gallery-lightbox-nav-prev"
              onClick={showPrev}
              aria-label="الصورة السابقة"
            >
              <i className="fa-solid fa-chevron-right" aria-hidden="true" />
            </button>
          )}

          <div
            className="gallery-lightbox-image-wrap"
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerLeave={handlePointerUp}
            onDoubleClick={handleDoubleClick}
            style={{
              cursor: zoom > 1 ? (isDragging ? "grabbing" : "grab") : "zoom-in",
              touchAction: zoom > 1 ? "none" : "pan-y",
            }}
          >
            {!loaded && (
              <div className="gallery-lightbox-loader" role="status" aria-live="polite">
                <span className="spinner-border" aria-hidden="true" />
                <span>جارٍ تحميل الصورة…</span>
              </div>
            )}
            <img
              key={activeImage.uuid}
              src={toSameOriginMediaUrl(activeImage.view_url)}
              alt={`${project.project_title} — ${project.student_name}`}
              className="gallery-lightbox-img"
              draggable={false}
              decoding="async"
              onLoad={() => setLoaded(true)}
              style={{
                opacity: loaded ? 1 : 0,
                transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
                transition: isDragging ? "none" : "transform 0.2s ease, opacity 0.2s ease",
              }}
            />
          </div>

          {images.length > 1 && (
            <button
              type="button"
              className="gallery-lightbox-nav gallery-lightbox-nav-next"
              onClick={showNext}
              aria-label="الصورة التالية"
            >
              <i className="fa-solid fa-chevron-left" aria-hidden="true" />
            </button>
          )}
        </div>

        {images.length > 1 && (
          <div className="gallery-lightbox-thumbs" role="tablist" aria-label="صور المشروع">
            {images.map((image, index) => (
              <button
                key={image.uuid}
                type="button"
                role="tab"
                aria-selected={index === safeIndex}
                className={`gallery-lightbox-thumb ${index === safeIndex ? "is-active" : ""}`}
                onClick={() => onChangeIndex(index)}
                aria-label={`عرض الصورة ${index + 1}`}
              >
                <Image
                  src={toSameOriginMediaUrl(image.view_url)}
                  alt=""
                  width={96}
                  height={64}
                  quality={70}
                  style={{ width: "100%", height: "100%", objectFit: "cover" }}
                />
              </button>
            ))}
          </div>
        )}

        <p className="gallery-lightbox-hint">
          استخدم الأسهم للتنقل • + / − للتكبير • اسحب الصورة عند التكبير • Esc للإغلاق
        </p>
      </div>
    </div>
  );
}
