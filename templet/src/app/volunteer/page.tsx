import type { Metadata } from "next";
import Link from "next/link";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import Breadcrumb from "@/components/Breadcrumb";
import PathwayNav from "@/components/training/PathwayNav";
import { ACADEMY_SOCIAL_LINKS } from "@/data/social";
import { footerCompanyInfo } from "@/data/footer";

export const metadata: Metadata = {
  title: "البرامج التطوعية | المكتب الفني لأعمال اللآندسكيب",
  description:
    "برامج تدريبية مجانية في تصميم شبكات الري، AutoCAD، وتصميم اللآندسكيب ضمن مبادرات المكتب الفني التطوعية.",
};

const volunteerPrograms = [
  {
    id: "free-irrigation",
    title: "كورس شبكات الري المجاني",
    titleEn: "Free Irrigation Course",
    description:
      "مقدمة عملية في مكونات شبكات الري، توزيع الرشاشات، وحسابات الضغوط الأساسية لطلبة الهندسة وحديثي التخرج.",
    youtubeUrl: null,
  },
  {
    id: "free-autocad",
    title: "كورس AutoCAD المجاني",
    titleEn: "Free AutoCAD Course",
    description:
      "أساسيات الرسم الهندسي وإعداد المخططات التنفيذية باستخدام AutoCAD ضمن مسار تأهيلي مجاني.",
    youtubeUrl: null,
  },
  {
    id: "free-landscape",
    title: "كورس تصميم اللآندسكيب المجاني",
    titleEn: "Free Landscape Course",
    description:
      "مدخل إلى أسس تصميم اللآندسكيب والاسكتشات اليدوية وتوزيع النباتات، ويُعلن الرابط بعد اعتماد المحتوى الرسمي.",
    youtubeUrl: null,
  },
];

export default function VolunteerPage() {
  const youtube = ACADEMY_SOCIAL_LINKS.find((item) => item.id === "youtube");

  return (
    <main className="main-wrapper" dir="rtl">
      <Header />
      <Breadcrumb
        title="البرامج التطوعية"
        items={[{ label: "الرئيسية", href: "/" }, { label: "البرامج التطوعية" }]}
      />
      <PathwayNav active="volunteer" />

      <section className="py-5" style={{ backgroundColor: "#F8FAF9" }}>
        <div className="container py-3">
          <div className="text-center mx-auto mb-5" style={{ maxWidth: "760px" }}>
            <span
              className="d-inline-block fw-semibold mb-3 px-3 py-2 rounded-pill"
              style={{ color: "#1F5E48", backgroundColor: "rgba(31, 94, 72, 0.08)" }}
            >
              مبادرات المكتب الفني
            </span>
            <h1 className="fw-bold mb-3" style={{ color: "#1F5E48", fontSize: "clamp(1.8rem, 3.5vw, 2.6rem)" }}>
              البرامج التطوعية
            </h1>
            <p className="text-muted mb-0" style={{ lineHeight: 1.85 }}>
              مسارات مجانية لدعم الطلبة وحديثي التخرج، ضمن مبادرة المكتب الفني لنشر المعرفة الهندسية.
              يتم نشر روابط المحتوى الرسمي فقط بعد اعتمادها.
            </p>
          </div>

          <div className="row g-4">
            {volunteerPrograms.map((program) => (
              <div key={program.id} className="col-lg-4 col-md-6 d-flex">
                <article className="bg-white border rounded-4 shadow-sm p-4 p-lg-5 h-100 d-flex flex-column w-100">
                  <span className="badge rounded-pill align-self-start mb-3" style={{ color: "#1F5E48", backgroundColor: "rgba(31, 94, 72, 0.08)" }}>
                    مجاني
                  </span>
                  <h2 className="h4 fw-bold mb-1" style={{ color: "#1F5E48" }}>
                    {program.title}
                  </h2>
                  <span className="text-muted small mb-3" dir="ltr">
                    {program.titleEn}
                  </span>
                  <p className="text-muted flex-grow-1" style={{ lineHeight: 1.8 }}>
                    {program.description}
                  </p>

                  {program.youtubeUrl ? (
                    <a
                      href={program.youtubeUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn btn-sm rounded-pill px-4 align-self-start fw-semibold"
                      style={{ backgroundColor: "#1F5E48", color: "#fff" }}
                    >
                      مشاهدة على يوتيوب
                      <i className="fa-brands fa-youtube ms-2" aria-hidden="true"></i>
                    </a>
                  ) : (
                    <span className="d-inline-flex align-items-center gap-2 small text-muted border rounded-pill px-3 py-2 align-self-start">
                      <i className="fa-regular fa-clock" aria-hidden="true"></i>
                      الرابط قيد الاعتماد
                    </span>
                  )}
                </article>
              </div>
            ))}
          </div>

          <div className="row justify-content-center mt-5">
            <div className="col-lg-8">
              <div className="bg-white border rounded-4 shadow-sm p-4 p-lg-5 text-center">
                <h2 className="h4 fw-bold mb-2" style={{ color: "#1F5E48" }}>
                  تابع المحتوى المجاني على قناة الأكاديمية
                </h2>
                <p className="text-muted mb-4" style={{ lineHeight: 1.8 }}>
                  ننشر الدروس والورش المجانية على القناة الرسمية. روابط الكورسات المحددة ستُضاف هنا بعد اعتمادها.
                </p>
                <div className="d-flex flex-wrap justify-content-center gap-3">
                  {youtube && (
                    <a
                      href={youtube.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn rounded-pill px-4 py-2 fw-semibold"
                      style={{ backgroundColor: "#1F5E48", color: "#fff" }}
                    >
                      زيارة قناة يوتيوب
                      <i className="fa-brands fa-youtube ms-2" aria-hidden="true"></i>
                    </a>
                  )}
                  <a
                    href={`${footerCompanyInfo.whatsappUrl}?text=${encodeURIComponent("مرحباً، أود الاستفسار عن البرامج التطوعية المجانية")}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn rounded-pill px-4 py-2 fw-semibold"
                    style={{ border: "1px solid rgba(31, 94, 72, 0.25)", color: "#1F5E48", backgroundColor: "#fff" }}
                  >
                    استفسار عبر واتساب
                    <i className="fa-brands fa-whatsapp ms-2" aria-hidden="true"></i>
                  </a>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <Footer />
    </main>
  );
}
