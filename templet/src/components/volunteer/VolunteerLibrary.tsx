import s from "./volunteer.module.css";
import ProgramArt from "./ProgramArt";
import { libraryVolunteerPrograms } from "@/data/volunteerPrograms";

export default function VolunteerLibrary() {
  return (
    <section
      className={`${s.section} ${s.sectionAlt}`}
      aria-labelledby="library-title"
    >
      <div className="container">
        <div className={s.sectionHead}>
          <span className={s.sectionEyebrow}>مكتبة التدريب المجاني</span>
          <h2 id="library-title" className={s.sectionTitle}>
            المزيد من البرامج المجانية
          </h2>
          <p className={s.sectionLead}>
            اختر البرنامج الذي يناسبك وافتح قائمة التشغيل الخاصة به على قناة
            الأكاديمية لمشاهدة المحتوى المتاح.
          </p>
        </div>

        <div className={s.libraryGrid}>
          {libraryVolunteerPrograms.map((program, index) => (
            <article key={program.id} className={s.programCard}>
              <div className={s.cardVisual} aria-hidden="true">
                <div className={s.cardArt}>
                  <ProgramArt theme={program.theme} />
                </div>
                <span className={s.cardIndex} dir="ltr">
                  {String(index + 2).padStart(2, "0")} / 04
                </span>
                <span className={s.cardPlatform}>
                  <i className="fab fa-youtube" aria-hidden="true"></i>
                  يوتيوب
                </span>
              </div>

              <div className={s.cardBody}>
                <div className={s.badgeRow}>
                  <span className={s.freeBadge}>
                    <i className="fas fa-gift" aria-hidden="true"></i>
                    مجاني
                  </span>
                </div>

                <h3 className={s.cardTitle}>{program.title}</h3>

                {program.subtitle && (
                  <p className={s.cardSubtitle}>{program.subtitle}</p>
                )}

                <p className={s.cardText}>{program.description}</p>

                <div className={s.cardFooter}>
                  <a
                    href={program.playlistUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={s.cardCta}
                    aria-label={`${program.ctaLabel} — ${program.title} على يوتيوب (يفتح في تبويب جديد)`}
                  >
                    <span>{program.ctaLabel}</span>
                    <i className="fab fa-youtube" aria-hidden="true"></i>
                  </a>
                </div>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
