import s from "./DiplomaBrochure.module.css";

const BROCHURE_PATH = "/documents/technical-office-diploma-brochure.pdf";
const BROCHURE_FILE_NAME =
  "بروشور دبلومة المكتب الفني الشاملة - المكتب الفني لأعمال اللآندسكيب.pdf";

export default function DiplomaBrochureSection() {
  return (
    <section
      id="diploma-brochure"
      className={`training-section-block ${s.section}`}
      aria-labelledby="diploma-brochure-title"
      dir="rtl"
    >
      <div className="container">
        <div className={s.header}>
          <span className="section-eyebrow-badge">البروشور الرسمي</span>
          <h2 id="diploma-brochure-title" className={s.heading}>
            تعرف على دبلومة المكتب الفني بالتفصيل
          </h2>
          <p className={s.lead}>
            حمّل البروشور الرسمي لدبلومة المكتب الفني الكاملة واطّلع على تفاصيل
            البرنامج التدريبي والمحاور والمعلومات المتاحة.
          </p>
        </div>

        <article className={s.card}>
          <div className={s.visual} aria-hidden="true">
            <div className={s.documentStack}>
              <span className={`${s.backSheet} ${s.backSheetOne}`}></span>
              <span className={`${s.backSheet} ${s.backSheetTwo}`}></span>
              <span className={s.document}>
                <span className={s.documentBar}></span>
                <span className={s.documentBody}>
                  <span className={s.documentKicker}>
                    LANDSCAPE TECHNICAL OFFICE
                  </span>
                  <span className={s.documentTitle}>
                    دبلومة المكتب الفني
                    <br />
                    الشاملة (TOD)
                  </span>
                  <span className={s.documentRule}></span>
                  <span className={s.documentLines}>
                    <span></span>
                    <span></span>
                    <span></span>
                  </span>
                  <span className={s.documentSubtitle}>DIPLOMA BROCHURE</span>
                  <span className={s.documentPdf}>
                    <i className="fas fa-file-pdf"></i>
                    PDF
                  </span>
                </span>
              </span>
            </div>
          </div>

          <div className={s.body}>
            <span className={s.badge}>
              <i className="fas fa-file-pdf" aria-hidden="true"></i>
              ملف PDF رسمي
            </span>

            <h3 className={s.title}>
              بروشور دبلومة المكتب الفني الشاملة
            </h3>
            <p className={s.text}>
              النسخة الرسمية الكاملة من بروشور الدبلومة، متاحة للتحميل والقراءة
              مباشرة دون الحاجة إلى تسجيل أو إنشاء حساب.
            </p>

            <ul className={s.meta} aria-label="بيانات ملف البروشور">
              <li>
                <i className="fas fa-file-lines" aria-hidden="true"></i>
                8 صفحات
              </li>
              <li>
                <i className="fas fa-database" aria-hidden="true"></i>
                983 KB
              </li>
              <li>
                <i className="fas fa-lock-open" aria-hidden="true"></i>
                متاح للجميع
              </li>
            </ul>

            <div className={s.actions}>
              <a
                href={BROCHURE_PATH}
                download={BROCHURE_FILE_NAME}
                className={s.download}
              >
                تحميل بروشور دبلومة المكتب الفني
                <i className="fas fa-download" aria-hidden="true"></i>
              </a>
              <a
                href={BROCHURE_PATH}
                target="_blank"
                rel="noopener noreferrer"
                className={s.preview}
                aria-label="معاينة بروشور دبلومة المكتب الفني في تبويب جديد"
              >
                معاينة البروشور
                <i className="fas fa-eye" aria-hidden="true"></i>
              </a>
            </div>

            <p className={s.note}>
              <i className="fas fa-circle-info" aria-hidden="true"></i>
              التحميل والمعاينة متاحان للجميع دون تسجيل أو دفع أو اشتراط التسجيل
              في الدبلومة.
            </p>
          </div>
        </article>
      </div>
    </section>
  );
}
