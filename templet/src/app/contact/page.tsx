"use client";

import Header from "@/components/Header";
import Footer from "@/components/Footer";
import Breadcrumb from "@/components/Breadcrumb";
import { useState, FormEvent } from "react";
import { footerCompanyInfo } from "@/data/footer";
import { ACADEMY_SOCIAL_LINKS } from "@/data/social";

export default function ContactPage() {
  const [sent, setSent] = useState(false);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setSent(true);
    setTimeout(() => setSent(false), 5000);
  };

  return (
    <main className="main-wrapper" dir="rtl">
      <Header />
      <Breadcrumb title="تواصل معنا" items={[]} />

      <section className="section_padding" dir="rtl">
        <div className="container" dir="rtl">
          <div className="row g-4 align-items-start">
            <div className="col-lg-5 mb-4 text-start">
              <div className="section_title_area text-start mb-4">
                <span className="heading_subtitle">{footerCompanyInfo.name}</span>
                <h2 className="mt-2">تواصل معنا مباشرة</h2>
                <p className="text-muted mt-2">
                  نتشرف بالتواصل معكم والرد على كافة استفساراتكم حول برامجنا التدريبية المتخصصة ومواعيد الدورات القادمة.
                </p>
              </div>

              <div className="contact_details_list mt-4">
                <div className="contact_detail_item mb-3 d-flex align-items-center gap-3">
                  <div className="contact_icon_badge">
                    <i className="fa-solid fa-phone text-success"></i>
                  </div>
                  <div>
                    <span className="contact_label text-muted d-block" style={{ fontSize: "12px" }}>الهاتف المباشر</span>
                    <a href={`tel:${footerCompanyInfo.phoneRaw}`} dir="ltr" className="contact_val text-dark fw-bold text-decoration-none" style={{ fontSize: "15px" }}>
                      {footerCompanyInfo.phone}
                    </a>
                  </div>
                </div>

                <div className="contact_detail_item mb-3 d-flex align-items-center gap-3">
                  <div className="contact_icon_badge" style={{ background: "rgba(37, 211, 102, 0.12)" }}>
                    <i className="fa-brands fa-whatsapp" style={{ color: "#25D366", fontSize: "20px" }}></i>
                  </div>
                  <div>
                    <span className="contact_label text-muted d-block" style={{ fontSize: "12px" }}>واتساب خدمة العملاء</span>
                    <a href={footerCompanyInfo.whatsappUrl} target="_blank" rel="noopener noreferrer" dir="ltr" className="contact_val text-decoration-none fw-bold" style={{ color: "#154A30", fontSize: "15px" }}>
                      {footerCompanyInfo.phone}
                    </a>
                  </div>
                </div>

                <div className="contact_detail_item mb-3 d-flex align-items-center gap-3">
                  <div className="contact_icon_badge">
                    <i className="fa-solid fa-envelope text-success"></i>
                  </div>
                  <div>
                    <span className="contact_label text-muted d-block" style={{ fontSize: "12px" }}>البريد الإلكتروني</span>
                    <a href={`mailto:${footerCompanyInfo.email}`} className="contact_val text-dark fw-bold text-decoration-none" style={{ fontSize: "15px" }}>
                      {footerCompanyInfo.email}
                    </a>
                  </div>
                </div>

                <div className="contact_detail_item mb-3 d-flex align-items-center gap-3">
                  <div className="contact_icon_badge">
                    <i className="fa-solid fa-location-dot text-success"></i>
                  </div>
                  <div>
                    <span className="contact_label text-muted d-block" style={{ fontSize: "12px" }}>المقر الرئيسي</span>
                    <span className="contact_val text-dark fw-bold" style={{ fontSize: "15px" }}>
                      جمهورية مصر العربية
                    </span>
                  </div>
                </div>
              </div>

              {/* Social Media Section */}
              <div className="contact_social_box mt-4 pt-3 border-top">
                <h5 className="mb-3" style={{ fontSize: "16px", fontWeight: "700" }}>
                  تابعنا على وسائل التواصل الاجتماعي:
                </h5>
                <div className="d-flex flex-wrap gap-2">
                  {ACADEMY_SOCIAL_LINKS.map((item) => (
                    <a
                      key={item.id}
                      href={item.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn btn-sm btn-outline-success d-inline-flex align-items-center gap-2"
                      style={{ borderRadius: "8px", fontSize: "12.5px" }}
                      title={item.name}
                    >
                      <i className={item.icon}></i>
                      <span>{item.name}</span>
                    </a>
                  ))}
                </div>
              </div>
            </div>

            <div className="col-lg-7 text-start">
              <div className="card p-4 p-md-5 border-0 shadow-sm" style={{ borderRadius: "16px" }}>
                {sent && (
                  <div className="alert alert-success">
                    تم إرسال رسالتكم بنجاح! سيتواصل معكم فريق العمل في أقرب وقت.
                  </div>
                )}
                <form onSubmit={handleSubmit} dir="rtl">
                  <div className="row">
                    <div className="col-md-6 mb-3">
                      <label className="form-label">الاسم بالكامل</label>
                      <input type="text" required className="form-control" placeholder="أدخل اسمك الكريم" />
                    </div>
                    <div className="col-md-6 mb-3">
                      <label className="form-label">البريد الإلكتروني</label>
                      <input
                        type="email"
                        required
                        className="form-control"
                        placeholder="example@mail.com"
                        dir="ltr"
                      />
                    </div>
                  </div>
                  <div className="row">
                    <div className="col-md-6 mb-3">
                      <label className="form-label">رقم الهاتف / الواتساب</label>
                      <input type="tel" className="form-control" placeholder="010XXXXXXXX" dir="ltr" />
                    </div>
                    <div className="col-md-6 mb-3">
                      <label className="form-label">موضوع الرسالة</label>
                      <input type="text" required className="form-control" placeholder="استفسار عن الدورات التدريبية" />
                    </div>
                  </div>
                  <div className="mb-3">
                    <label className="form-label">نص الرسالة</label>
                    <textarea
                      rows={5}
                      required
                      className="form-control"
                      placeholder="اكتب استفسارك أو تفاصيل رسالتك هنا..."
                    ></textarea>
                  </div>
                  <button type="submit" className="btn_1 mt-2">
                    <span>إرسال الرسالة</span>
                    <i className="fas fa-paper-plane me-2 ms-0" aria-hidden="true"></i>
                  </button>
                </form>
              </div>
            </div>
          </div>
        </div>
      </section>

      <Footer />
    </main>
  );
}
