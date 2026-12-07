import s from "./volunteer.module.css";
import ProgramArt from "./ProgramArt";
import { featuredVolunteerProgram } from "@/data/volunteerPrograms";

export default function VolunteerFeatured() {
  const program = featuredVolunteerProgram;

  return (
    <section
      id="programs"
      className={`${s.section} ${s.featuredSection}`}
      aria-labelledby="featured-program-title"
    >
      <div className="container">
        <div className={s.sectionHead}>
          <span className={s.sectionEyebrow}>البرنامج المميز</span>
        </div>

        <article className={s.featuredCard}>
          <div className={s.featuredVisual} aria-hidden="true">
            <div className={s.featuredArt}>
              <ProgramArt theme={program.theme} />
            </div>

            <div className={s.featuredVisualTop}>
              <span className={s.visualTag}>
                <i className="fab fa-youtube" aria-hidden="true"></i>
                قائمة تشغيل يوتيوب
              </span>
              <span className={s.featuredIndex} dir="ltr">01 / 04</span>
            </div>

            <span className={s.featuredPlay}>
              <i className="fas fa-play" aria-hidden="true"></i>
            </span>

            <span className={s.featuredVisualBottom}>رسم توضيحي</span>
          </div>

          <div className={s.featuredBody}>
            <div className={s.badgeRow}>
              <span className={s.freeBadge}>
                <i className="fas fa-gift" aria-hidden="true"></i>
                مجاني بالكامل
              </span>
              <span className={s.softBadge}>
                <i className="fas fa-layer-group" aria-hidden="true"></i>
                كامب تدريبي
              </span>
            </div>

            <h2 id="featured-program-title" className={s.featuredTitle}>
              {program.title}
            </h2>

            <p className={s.featuredText}>{program.description}</p>

            <span className={s.featuredMeta}>
              <i className="fab fa-youtube" aria-hidden="true"></i>
              المشاهدة عبر قناة الأكاديمية على يوتيوب
            </span>

            <div className={s.ctaRow}>
              <a
                href={program.playlistUrl}
                target="_blank"
                rel="noopener noreferrer"
                className={s.cta}
                aria-label={`${program.ctaLabel} — ${program.title} على يوتيوب (يفتح في تبويب جديد)`}
              >
                {program.ctaLabel}
                <i className="fab fa-youtube" aria-hidden="true"></i>
              </a>
              <span className={s.externalHint}>
                <i className="fas fa-arrow-up-right-from-square" aria-hidden="true"></i>
                يفتح في تبويب جديد
              </span>
            </div>
          </div>
        </article>
      </div>
    </section>
  );
}
