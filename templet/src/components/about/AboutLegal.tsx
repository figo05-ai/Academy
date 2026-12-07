"use client";

import Image from "next/image";
import { useCallback, useEffect, useId, useRef, useState, type MouseEvent } from "react";
import { aboutCompanyData } from "@/data/about";
import { useScrollReveal } from "@/hooks/useScrollReveal";
import s from "./AboutLegal.module.css";

type LegalDocument = (typeof aboutCompanyData.legal.documents)[number];

const ZOOM_MIN = 1;
const ZOOM_MAX = 4;
const ZOOM_STEP = 0.5;

export default function AboutLegal() {
  const { legal } = aboutCompanyData;
  const { ref, isRevealed } = useScrollReveal<HTMLElement>({
    sectionId: legal.id,
  });

  const [activeDoc, setActiveDoc] = useState<LegalDocument | null>(null);
  const [zoom, setZoom] = useState(ZOOM_MIN);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const dialogTitleId = useId();
  const dialogDescriptionId = useId();

  const openDocument = (doc: LegalDocument) => {
    setZoom(ZOOM_MIN);
    setActiveDoc(doc);
  };

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (activeDoc && !dialog.open) {
      dialog.showModal();
      document.body.style.overflow = "hidden";
      window.setTimeout(() => closeButtonRef.current?.focus(), 0);
    }
  }, [activeDoc]);

  useEffect(
    () => () => {
      document.body.style.overflow = "";
    },
    []
  );

  const closeDialog = useCallback(() => {
    dialogRef.current?.close();
  }, []);

  const handleDialogClose = () => {
    setActiveDoc(null);
    setZoom(ZOOM_MIN);
    document.body.style.overflow = "";
  };

  const handleDialogClick = (event: MouseEvent<HTMLDialogElement>) => {
    if (event.target === event.currentTarget) closeDialog();
  };

  const zoomIn = () => {
    setZoom((current) => Math.min(ZOOM_MAX, current + ZOOM_STEP));
  };

  const zoomOut = () => {
    setZoom((current) => Math.max(ZOOM_MIN, current - ZOOM_STEP));
  };

  const canZoomIn = zoom < ZOOM_MAX;
  const canZoomOut = zoom > ZOOM_MIN;

  return (
    <section
      id={legal.id}
      ref={ref}
      className="about-section about-legal-section"
      dir="rtl"
    >
      <div className="container">
        <div
          className={`row justify-content-center mb-4 motion-reveal-up ${
            isRevealed ? "is_revealed" : ""
          }`}
        >
          <div className="col-lg-8 text-center">
            <span className="about-section-badge mb-2 d-inline-block">
              الاعتماد والتوثيق
            </span>
            <h2 className="about-section-title mb-3">{legal.heading}</h2>
            <p className={s.lead}>
              يمكنك الاطلاع على نسخ المستندات الرسمية للشركة وتكبيرها لقراءة
              البيانات بوضوح.
            </p>
            <div className={s.statusPill}>
              <span className={s.statusDot} aria-hidden="true"></span>
              <span>{legal.officialStatus}</span>
              <i
                className="fas fa-shield-halved"
                style={{ color: "var(--accent-emerald)" }}
                aria-hidden="true"
              ></i>
            </div>
          </div>
        </div>

        <div className={s.grid}>
          {legal.documents.map((doc, idx) => (
            <article
              key={doc.id}
              className={`${s.card} motion-reveal-up ${
                isRevealed ? "is_revealed" : ""
              }`}
              style={{
                transitionDelay: isRevealed ? `${80 + idx * 70}ms` : "0ms",
              }}
            >
              <button
                type="button"
                className={s.previewButton}
                onClick={() => openDocument(doc)}
                aria-haspopup="dialog"
                aria-label={`عرض ${doc.title} في عارض المستندات`}
              >
                <span className={s.previewPaper}>
                  <Image
                    src={doc.image}
                    alt={doc.imageAlt}
                    width={doc.imageWidth}
                    height={doc.imageHeight}
                    sizes="(max-width: 767px) 92vw, 460px"
                    className={s.previewImage}
                  />
                </span>
                <span className={s.previewOverlay} aria-hidden="true">
                  <i className="fas fa-magnifying-glass-plus"></i>
                  عرض المستند
                </span>
              </button>

              <div className={s.cardBody}>
                <div className={s.badgeRow}>
                  <span className={s.docBadge}>
                    <i className="fas fa-file-shield" aria-hidden="true"></i>
                    وثيقة رسمية
                  </span>
                  <span className={s.docIcon} aria-hidden="true">
                    <i className={`fas ${doc.icon}`}></i>
                  </span>
                </div>

                <h3 className={s.cardTitle}>{doc.title}</h3>
                <p className={s.cardDesc}>{doc.description}</p>

                <div className={s.cardFooter}>
                  <button
                    type="button"
                    className={s.openButton}
                    onClick={() => openDocument(doc)}
                    aria-haspopup="dialog"
                    aria-label={`عرض المستند — ${doc.title}`}
                  >
                    <span>عرض المستند</span>
                    <i
                      className="fas fa-up-right-and-down-left-from-center"
                      aria-hidden="true"
                    ></i>
                  </button>
                  <span className={s.cardHint}>
                    <i className="fas fa-magnifying-glass" aria-hidden="true"></i>
                    يدعم العرض والتكبير للقراءة
                  </span>
                </div>
              </div>
            </article>
          ))}
        </div>

        <p className={s.sectionNote}>
          <i className="fas fa-circle-info" aria-hidden="true"></i>
          المستندات معروضة للاطلاع مع الحفاظ على الحجب الموجود في النسخ الأصلية.
          النشر النهائي للعامة يتم بعد اعتماد المالك للنسخ العامة.
        </p>
      </div>

      <dialog
        ref={dialogRef}
        className={s.dialog}
        style={
          activeDoc
            ? {
                width: `min(1120px, max(520px, ${activeDoc.imageWidth + 64}px), calc(100vw - 1rem))`,
              }
            : undefined
        }
        aria-labelledby={dialogTitleId}
        aria-describedby={dialogDescriptionId}
        onClose={handleDialogClose}
        onClick={handleDialogClick}
      >
        {activeDoc && (
          <div className={s.panel}>
            <div className={s.dialogHeader}>
              <div className={s.dialogTitleWrap}>
                <span className={s.dialogIcon} aria-hidden="true">
                  <i className={`fas ${activeDoc.icon}`}></i>
                </span>
                <div>
                  <h2 id={dialogTitleId} className={s.dialogTitle}>
                    {activeDoc.title}
                  </h2>
                  <p id={dialogDescriptionId} className={s.dialogSubtitle}>
                    نسخة رسمية للاطلاع — استخدم أدوات التكبير لقراءة البيانات.
                  </p>
                </div>
              </div>
              <button
                ref={closeButtonRef}
                type="button"
                className={s.closeBtn}
                onClick={closeDialog}
                aria-label="إغلاق عارض المستند"
              >
                <i className="fas fa-xmark" aria-hidden="true"></i>
              </button>
            </div>

            <div className={s.toolbar} role="group" aria-label="أدوات عرض المستند">
              <div className={s.zoomGroup}>
                <button
                  type="button"
                  className={s.zoomBtn}
                  onClick={zoomOut}
                  disabled={!canZoomOut}
                  aria-label="تصغير المستند"
                >
                  <i className="fas fa-minus" aria-hidden="true"></i>
                </button>
                <span className={s.zoomValue} aria-live="polite" dir="ltr">
                  {Math.round(zoom * 100)}%
                </span>
                <button
                  type="button"
                  className={s.zoomBtn}
                  onClick={zoomIn}
                  disabled={!canZoomIn}
                  aria-label="تكبير المستند"
                >
                  <i className="fas fa-plus" aria-hidden="true"></i>
                </button>
              </div>

              <button
                type="button"
                className={s.resetBtn}
                onClick={() => setZoom(ZOOM_MIN)}
                disabled={zoom === ZOOM_MIN}
              >
                <i className="fas fa-arrows-to-dot" aria-hidden="true"></i>
                ملاءمة الحجم
              </button>
            </div>

            <div className={s.viewerScroll}>
              <Image
                src={activeDoc.image}
                alt={activeDoc.imageAlt}
                width={activeDoc.imageWidth}
                height={activeDoc.imageHeight}
                sizes="(max-width: 767px) 100vw, 1050px"
                unoptimized
                className={s.viewerImage}
                style={{
                  width: `calc(${zoom} * min(100%, ${activeDoc.imageWidth}px))`,
                  maxWidth: "none",
                  height: "auto",
                }}
                draggable={false}
              />
            </div>

            <div className={s.dialogFooter}>
              <span>
                <i className="fas fa-circle-info" aria-hidden="true"></i>
                استخدم أزرار التكبير والتمرير لقراءة تفاصيل المستند.
              </span>
              <span>
                <kbd>Esc</kbd>
                للإغلاق
              </span>
            </div>
          </div>
        )}
      </dialog>
    </section>
  );
}
