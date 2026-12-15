"use client";

import Header from "@/components/Header";
import Footer from "@/components/Footer";
import Breadcrumb from "@/components/Breadcrumb";
import { useRef, useState, FormEvent } from "react";
import { footerCompanyInfo } from "@/data/footer";
import { ACADEMY_SOCIAL_LINKS } from "@/data/social";

const FORMSUBMIT_ENDPOINT =
  "https://formsubmit.co/ajax/info@landscape-tech-office.com";

type SendStatus = "idle" | "sending" | "success" | "activation" | "error";

export default function ContactPage() {
  const formRef = useRef<HTMLFormElement>(null);
  const [sendStatus, setSendStatus] = useState<SendStatus>("idle");
  const [feedback, setFeedback] = useState<string | null>(null);
  const [whatsappSent, setWhatsappSent] = useState(false);

  const buildMessage = (data: FormData) =>
    [
      `الاسم: ${data.get("name") || ""}`,
      `البريد الإلكتروني: ${data.get("email") || ""}`,
      `رقم الهاتف / الواتساب: ${data.get("phone") || ""}`,
      `الموضوع: ${data.get("subject") || ""}`,
      "",
      `${data.get("message") || ""}`,
    ].join("\n");

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = formRef.current;
    if (!form) return;

    const data = new FormData(form);
    if (String(data.get("_honey") || "").trim() !== "") return;

    const name = String(data.get("name") || "").trim();
    const email = String(data.get("email") || "").trim();
    const phone = String(data.get("phone") || "").trim();
    const subject = String(data.get("subject") || "").trim();
    const message = String(data.get("message") || "").trim();

    setSendStatus("sending");
    setFeedback(null);
    setWhatsappSent(false);

    try {
      const response = await fetch(FORMSUBMIT_ENDPOINT, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify({
          name,
          email,
          phone,
          subject,
          message,
          _subject: `رسالة جديدة من موقع الأكاديمية: ${subject}`,
          _template: "table",
          _captcha: "false",
          _replyto: email,
        }),
      });

      const result = await response.json().catch(() => null);
      const succeeded =
        Boolean(result) &&
        (result.success === true || result.success === "true");
      const needsActivation = /activat/i.test(String(result?.message || ""));

      if (succeeded) {
        setSendStatus("success");
        setFeedback(
          "تم إرسال رسالتك بنجاح إلى بريد الأكاديمية. سنتواصل معك في أقرب وقت."
        );
        form.reset();
      } else if (needsActivation) {
        setSendStatus("activation");
        setFeedback(
          "خدمة إرسال البريد تحتاج تفعيلاً لمرة واحدة من إدارة الأكاديمية. تم إرسال رابط التفعيل إلى بريد الأكاديمية، ويمكنك التواصل عبر واتساب في الوقت الحالي."
        );
      } else {
        setSendStatus("error");
        setFeedback(
          "تعذر إرسال الرسالة عبر البريد الآن. جرّب مرة أخرى أو تواصل معنا عبر واتساب."
        );
      }
    } catch {
      setSendStatus("error");
      setFeedback(
        "تعذر الاتصال بخدمة البريد. جرّب مرة أخرى أو تواصل معنا عبر واتساب."
      );
    }
  };

  const handleWhatsApp = () => {
    const form = formRef.current;
    if (!form) return;
    const message = buildMessage(new FormData(form));
    const url = `${footerCompanyInfo.whatsappUrl}?text=${encodeURIComponent(message)}`;
    window.open(url, "_blank", "noopener,noreferrer");
    setWhatsappSent(true);
    setTimeout(() => setWhatsappSent(false), 8000);
  };

  return (
    <main className="main-wrapper" dir="rtl">
      <Header />
      <Breadcrumb title="تواصل معنا" items={[]} />

      <section className="py-5" style={{ backgroundColor: "#F8FAF9" }} dir="rtl">
        <div className="container py-3" dir="rtl">
          <div className="row g-4 align-items-stretch">
            {/* Contact Information Column */}
            <div className="col-lg-5">
              <div className="bg-white rounded-4 border shadow-sm p-4 p-md-5 h-100 d-flex flex-column justify-content-between">
                <div>
                  <span
                    className="d-inline-block fw-semibold mb-2 px-3 py-1 rounded-pill"
                    style={{
                      fontSize: "0.8rem",
                      color: "#1F5E48",
                      backgroundColor: "rgba(31, 94, 72, 0.08)",
                    }}
                  >
                    {footerCompanyInfo.name}
                  </span>
                  <h2 className="fw-bold mt-2 mb-3" style={{ color: "#1F5E48", fontSize: "1.75rem" }}>
                    تواصل معنا مباشرة
                  </h2>
                  <p className="text-muted mb-4" style={{ lineHeight: 1.75 }}>
                    نتشرف بالتواصل معكم والرد على كافة استفساراتكم حول برامجنا التدريبية المتخصصة ومواعيد الدورات القادمة.
                  </p>

                  <div className="d-flex flex-column gap-3 mt-4">
                    <div className="d-flex align-items-center gap-3 p-3 rounded-3" style={{ backgroundColor: "#F8FAF9" }}>
                      <div
                        className="d-flex align-items-center justify-content-center rounded-3 flex-shrink-0"
                        style={{ width: "44px", height: "44px", backgroundColor: "rgba(37, 211, 102, 0.14)", color: "#1F8A4C" }}
                      >
                        <i className="fa-brands fa-whatsapp" style={{ fontSize: "1.2rem" }} aria-hidden="true"></i>
                      </div>
                      <div>
                        <span className="text-muted d-block" style={{ fontSize: "0.8rem" }}>واتساب خدمة العملاء</span>
                        <a href={footerCompanyInfo.whatsappUrl} target="_blank" rel="noopener noreferrer" dir="ltr" className="fw-bold text-decoration-none" style={{ color: "#1F5E48", fontSize: "0.95rem" }}>
                          {footerCompanyInfo.phone}
                        </a>
                      </div>
                    </div>

                    <div className="d-flex align-items-center gap-3 p-3 rounded-3" style={{ backgroundColor: "#F8FAF9" }}>
                      <div
                        className="d-flex align-items-center justify-content-center rounded-3 flex-shrink-0"
                        style={{ width: "44px", height: "44px", backgroundColor: "rgba(31, 94, 72, 0.1)", color: "#1F5E48" }}
                      >
                        <i className="fa-solid fa-envelope" aria-hidden="true"></i>
                      </div>
                      <div className="overflow-hidden">
                        <span className="text-muted d-block" style={{ fontSize: "0.8rem" }}>البريد الإلكتروني</span>
                        <a href={`mailto:${footerCompanyInfo.email}`} className="text-dark fw-bold text-decoration-none text-break" style={{ fontSize: "0.95rem" }}>
                          {footerCompanyInfo.email}
                        </a>
                      </div>
                    </div>

                    <div className="d-flex align-items-center gap-3 p-3 rounded-3" style={{ backgroundColor: "#F8FAF9" }}>
                      <div
                        className="d-flex align-items-center justify-content-center rounded-3 flex-shrink-0"
                        style={{ width: "44px", height: "44px", backgroundColor: "rgba(31, 94, 72, 0.1)", color: "#1F5E48" }}
                      >
                        <i className="fa-solid fa-location-dot" aria-hidden="true"></i>
                      </div>
                      <div>
                        <span className="text-muted d-block" style={{ fontSize: "0.8rem" }}>المقر الرئيسي</span>
                        <span className="text-dark fw-bold" style={{ fontSize: "0.95rem" }}>
                          جمهورية مصر العربية
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Social Media Section */}
                <div className="mt-4 pt-4 border-top">
                  <h5 className="mb-3 fw-bold" style={{ fontSize: "0.95rem", color: "#2C3E35" }}>
                    تابعنا على وسائل التواصل الاجتماعي
                  </h5>
                  <div className="d-flex flex-wrap gap-2">
                    {ACADEMY_SOCIAL_LINKS.map((item) => (
                      <a
                        key={item.id}
                        href={item.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="btn btn-sm d-inline-flex align-items-center gap-2 rounded-pill px-3 py-2"
                        style={{
                          border: "1px solid rgba(31, 94, 72, 0.25)",
                          color: "#1F5E48",
                          backgroundColor: "#FFFFFF",
                          fontSize: "0.82rem",
                          fontWeight: 600,
                        }}
                        title={item.name}
                      >
                        <i className={item.icon} aria-hidden="true"></i>
                        <span>{item.name}</span>
                      </a>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* Contact Form Column */}
            <div className="col-lg-7">
              <div className="bg-white rounded-4 border shadow-sm p-4 p-md-5 h-100">
                <h3 className="fw-bold mb-2" style={{ color: "#1F5E48", fontSize: "1.45rem" }}>
                  أرسل لنا رسالة
                </h3>
                <p className="text-muted mb-4" style={{ fontSize: "0.95rem" }}>
                  املأ البيانات التالية وسيتواصل معك فريقنا في أقرب وقت.
                </p>

                {feedback && (
                  <div
                    className={`alert rounded-3 mb-4 ${
                      sendStatus === "success"
                        ? "alert-success"
                        : sendStatus === "error"
                          ? "alert-danger"
                          : "alert-warning"
                    }`}
                    role="alert"
                    aria-live="polite"
                  >
                    {feedback}
                  </div>
                )}

                {whatsappSent && (
                  <div className="alert alert-info rounded-3 mb-4" role="alert">
                    تم فتح واتساب في نافذة جديدة. أكمل إرسال الرسالة من تطبيق واتساب.
                  </div>
                )}

                <form
                  ref={formRef}
                  onSubmit={handleSubmit}
                  action="https://formsubmit.co/info@landscape-tech-office.com"
                  method="POST"
                  dir="rtl"
                >
                  <div className="row g-3">
                    <div className="col-md-6">
                      <label className="form-label fw-semibold" style={{ fontSize: "0.9rem" }}>الاسم بالكامل</label>
                      <input type="text" name="name" required className="form-control py-2 rounded-3" placeholder="أدخل اسمك الكريم" />
                    </div>
                    <div className="col-md-6">
                      <label className="form-label fw-semibold" style={{ fontSize: "0.9rem" }}>البريد الإلكتروني</label>
                      <input
                        type="email"
                        name="email"
                        required
                        className="form-control py-2 rounded-3"
                        placeholder="example@mail.com"
                        dir="ltr"
                      />
                    </div>
                    <div className="col-md-6">
                      <label className="form-label fw-semibold" style={{ fontSize: "0.9rem" }}>رقم الهاتف / الواتساب</label>
                      <input type="tel" name="phone" className="form-control py-2 rounded-3" placeholder="010XXXXXXXX" dir="ltr" />
                    </div>
                    <div className="col-md-6">
                      <label className="form-label fw-semibold" style={{ fontSize: "0.9rem" }}>موضوع الرسالة</label>
                      <input type="text" name="subject" required className="form-control py-2 rounded-3" placeholder="استفسار عن الدورات التدريبية أو التصميم" />
                    </div>
                    <div className="col-12">
                      <label className="form-label fw-semibold" style={{ fontSize: "0.9rem" }}>نص الرسالة</label>
                      <textarea
                        rows={5}
                        name="message"
                        required
                        className="form-control py-2 rounded-3"
                        placeholder="اكتب استفسارك أو تفاصيل رسالتك هنا..."
                      ></textarea>
                    </div>
                    <input
                      type="text"
                      name="_honey"
                      tabIndex={-1}
                      autoComplete="off"
                      aria-hidden="true"
                      style={{ display: "none" }}
                    />
                    <div className="col-12 mt-2">
                      <p className="text-muted small mb-0">
                        <i className="fa-solid fa-envelope me-1" aria-hidden="true"></i>
                        سنرسل رسالتك إلى بريد الأكاديمية، ويمكنك أيضًا إرسالها عبر واتساب.
                      </p>
                    </div>
                    <div className="col-12 mt-3">
                      <div className="d-flex flex-column flex-sm-row gap-2">
                        <button
                          type="submit"
                          disabled={sendStatus === "sending"}
                          className="btn px-5 py-3 rounded-pill fw-bold d-inline-flex align-items-center justify-content-center gap-2 flex-grow-1 shadow-sm"
                          style={{
                            backgroundColor: "#1F5E48",
                            color: "#FFFFFF",
                            border: "none",
                            fontSize: "1rem",
                          }}
                        >
                          <span>{sendStatus === "sending" ? "جارٍ الإرسال..." : "إرسال عبر البريد"}</span>
                          <i className="fa-solid fa-paper-plane" aria-hidden="true"></i>
                        </button>
                        <button
                          type="button"
                          onClick={handleWhatsApp}
                          className="btn px-4 py-3 rounded-pill fw-bold d-inline-flex align-items-center justify-content-center gap-2"
                          style={{
                            color: "#1F5E48",
                            border: "1px solid rgba(31, 94, 72, 0.25)",
                            backgroundColor: "#FFFFFF",
                            fontSize: "1rem",
                          }}
                        >
                          <span>إرسال عبر واتساب</span>
                          <i className="fa-brands fa-whatsapp" aria-hidden="true"></i>
                        </button>
                      </div>
                    </div>
                  </div>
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
