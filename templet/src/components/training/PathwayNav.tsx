import Link from "next/link";

export type TrainingPathwayId =
  | "landscape"
  | "irrigation"
  | "technical-office"
  | "volunteer";

const pathways: Array<{ id: TrainingPathwayId; title: string; href: string }> = [
  { id: "landscape", title: "تصميم اللآندسكيب", href: "/training/landscape" },
  { id: "irrigation", title: "تصميم شبكات الري", href: "/training/irrigation" },
  { id: "technical-office", title: "دبلومة المكتب الفني", href: "/training/technical-office" },
  { id: "volunteer", title: "البرامج التطوعية", href: "/volunteer" },
];

export default function PathwayNav({ active }: { active: TrainingPathwayId }) {
  return (
    <nav className="training-local-subnav" aria-label="مسارات التدريب" dir="rtl">
      <div className="container">
        <div className="training-local-subnav-inner">
          <ul className="training-subnav-pills-list" role="list">
            {pathways.map((pathway) => {
              const isActive = pathway.id === active;
              return (
                <li key={pathway.id} className="training-subnav-item">
                  <Link
                    href={pathway.href}
                    className={`training-subnav-pill ${isActive ? "active" : ""}`}
                    aria-current={isActive ? "page" : undefined}
                  >
                    <span>{pathway.title}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      </div>
    </nav>
  );
}
