"use client";

import Link from "next/link";
import { aboutCompanyData } from "@/data/about";
import { useScrollReveal } from "@/hooks/useScrollReveal";

export default function AboutContact() {
  const { contact } = aboutCompanyData;
  const { ref, isRevealed } = useScrollReveal<HTMLElement>({
    sectionId: contact.id,
  });

  return (
    <section
      id={contact.id}
      ref={ref}
      className="about-section about-contact-section"
      dir="rtl"
    >
      <div className="container">
        <div
          className={`row justify-content-center mb-5 motion-reveal-up ${
            isRevealed ? "is_revealed" : ""
          }`}
        >
          <div className="col-lg-8 text-center">
            <span className="about-section-badge mb-2 d-inline-block">قنوات الاتصال المباشرة</span>
            <h2 className="about-section-title mb-2">{contact.heading}</h2>
            <p className="about-section-subtitle text-muted mx-auto mb-0">
              {contact.subtitle}
            </p>
          </div>
        </div>

        <div className="row g-4 justify-content-center">
          {/* WhatsApp Card */}
          <div className="col-md-6 col-lg-4">
            <div
              className={`about-contact-card p-4 text-center h-100 d-flex flex-column align-items-center motion-reveal-up motion-card-hover ${
                isRevealed ? "is_revealed" : ""
              }`}
              style={{
                transitionDelay: isRevealed ? "80ms" : "0ms",
              }}
            >
              <div className="about-contact-icon mb-3" aria-hidden="true">
                <i className="fab fa-whatsapp"></i>
              </div>
              <h3 className="about-contact-card-title mb-2">واتساب خدمة العملاء</h3>
              <p className="about-contact-card-desc text-muted small mb-3">
                تواصل مباشر مع فريق المكتب الفني عبر واتساب
              </p>
              <div className="mt-auto">
                <a
                  href={contact.whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  dir="ltr"
                  className="about-contact-link fw-bold"
                >
                  {contact.phone}
                </a>
              </div>
            </div>
          </div>

          {/* Email Card */}
          <div className="col-md-6 col-lg-4">
            <div
              className={`about-contact-card p-4 text-center h-100 d-flex flex-column align-items-center motion-reveal-up motion-card-hover ${
                isRevealed ? "is_revealed" : ""
              }`}
              style={{
                transitionDelay: isRevealed ? "150ms" : "0ms",
              }}
            >
              <div className="about-contact-icon mb-3" aria-hidden="true">
                <i className="fas fa-envelope"></i>
              </div>
              <h3 className="about-contact-card-title mb-2">البريد الإلكتروني</h3>
              <p className="about-contact-card-desc text-muted small mb-3">
                لاستقبال المراسلات الرسمية واستفسارات الشركات
              </p>
              <div className="mt-auto">
                <a
                  href={`mailto:${contact.email}`}
                  dir="ltr"
                  className="about-contact-link fw-bold"
                >
                  {contact.email}
                </a>
              </div>
            </div>
          </div>

          {/* Facebook Card */}
          <div className="col-md-6 col-lg-4">
            <div
              className={`about-contact-card p-4 text-center h-100 d-flex flex-column align-items-center motion-reveal-up motion-card-hover ${
                isRevealed ? "is_revealed" : ""
              }`}
              style={{
                transitionDelay: isRevealed ? "220ms" : "0ms",
              }}
            >
              <div className="about-contact-icon mb-3" aria-hidden="true">
                <i className="fab fa-facebook-f"></i>
              </div>
              <h3 className="about-contact-card-title mb-2">الصفحة الرسمية</h3>
              <p className="about-contact-card-desc text-muted small mb-3">
                متابعة أحدث الأخبار والأنشطة والورش المجانية
              </p>
              <div className="mt-auto">
                <a
                  href={contact.facebookUrl}
                  target="_blank"
                  rel="me noopener noreferrer"
                  className="about-contact-link fw-bold"
                >
                  المكتب الفني على فيسبوك
                  <i className="fas fa-external-link-alt ms-1 small" aria-hidden="true"></i>
                </a>
              </div>
            </div>
          </div>
        </div>

        {/* CTA to Full Contact Page */}
        <div className="row justify-content-center mt-5">
          <div className="col-lg-8 text-center">
            <div
              className={`about-contact-cta-box p-4 p-md-5 motion-reveal-up motion-card-hover ${
                isRevealed ? "is_revealed" : ""
              }`}
              style={{
                transitionDelay: isRevealed ? "260ms" : "0ms",
              }}
            >
              <h3 className="about-contact-cta-title mb-2">
                هل لديك استفسار محدد أو ترغب في إرسال طلب تدريب أو تصميم؟
              </h3>
              <p className="text-muted mb-4">
                يمكنك ملء نموذج التواصل المفصل عبر صفحة الاتصال وسيقوم فريقنا بالرد عليك مباشرة.
              </p>
              <Link href={contact.contactPageHref} className="btn_1 about-contact-cta-btn d-inline-flex align-items-center justify-content-center gap-2">
                <span>الانتقال إلى صفحة التواصل الكاملة</span>
                <i className="fas fa-arrow-left" aria-hidden="true"></i>
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
