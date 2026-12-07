import s from "./volunteer.module.css";

const steps = [
  {
    icon: "fa-hand-pointer",
    title: "اختر البرنامج",
    text: "تصفّح البرامج المجانية واختر البرنامج الذي يناسب اهتمامك.",
  },
  {
    icon: "fa-circle-play",
    title: "افتح قائمة التشغيل",
    text: "اضغط زر المشاهدة للانتقال إلى قائمة التشغيل على يوتيوب.",
  },
  {
    icon: "fa-clock",
    title: "شاهد بالوتيرة التي تناسبك",
    text: "تابع المحاضرات المتاحة في أي وقت ومن أي جهاز.",
  },
];

export default function VolunteerLearningFlow() {
  return (
    <section className={s.section} aria-labelledby="flow-title">
      <div className="container">
        <div className={s.sectionHead}>
          <span className={s.sectionEyebrow}>خطوات بسيطة</span>
          <h2 id="flow-title" className={s.sectionTitle}>
            كيف تبدأ؟
          </h2>
          <p className={s.sectionLead}>
            الوصول إلى المحتوى المجاني مباشر، وكل برنامج له قائمة تشغيل مستقلة على
            يوتيوب.
          </p>
        </div>

        <ol className={s.steps}>
          {steps.map((step, index) => (
            <li key={step.title} className={s.step}>
              <span className={s.stepNum} aria-hidden="true">
                {String(index + 1).padStart(2, "0")}
              </span>
              <h3 className={s.stepTitle}>
                <i className={`fas ${step.icon}`} aria-hidden="true"></i>
                {step.title}
              </h3>
              <p className={s.stepText}>{step.text}</p>
            </li>
          ))}
        </ol>

        <p className={s.flowNote}>
          <i className="fas fa-circle-info" aria-hidden="true"></i>
          <span>
            التشغيل يتم على يوتيوب، دون الحاجة إلى تسجيل أو دفع أو إنشاء حساب.
          </span>
        </p>
      </div>
    </section>
  );
}
