"use client";

import Link from "next/link";
import { useScrollReveal } from "@/hooks/useScrollReveal";

interface WhyChooseUsFeature {
  id: string;
  title: string;
  description: string;
  icon: string;
}

const WHY_CHOOSE_US_FEATURES: WhyChooseUsFeature[] = [
  {
    id: "engineering-standards",
    title: "1. معايير هندسية معتمدة",
    description:
      "نلتزم بتطبيق أعلى المعايير والمواصفات الهندسية القياسية المعتمدة، لضمان تصميمات دقيقة وعملية وقابلة للتنفيذ.",
    icon: "fa-compass-drafting",
  },
  {
    id: "on-time-delivery",
    title: "2. الالتزام بمواعيد التسليم",
    description:
      "نقدر قيمة وقتك، ولذلك نحرص على الالتزام بالجداول الزمنية المتفق عليها دون الإخلال بجودة العمل.",
    icon: "fa-clock",
  },
  {
    id: "experience-professionalism",
    title: "3. خبرة واحترافية",
    description:
      "فريق عمل من المتخصصين والخبراء في مجال تصميم اللاندسكيب وشبكات الري، يجمع بين الخبرة الهندسية والرؤية الإبداعية.",
    icon: "fa-award",
  },
  {
    id: "flexibility-followup",
    title: "4. مرونة في التعامل والمتابعة",
    description:
      "نؤمن بأن نجاح المشروع يبدأ من فهم احتياجات العميل، لذلك نوفر مرونة كاملة في التعديلات المطلوبة، مع المتابعة المستمرة حتى الحصول على الاعتماد النهائي من الاستشاري.",
    icon: "fa-comments",
  },
  {
    id: "latest-software",
    title: "5. أحدث برامج التصميم",
    description:
      "نعتمد على مجموعة من أقوى وأحدث البرامج الهندسية المتخصصة في إعداد الرسومات ثنائية وثلاثية الأبعاد (2D & 3D).",
    icon: "fa-laptop-code",
  },
  {
    id: "realistic-rendering",
    title: "6. إظهار واقعي بأعلى جودة",
    description:
      "نحول الأفكار والتصميمات إلى مشاهد بصرية واقعية ومبهرة، بأعلى مستويات الجودة والتفاصيل، لتتمكن من رؤية مشروعك قبل تنفيذه.",
    icon: "fa-cube",
  },
  {
    id: "tailored-designs",
    title: "7. تصميمات تناسب رؤيتك",
    description:
      "كل مشروع له طبيعته الخاصة، ولذلك نحرص على تقديم حلول تصميمية مرنة تتوافق مع متطلباتك، وميزانيتك، ورؤيتك الخاصة.",
    icon: "fa-sliders",
  },
];

export default function WhyChooseUsSection() {
  const { ref, isRevealed } = useScrollReveal<HTMLElement>({
    sectionId: "why-choose-us",
  });

  return (
    <section
      id="why-choose-us"
      ref={ref}
      className="about-section about-why-choose-section"
      dir="rtl"
    >
      <div className="container">
        {/* Section Header */}
        <div
          className={`row justify-content-center mb-5 motion-reveal-up ${
            isRevealed ? "is_revealed" : ""
          }`}
        >
          <div className="col-lg-9 text-center">
            <span className="about-section-badge mb-2 d-inline-block">
              مميزاتنا التنافسية
            </span>
            <h2 className="about-section-title mb-3">
              لماذا تختارنا؟ | Why Choose Us?
            </h2>
            <p className="about-section-subtitle text-muted mx-auto mb-3">
              لأن التصميم الناجح مش مجرد رسومات جميلة، لكنه منظومة متكاملة من
              الدقة الهندسية، والإبداع، والالتزام، وتحقيق رؤية العميل على أرض
              الواقع.
            </p>
            <p className="about-section-subtitle text-muted mx-auto mb-0">
              في المكتب الفني لأعمال اللاندسكيب بنقدم لك تجربة تصميم متكاملة في
              مجال تصميم اللاندسكيب وشبكات الري، وده من خلال مجموعة من المميزات:
            </p>
          </div>
        </div>

        {/* 7 Feature Cards Grid: 1 col mobile, 2 cols tablet, 3 cols desktop (centered) */}
        <div className="row g-4 justify-content-center mb-5">
          {WHY_CHOOSE_US_FEATURES.map((feature, idx) => (
            <div key={feature.id} className="col-12 col-md-6 col-lg-4">
              <div
                className={`about-service-card h-100 d-flex flex-column p-4 motion-reveal-up motion-card-hover ${
                  isRevealed ? "is_revealed" : ""
                }`}
                style={{
                  transitionDelay: isRevealed ? `${80 + idx * 60}ms` : "0ms",
                }}
              >
                <div className="d-flex align-items-center gap-3 mb-3">
                  <div
                    className="d-inline-flex align-items-center justify-content-center rounded-circle flex-shrink-0"
                    style={{
                      width: "48px",
                      height: "48px",
                      backgroundColor: "rgba(var(--bs-primary-rgb, 13, 110, 253), 0.1)",
                    }}
                  >
                    <i
                      className={`fas ${feature.icon} fs-5 text-success`}
                      aria-hidden="true"
                    ></i>
                  </div>
                  <h3 className="about-service-title h5 mb-0">
                    {feature.title}
                  </h3>
                </div>
                <p className="about-service-desc text-muted mb-0 flex-grow-1">
                  {feature.description}
                </p>
              </div>
            </div>
          ))}
        </div>

        {/* Closing & CTA */}
        <div
          className={`row justify-content-center motion-reveal-up ${
            isRevealed ? "is_revealed" : ""
          }`}
        >
          <div className="col-lg-8 text-center">
            <div className="about-service-card p-4 p-md-5">
              <p className="mb-3 fw-medium">
                هدفنا مش مجرد تسليم تصميم... هدفنا نقدم لك قيمة هندسية حقيقية،
                ونكون شريك نجاحك من أول فكرة وحتى اعتماد التصميم.
              </p>
              <p className="text-muted mb-3">
                📩 تواصل معنا وابدأ مشروعك مع فريق متخصص يضع الجودة ورضا العميل
                في المقام الأول.
              </p>
              <div className="mb-4">
                <div className="fw-bold">المكتب الفني لأعمال اللاندسكيب</div>
                <div className="text-muted small" dir="ltr">
                  Your Vision, Our Engineering Expertise.
                </div>
              </div>
              <Link
                href="/contact"
                className="btn_1 about-service-cta d-inline-flex align-items-center justify-content-center gap-2"
              >
                <span>تواصل معنا</span>
                <i className="fas fa-arrow-left" aria-hidden="true"></i>
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
