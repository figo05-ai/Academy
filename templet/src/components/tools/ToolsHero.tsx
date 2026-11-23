import Link from "next/link";
import { toolsPageMetadata } from "@/data/tools";

export default function ToolsHero() {
  const { eyebrow, title, description, breadcrumbActive, brandName } = toolsPageMetadata;

  return (
    <section className="tools-hero-section" dir="rtl">
      <div className="container">
        <div className="row align-items-center">
          <div className="col-lg-9 col-md-11 mx-auto text-center">
            {/* Breadcrumb */}
            <nav aria-label="مسار التنقل" className="tools-breadcrumb-nav mb-2">
              <ol className="breadcrumb justify-content-center mb-0">
                <li className="breadcrumb-item">
                  <Link href="/" className="tools-breadcrumb-link">
                    الرئيسية
                  </Link>
                </li>
                <li className="breadcrumb-item active" aria-current="page">
                  {breadcrumbActive}
                </li>
              </ol>
            </nav>

            {/* Official Brand Badge / Eyebrow */}
            <div className="tools-brand-tag mb-3 d-inline-flex align-items-center gap-2">
              <span className="tools-brand-dot" aria-hidden="true"></span>
              <span>{eyebrow}</span>
              <span className="tools-brand-divider" aria-hidden="true">•</span>
              <span className="tools-brand-sub">{brandName}</span>
            </div>

            {/* Main Title */}
            <h1 className="tools-hero-title mb-3 text-center">{title}</h1>

            {/* Unified Centered Description */}
            <p className="tools-hero-subtitle mx-auto mb-0 text-center">
              {description}
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
