import Link from "next/link";

interface PathwayHeroProps {
  eyebrow: string;
  title: string;
  description: string;
}

export default function PathwayHero({ eyebrow, title, description }: PathwayHeroProps) {
  return (
    <section
      className="py-5 border-bottom"
      style={{ background: "linear-gradient(180deg, #FFFFFF 0%, #F3F7F5 100%)" }}
      dir="rtl"
    >
      <div className="container py-3">
        <div className="mx-auto text-center" style={{ maxWidth: "820px" }}>
          <span
            className="d-inline-block fw-semibold mb-3 px-3 py-2 rounded-pill"
            style={{ color: "#1F5E48", backgroundColor: "rgba(31, 94, 72, 0.08)" }}
          >
            {eyebrow}
          </span>
          <h1 className="fw-bold mb-3" style={{ color: "#1F5E48", fontSize: "clamp(1.8rem, 4vw, 2.8rem)" }}>
            {title}
          </h1>
          <p className="text-muted mb-4 mx-auto" style={{ lineHeight: 1.85, maxWidth: "700px" }}>
            {description}
          </p>
          <Link href="/training" className="btn btn-sm rounded-pill px-4 fw-semibold" style={{ color: "#1F5E48", border: "1px solid rgba(31, 94, 72, 0.3)", backgroundColor: "#fff" }}>
            كل المسارات التدريبية
            <i className="fas fa-arrow-left ms-2" aria-hidden="true"></i>
          </Link>
        </div>
      </div>
    </section>
  );
}
