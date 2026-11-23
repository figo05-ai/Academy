import Link from "next/link";
import { trainingPageData } from "@/data/training";

export default function TrainingHero() {
  const { hero } = trainingPageData;

  return (
    <section className="training-hero-section" dir="rtl">
      <div className="container">
        <div className="row align-items-center">
          <div className="col-lg-9 col-md-11 mx-auto text-center">
            {/* Breadcrumb */}
            <nav aria-label="مسار التنقل" className="training-breadcrumb-nav mb-2">
              <ol className="breadcrumb justify-content-center mb-0">
                <li className="breadcrumb-item">
                  <Link href="/" className="training-breadcrumb-link">
                    الرئيسية
                  </Link>
                </li>
                <li className="breadcrumb-item active" aria-current="page">
                  التدريب
                </li>
              </ol>
            </nav>

            {/* Official Brand Badge */}
            <div className="training-brand-tag mb-2 d-inline-flex align-items-center gap-2">
              <span className="training-brand-dot" aria-hidden="true"></span>
              <span>{hero.brandName}</span>
            </div>

            {/* Main Title */}
            <h1 className="training-hero-title mb-2 text-center">{hero.title}</h1>

            {/* Subtitle */}
            <p className="training-hero-subtitle mx-auto mb-3 text-center">
              {hero.subtitle}
            </p>

            {/* Hero Quick Action */}
            <div className="training-hero-actions d-flex justify-content-center gap-3">
              <a href={hero.ctaHref} className="btn training-hero-btn">
                <span>{hero.ctaText}</span>
                <i className="fas fa-arrow-down me-2" aria-hidden="true"></i>
              </a>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
