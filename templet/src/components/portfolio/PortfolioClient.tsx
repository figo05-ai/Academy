"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import PortfolioLightbox, { type PortfolioImageItem } from "./PortfolioLightbox";
import WhyChooseUsSection from "@/components/about/WhyChooseUsSection";
import { footerCompanyInfo } from "@/data/footer";

interface PortfolioClientProps {
  landscapeImages: PortfolioImageItem[];
  irrigationImages: PortfolioImageItem[];
}

const INITIAL_LANDSCAPE_COUNT = 15;
const LANDSCAPE_STEP = 18;
const INITIAL_IRRIGATION_COUNT = 12;
const IRRIGATION_STEP = 12;

export default function PortfolioClient({
  landscapeImages,
  irrigationImages,
}: PortfolioClientProps) {
  const [landscapeCount, setLandscapeCount] = useState(INITIAL_LANDSCAPE_COUNT);
  const [irrigationCount, setIrrigationCount] = useState(INITIAL_IRRIGATION_COUNT);
  const [lightboxState, setLightboxState] = useState<{
    collection: "landscape" | "irrigation";
    index: number;
  } | null>(null);

  const visibleLandscape = landscapeImages.slice(0, landscapeCount);
  const visibleIrrigation = irrigationImages.slice(0, irrigationCount);

  const featuredLandscape = visibleLandscape[0];
  const complementaryLandscape = visibleLandscape.slice(1, 3);
  const gridLandscape = visibleLandscape.slice(3);

  const landscapePreviewSrc = landscapeImages[0]?.src || "/images/projects/1.webp";
  const irrigationPreviewSrc = irrigationImages[0]?.src || "/images/Irrigation_Images/01.webp";

  const activeImages =
    lightboxState?.collection === "landscape"
      ? landscapeImages
      : lightboxState?.collection === "irrigation"
      ? irrigationImages
      : [];

  const activeAltPrefix =
    lightboxState?.collection === "landscape"
      ? "تصميم لآندسكيب"
      : "تصميم شبكة ري";

  return (
    <div dir="rtl" className="d-flex flex-column min-vh-100">
      <Header />

      <main className="flex-grow-1" style={{ backgroundColor: "#F8FAF9" }}>
        {/* 1. Hero / Portfolio Introduction */}
        <section
          className="py-5 border-bottom"
          style={{
            background: "linear-gradient(180deg, #FFFFFF 0%, #F3F7F5 100%)",
          }}
        >
          <div className="container py-4">
            <div className="text-center mx-auto" style={{ maxWidth: "780px" }}>
              <span
                className="d-inline-block text-uppercase fw-semibold mb-3 px-3 py-1 rounded-pill"
                style={{
                  fontSize: "0.78rem",
                  letterSpacing: "0.08em",
                  color: "#1F5E48",
                  backgroundColor: "rgba(31, 94, 72, 0.08)",
                }}
              >
                LANDSCAPE TECHNICAL OFFICE — PORTFOLIO
              </span>

              <h1
                className="fw-bold mb-2"
                style={{
                  color: "#1F5E48",
                  fontSize: "clamp(2rem, 4vw, 3rem)",
                }}
              >
                سابقة أعمالنا
              </h1>

              <h2
                className="fw-semibold mb-3"
                style={{
                  color: "#2C3E35",
                  fontSize: "clamp(1.2rem, 2.2vw, 1.6rem)",
                }}
              >
                من الفكرة إلى تصميم ينبض بالحياة
              </h2>

              <p
                className="text-muted mb-5 mx-auto"
                style={{ fontSize: "1.05rem", lineHeight: 1.8, maxWidth: "680px" }}
              >
                نؤمن أن كل مساحة تحمل فرصة للإبداع، وأن التصميم الناجح يجمع بين الجمال والدقة الهندسية والوظيفة العملية. اكتشف مجموعة من أعمالنا في تصميم اللآندسكيب وشبكات الري.
              </p>
            </div>

            {/* Two Visual Navigation Previews */}
            <div className="row g-4 justify-content-center mx-auto" style={{ maxWidth: "920px" }}>
              <div className="col-12 col-md-6">
                <a
                  href="#landscape"
                  className="d-block bg-white rounded-4 border shadow-sm overflow-hidden text-decoration-none h-100"
                  style={{ transition: "transform 0.22s ease, box-shadow 0.22s ease" }}
                >
                  <div
                    className="w-100 overflow-hidden"
                    style={{ position: "relative", aspectRatio: "16 / 9", backgroundColor: "#EBF1EE" }}
                  >
                    <Image
                      src={landscapePreviewSrc}
                      alt="تصميم اللآندسكيب"
                      fill
                      sizes="(max-width: 768px) 100vw, 460px"
                      quality={90}
                      priority
                      style={{ objectFit: "cover" }}
                    />
                  </div>
                  <div className="p-3 d-flex align-items-center justify-content-between">
                    <span className="fw-bold" style={{ color: "#1F5E48", fontSize: "1.1rem" }}>
                      تصميم اللآندسكيب
                    </span>
                    <span className="small text-muted">
                      {landscapeImages.length} صورة <i className="fa-solid fa-arrow-down ms-1" aria-hidden="true"></i>
                    </span>
                  </div>
                </a>
              </div>

              <div className="col-12 col-md-6">
                <a
                  href="#irrigation"
                  className="d-block bg-white rounded-4 border shadow-sm overflow-hidden text-decoration-none h-100"
                  style={{ transition: "transform 0.22s ease, box-shadow 0.22s ease" }}
                >
                  <div
                    className="w-100 overflow-hidden d-flex align-items-center justify-content-center"
                    style={{ position: "relative", aspectRatio: "16 / 9", backgroundColor: "#F3F6F4" }}
                  >
                    <Image
                      src={irrigationPreviewSrc}
                      alt="تصميم شبكات الري"
                      fill
                      sizes="(max-width: 768px) 100vw, 460px"
                      quality={90}
                      priority
                      style={{ objectFit: "contain" }}
                    />
                  </div>
                  <div className="p-3 d-flex align-items-center justify-content-between">
                    <span className="fw-bold" style={{ color: "#1F5E48", fontSize: "1.1rem" }}>
                      تصميم شبكات الري
                    </span>
                    <span className="small text-muted">
                      {irrigationImages.length} صورة <i className="fa-solid fa-arrow-down ms-1" aria-hidden="true"></i>
                    </span>
                  </div>
                </a>
              </div>
            </div>
          </div>
        </section>

        {/* 1b. Design Services Introduction */}
        <section id="services" className="py-5 border-bottom bg-white" style={{ scrollMarginTop: "96px" }}>
          <div className="container py-3">
            <div className="text-center mx-auto mb-5" style={{ maxWidth: "760px" }}>
              <span className="d-inline-block fw-semibold mb-2 px-3 py-1 rounded-pill" style={{ color: "#1F5E48", backgroundColor: "rgba(31, 94, 72, 0.08)" }}>
                خدمات التصميم
              </span>
              <h2 className="fw-bold mb-3" style={{ color: "#1F5E48", fontSize: "clamp(1.6rem, 3vw, 2.2rem)" }}>
                حلول تصميم متكاملة للآندسكيب وشبكات الري
              </h2>
              <p className="text-muted mb-0" style={{ lineHeight: 1.8 }}>
                من الفكرة والتصميم اليدوي إلى المخططات التنفيذية والإظهار الواقعي، نقدم خدمة تصميم هندسية متخصصة للشركات والأفراد.
              </p>
            </div>

            <div className="row g-4 justify-content-center">
              <div className="col-md-6">
                <a href="#landscape" className="d-block h-100 bg-white rounded-4 border shadow-sm overflow-hidden text-decoration-none">
                  <div className="position-relative" style={{ aspectRatio: "16 / 9", backgroundColor: "#EBF1EE" }}>
                    <Image src={landscapePreviewSrc} alt="خدمة تصميم اللآندسكيب" fill sizes="(max-width: 768px) 100vw, 50vw" quality={85} style={{ objectFit: "cover" }} />
                  </div>
                  <div className="p-4">
                    <h3 className="h5 fw-bold mb-2" style={{ color: "#1F5E48" }}>تصميم اللآندسكيب</h3>
                    <p className="text-muted small mb-0" style={{ lineHeight: 1.7 }}>
                      تخطيط المساحات، توزيع النباتات، الهاردسكيب والسوفتسكيب، والمخططات التنفيذية والإظهار ثلاثي الأبعاد.
                    </p>
                  </div>
                </a>
              </div>
              <div className="col-md-6">
                <a href="#irrigation" className="d-block h-100 bg-white rounded-4 border shadow-sm overflow-hidden text-decoration-none">
                  <div className="position-relative" style={{ aspectRatio: "16 / 9", backgroundColor: "#F3F6F4" }}>
                    <Image src={irrigationPreviewSrc} alt="خدمة تصميم شبكات الري" fill sizes="(max-width: 768px) 100vw, 50vw" quality={85} style={{ objectFit: "contain" }} />
                  </div>
                  <div className="p-4">
                    <h3 className="h5 fw-bold mb-2" style={{ color: "#1F5E48" }}>تصميم شبكات الري</h3>
                    <p className="text-muted small mb-0" style={{ lineHeight: 1.7 }}>
                      تصميم الشبكات الرئيسية والفرعية، الحسابات الهيدروليكية، ومحطات الرفع وأنظمة التحكم.
                    </p>
                  </div>
                </a>
              </div>
            </div>
          </div>
        </section>

        {/* 2. Landscape Design Gallery */}
        <section
          id="landscape"
          className="py-5"
          style={{ scrollMarginTop: "96px" }}
        >
          <div className="container py-3">
            <div className="mb-4">
              <span
                className="d-inline-block text-uppercase fw-semibold mb-2"
                style={{ fontSize: "0.8rem", letterSpacing: "0.08em", color: "#1F5E48" }}
              >
                01 / LANDSCAPE DESIGN
              </span>
              <h2 className="fw-bold mb-2" style={{ color: "#1F5E48", fontSize: "clamp(1.6rem, 3vw, 2.2rem)" }}>
                تصميمات اللآندسكيب
              </h2>
              <p className="text-muted mb-0" style={{ maxWidth: "680px", lineHeight: 1.75 }}>
                مساحات تنبض بالحياة، وتفاصيل تجمع بين الطبيعة والإبداع. تصفّح أعمالنا واستكشف كيف تتحول الأفكار إلى رؤى تصميمية متكاملة.
              </p>
            </div>

            {landscapeImages.length > 0 && (
              <>
                {/* Editorial Featured Row: 1 Large + 2 Complementary */}
                <div className="row g-4 mb-4">
                  {featuredLandscape && (
                    <div className="col-12 col-lg-8">
                      <button
                        type="button"
                        onClick={() => setLightboxState({ collection: "landscape", index: 0 })}
                        aria-label={`عرض تصميم لآندسكيب ${featuredLandscape.filename}`}
                        className="w-100 h-100 p-2 bg-white rounded-4 border shadow-sm d-block overflow-hidden"
                        style={{ cursor: "pointer" }}
                      >
                        <div
                          className="w-100 h-100 rounded-3 overflow-hidden"
                          style={{ position: "relative", aspectRatio: "16 / 9", backgroundColor: "#EBF1EE" }}
                        >
                          <Image
                            src={featuredLandscape.src}
                            alt={`تصميم لآندسكيب - ${featuredLandscape.filename}`}
                            fill
                            sizes="(max-width: 992px) 100vw, 66vw"
                            quality={90}
                            loading="eager"
                            style={{ objectFit: "cover" }}
                          />
                        </div>
                      </button>
                    </div>
                  )}

                  {complementaryLandscape.length > 0 && (
                    <div className="col-12 col-lg-4 d-flex flex-column gap-4">
                      {complementaryLandscape.map((img, i) => (
                        <button
                          key={img.src}
                          type="button"
                          onClick={() => setLightboxState({ collection: "landscape", index: i + 1 })}
                          aria-label={`عرض تصميم لآندسكيب ${img.filename}`}
                          className="w-100 p-2 bg-white rounded-4 border shadow-sm d-block flex-grow-1"
                          style={{ cursor: "pointer" }}
                        >
                          <div
                            className="w-100 h-100 rounded-3 overflow-hidden"
                            style={{ position: "relative", aspectRatio: "16 / 9", backgroundColor: "#EBF1EE" }}
                          >
                            <Image
                              src={img.src}
                              alt={`تصميم لآندسكيب - ${img.filename}`}
                              fill
                              sizes="(max-width: 992px) 100vw, 33vw"
                              quality={90}
                              loading="eager"
                              style={{ objectFit: "cover" }}
                            />
                          </div>
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                {/* Balanced 3-Column Grid */}
                <div className="row g-4">
                  {gridLandscape.map((img, idx) => (
                    <div key={img.src} className="col-12 col-md-6 col-lg-4">
                      <button
                        type="button"
                        onClick={() => setLightboxState({ collection: "landscape", index: idx + 3 })}
                        aria-label={`عرض تصميم لآندسكيب ${img.filename}`}
                        className="w-100 p-2 bg-white rounded-4 border shadow-sm d-block"
                        style={{
                          cursor: "pointer",
                          transition: "transform 0.22s ease, box-shadow 0.22s ease",
                        }}
                      >
                        <div
                          className="w-100 rounded-3 overflow-hidden"
                          style={{ position: "relative", aspectRatio: "16 / 9", backgroundColor: "#EBF1EE" }}
                        >
                          <Image
                            src={img.src}
                            alt={`تصميم لآندسكيب - ${img.filename}`}
                            fill
                            sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                            quality={90}
                            loading={idx < 6 ? "eager" : "lazy"}
                            style={{ objectFit: "cover" }}
                          />
                        </div>
                      </button>
                    </div>
                  ))}
                </div>

                {landscapeCount < landscapeImages.length && (
                  <div className="text-center mt-5">
                    <button
                      type="button"
                      onClick={() => setLandscapeCount((c) => c + LANDSCAPE_STEP)}
                      className="btn px-5 py-2 rounded-pill fw-semibold"
                      style={{ backgroundColor: "#1F5E48", color: "#FFFFFF", border: "none" }}
                    >
                      عرض المزيد ({landscapeImages.length - landscapeCount})
                    </button>
                  </div>
                )}
              </>
            )}
          </div>
        </section>

        {/* 3. Irrigation Design Gallery */}
        <section
          id="irrigation"
          className="py-5 bg-white border-top border-bottom"
          style={{ scrollMarginTop: "96px" }}
        >
          <div className="container py-3">
            <div className="mb-4">
              <span
                className="d-inline-block text-uppercase fw-semibold mb-2"
                style={{ fontSize: "0.8rem", letterSpacing: "0.08em", color: "#1F5E48" }}
              >
                02 / IRRIGATION DESIGN
              </span>
              <h2 className="fw-bold mb-2" style={{ color: "#1F5E48", fontSize: "clamp(1.6rem, 3vw, 2.2rem)" }}>
                تصميمات شبكات الري
              </h2>
              <p className="text-muted mb-0" style={{ maxWidth: "680px", lineHeight: 1.75 }}>
                خلف كل مساحة خضراء ناجحة تخطيط هندسي دقيق. شاهد نماذج من تصميمات شبكات الري التي توضح توزيع الشبكات والتفاصيل الفنية للمشروعات.
              </p>
            </div>

            {irrigationImages.length > 0 && (
              <>
                <div className="row g-4">
                  {visibleIrrigation.map((img, idx) => (
                    <div key={img.src} className="col-12 col-md-6 col-lg-4">
                      <button
                        type="button"
                        onClick={() => setLightboxState({ collection: "irrigation", index: idx })}
                        aria-label={`عرض تصميم شبكة الري ${img.filename}`}
                        className="w-100 p-2 bg-white rounded-4 border shadow-sm d-block"
                        style={{
                          cursor: "pointer",
                          transition: "transform 0.22s ease, box-shadow 0.22s ease",
                        }}
                      >
                        <div
                          className="w-100 rounded-3 overflow-hidden d-flex align-items-center justify-content-center"
                          style={{ position: "relative", aspectRatio: "16 / 10", backgroundColor: "#F3F6F4" }}
                        >
                          <Image
                            src={img.src}
                            alt={`تصميم شبكة ري - ${img.filename}`}
                            fill
                            sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                            quality={90}
                            loading={idx < 6 ? "eager" : "lazy"}
                            style={{ objectFit: "contain" }}
                          />
                        </div>
                      </button>
                    </div>
                  ))}
                </div>

                {irrigationCount < irrigationImages.length && (
                  <div className="text-center mt-5">
                    <button
                      type="button"
                      onClick={() => setIrrigationCount((c) => c + IRRIGATION_STEP)}
                      className="btn px-5 py-2 rounded-pill fw-semibold"
                      style={{ backgroundColor: "#1F5E48", color: "#FFFFFF", border: "none" }}
                    >
                      عرض المزيد ({irrigationImages.length - irrigationCount})
                    </button>
                  </div>
                )}
              </>
            )}
          </div>
        </section>

        <WhyChooseUsSection />

        {/* 4. Final Contact Section */}
        <section
          id="contact"
          className="py-5"
          style={{
            scrollMarginTop: "96px",
            background: "linear-gradient(180deg, #F3F7F5 0%, #E8F0EC 100%)",
          }}
        >
          <div className="container py-4 text-center">
            <div className="mx-auto" style={{ maxWidth: "680px" }}>
              <h2 className="fw-bold mb-3" style={{ color: "#1F5E48", fontSize: "clamp(1.6rem, 3vw, 2.25rem)" }}>
                لديك مشروع في ذهنك؟
              </h2>
              <p className="text-muted mb-4" style={{ fontSize: "1.05rem", lineHeight: 1.8 }}>
                شاركنا رؤيتك، ودعنا نحولها إلى تصميم هندسي يجمع بين الجمال والكفاءة والاهتمام بأدق التفاصيل.
              </p>
              <a
                href={`${footerCompanyInfo.whatsappUrl}?text=${encodeURIComponent("مرحباً، أود استشارة تصميم مشروع لآندسكيب / شبكات ري")}`}
                target="_blank"
                rel="noopener noreferrer"
                className="btn px-5 py-3 rounded-pill fw-bold shadow-sm"
                style={{
                  backgroundColor: "#1F5E48",
                  color: "#FFFFFF",
                  fontSize: "1.05rem",
                }}
              >
                تواصل عبر واتساب
                <i className="fa-brands fa-whatsapp ms-2" aria-hidden="true"></i>
              </a>
              <p className="text-muted small mt-3 mb-0">
                سيتم فتح واتساب برسالة جاهزة؛ الإرسال يتم من تطبيق واتساب.
              </p>
            </div>
          </div>
        </section>
      </main>

      <Footer />

      {/* Shared Lightbox */}
      <PortfolioLightbox
        images={activeImages}
        activeIndex={lightboxState?.index ?? null}
        altPrefix={activeAltPrefix}
        onClose={() => setLightboxState(null)}
        onChangeIndex={(newIndex) =>
          setLightboxState((prev) => (prev ? { ...prev, index: newIndex } : null))
        }
      />
    </div>
  );
}
