import Link from "next/link";
import s from "./volunteer.module.css";
import ProgramArt from "./ProgramArt";
import { ACADEMY_YOUTUBE_CHANNEL } from "@/data/volunteerPrograms";

export default function VolunteerHero() {
  return (
    <section className={s.hero} aria-labelledby="volunteer-page-title">
      <div className={`container ${s.heroInner}`}>
        <nav aria-label="مسار التنقل">
          <ol className={s.breadcrumb}>
            <li>
              <Link href="/">الرئيسية</Link>
            </li>
            <li>
              <Link href="/training">التدريب</Link>
            </li>
            <li aria-current="page">البرامج التطوعية</li>
          </ol>
        </nav>

        <div className={s.heroGrid}>
          <div className={s.heroCopy}>
            <span className={s.eyebrow}>
              <span className={s.eyebrowDot} aria-hidden="true"></span>
              برامجنا التطوعية
            </span>

            <h1 id="volunteer-page-title" className={s.title}>
              المعرفة الهندسية متاحة للجميع
            </h1>

            <p className={s.lead}>
              لأننا نؤمن بأهمية مشاركة المعرفة، بنقدملك مجموعة من البرامج والكورسات
              المجانية في اللآندسكيب والمكتب الفني والبرامج الهندسية، من خلال قناتنا
              الرسمية على يوتيوب.
            </p>

            <div className={s.actions}>
              <a href="#programs" className={s.btnPrimary}>
                استكشف البرامج المجانية
                <i className="fas fa-arrow-down" aria-hidden="true"></i>
              </a>
              <a
                href={ACADEMY_YOUTUBE_CHANNEL.url}
                target="_blank"
                rel="noopener noreferrer"
                className={s.btnSecondary}
                aria-label="زيارة قناة الأكاديمية على يوتيوب (يفتح في تبويب جديد)"
              >
                زيارة قناة الأكاديمية
                <i className="fab fa-youtube" aria-hidden="true"></i>
              </a>
            </div>

            <ul className={s.assurances}>
              <li>
                <i className="fas fa-circle-check" aria-hidden="true"></i>
                مشاهدة مباشرة على يوتيوب
              </li>
              <li>
                <i className="fas fa-circle-check" aria-hidden="true"></i>
                بدون تسجيل أو رسوم
              </li>
              <li>
                <i className="fas fa-circle-check" aria-hidden="true"></i>
                محتوى رسمي من الأكاديمية
              </li>
            </ul>
          </div>

          <div className={s.heroArtWrap} aria-hidden="true">
            <div className={s.heroArt}>
              <div className={s.heroArtSvg}>
                <ProgramArt theme="landscape" />
              </div>

              <div className={s.heroArtTop}>
                <span className={s.heroArtTag}>
                  <i className="fab fa-youtube" aria-hidden="true"></i>
                  يوتيوب
                </span>
                <span className={s.heroArtNote}>رسم توضيحي</span>
              </div>

              <span className={s.playBadge}>
                <i className="fas fa-play" aria-hidden="true"></i>
              </span>

              <div className={s.heroArtCaption}>
                <strong>قناة المكتب الفني لأعمال اللآندسكيب</strong>
                <span>محتوى هندسي مجاني للمشاهدة</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
