import Link from "next/link";
import { aboutCompanyData } from "@/data/about";

export default function AboutHero() {
  const { hero } = aboutCompanyData;

  return (
    <section className="about-hero-section" dir="rtl">
      <div className="container">
        <div className="row align-items-center">
          <div className="col-lg-8 col-md-10 mx-auto text-center">
            {/* Breadcrumb */}
            <nav aria-label="مسار التنقل" className="about-breadcrumb-nav mb-2">
              <ol className="breadcrumb justify-content-center mb-0">
                <li className="breadcrumb-item">
                  <Link href="/" className="about-breadcrumb-link">
                    الرئيسية
                  </Link>
                </li>
                <li className="breadcrumb-item active" aria-current="page">
                  {hero.title}
                </li>
              </ol>
            </nav>

            {/* Official Brand Badge */}
            <div className="about-brand-tag mb-2 d-inline-flex align-items-center gap-2">
              <span className="about-brand-dot" aria-hidden="true"></span>
              <span>{hero.brandName}</span>
            </div>

            {/* Heading */}
            <h1 className="about-hero-title mb-2 text-center">{hero.title}</h1>

            {/* Supporting Text */}
            <p className="about-hero-subtitle mx-auto mb-0 text-center">
              {hero.subtitle}
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
