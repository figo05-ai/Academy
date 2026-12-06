import Link from "next/link";
import Image from "next/image";

export default function HeroSection() {
  return (
    <section id="hero_section" className="hero-section" dir="rtl">
      <div className="container">
        <div className="row align-items-center gy-5 hero-row">
          {/* Text Column (Right in RTL, Top on Mobile) */}
          <div className="col-lg-6 col-md-12 order-1 hero-text-col">
            <div className="hero-text-content">
              {/* Eyebrow / Brand Label */}
              <div className="hero-eyebrow-wrap mb-3">
                <span className="hero-eyebrow-badge">
                  <i className="fas fa-leaf ms-2" aria-hidden="true"></i>
                  المكتب الفني لأعمال اللآندسكيب
                </span>
              </div>

              {/* Main Heading */}
              <h1 className="hero-title">
                تدريب احترافي وتصميم متخصص في مجال اللآندسكيب
              </h1>

              {/* Supporting Paragraph */}
              <p className="hero-description">
                نقدم خدمات التدريب الاحترافي للمهندسين والشركات لرفع كفاءتهم وتأهيلهم في مجال اللآندسكيب، إلى جانب خدمات التصميم عن بُعد باستخدام أحدث البرامج، مع الالتزام بأعلى معايير الجودة.
              </p>

              {/* CTA Action Buttons */}
              <div className="hero-actions d-flex flex-wrap align-items-center gap-3">
                <Link href="/course-list" className="hero-btn-primary">
                  <span>استكشف برامج التدريب</span>
                  <i className="fas fa-arrow-left ms-2" aria-hidden="true"></i>
                </Link>
                <Link href="/portfolio#services" className="hero-btn-secondary">
                  <span>خدمات التصميم</span>
                  <i className="fas fa-chevron-left ms-2" aria-hidden="true"></i>
                </Link>
              </div>
            </div>
          </div>

          {/* Visual Column (Left in RTL, Bottom on Mobile) */}
          <div className="col-lg-6 col-md-12 order-2 hero-visual-col">
            <div className="hero-visual-wrapper">
              {/* Step 1: Decorative Background Shape & Dot Matrix */}
              <div className="hero-visual-shape" aria-hidden="true">
                <svg
                  className="hero-blob-svg"
                  viewBox="0 0 540 500"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                >
                  <defs>
                    <linearGradient id="heroMintGrad" x1="10%" y1="0%" x2="90%" y2="100%">
                      <stop offset="0%" stopColor="#D0ECDE" stopOpacity="0.85" />
                      <stop offset="60%" stopColor="#EFF4F1" stopOpacity="0.95" />
                      <stop offset="100%" stopColor="#FCFDFC" stopOpacity="0.9" />
                    </linearGradient>
                    <linearGradient id="heroAccentGrad" x1="0%" y1="100%" x2="100%" y2="0%">
                      <stop offset="0%" stopColor="#B8C838" stopOpacity="0.25" />
                      <stop offset="100%" stopColor="#D0ECDE" stopOpacity="0.1" />
                    </linearGradient>
                  </defs>

                  {/* Secondary soft accent blob */}
                  <path
                    d="M120,80 C190,30 320,40 390,110 C460,180 490,290 440,370 C390,450 270,470 180,440 C90,410 40,310 50,220 C60,130 50,130 120,80 Z"
                    fill="url(#heroAccentGrad)"
                  />

                  {/* Primary organic mint blob */}
                  <path
                    d="M445,260 C465,340 405,420 330,455 C255,490 160,475 95,425 C30,375 10,290 35,210 C60,130 135,70 220,55 C305,40 375,70 415,130 C455,190 425,180 445,260 Z"
                    fill="url(#heroMintGrad)"
                  />

                  {/* Dot matrix grid in brand colors */}
                  <g opacity="0.45">
                    {[0, 1, 2, 3, 4, 5].map((row) =>
                      [0, 1, 2, 3, 4, 5].map((col) => (
                        <circle
                          key={`dot-left-${row}-${col}`}
                          cx={25 + col * 14}
                          cy={240 + row * 14}
                          r="2.2"
                          fill={col % 2 === 0 ? "#684830" : "#183830"}
                        />
                      ))
                    )}
                  </g>

                  <g opacity="0.4">
                    {[0, 1, 2, 3, 4].map((row) =>
                      [0, 1, 2, 3, 4].map((col) => (
                        <circle
                          key={`dot-right-${row}-${col}`}
                          cx={420 + col * 14}
                          cy={60 + row * 14}
                          r="2.2"
                          fill={row % 2 === 0 ? "#183830" : "#684830"}
                        />
                      ))
                    )}
                  </g>
                </svg>
              </div>

              {/* Step 2: Portrait Layer */}
              <div className="hero-portrait-wrap">
                <Image
                  src="/images/eslam-elshaer-hero.png"
                  alt="م. إسلام الشاعر - المكتب الفني لأعمال اللآندسكيب"
                  width={560}
                  height={560}
                  className="hero-portrait-img"
                  priority
                />

                {/* Subtle trust badge */}
                <div className="hero-trust-badge" aria-hidden="true">
                  <div className="hero-trust-icon">
                    <i className="fas fa-certificate"></i>
                  </div>
                  <div className="hero-trust-text">
                    <span className="hero-trust-title">رؤية هندسية بإشراف مهندس إسلام الشاعر</span>
                    <span className="hero-trust-sub">معايير لآندسكيب احترافية</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
