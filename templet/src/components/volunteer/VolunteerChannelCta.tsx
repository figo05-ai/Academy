import s from "./volunteer.module.css";
import { ACADEMY_YOUTUBE_CHANNEL } from "@/data/volunteerPrograms";

export default function VolunteerChannelCta() {
  return (
    <section className={s.channelSection} aria-labelledby="channel-cta-title">
      <div className="container">
        <div className={s.channelInner}>
          <span className={s.channelLabel}>
            <i className="fab fa-youtube" aria-hidden="true"></i>
            {ACADEMY_YOUTUBE_CHANNEL.label}
          </span>

          <h2 id="channel-cta-title" className={s.channelTitle}>
            رحلتك التعليمية مستمرة
          </h2>

          <p className={s.channelText}>
            تابع قناتنا الرسمية على يوتيوب لاكتشاف الشروحات والبرامج والكورسات
            المجانية الجديدة.
          </p>

          <a
            href={ACADEMY_YOUTUBE_CHANNEL.url}
            target="_blank"
            rel="noopener noreferrer"
            className={s.channelBtn}
            aria-label="تابع قناة الأكاديمية على يوتيوب (يفتح في تبويب جديد)"
          >
            تابع قناة الأكاديمية على YouTube
            <i className="fab fa-youtube" aria-hidden="true"></i>
          </a>
        </div>
      </div>
    </section>
  );
}
