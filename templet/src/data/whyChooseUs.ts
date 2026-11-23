export interface AdvantageItem {
  id: string;
  number: string;
  title: string;
  description: string;
}

export const whyChooseUsData = {
  eyebrow: "لماذا تختارنا؟",
  mainHeading: "المكتب الفني اختيارك الأمثل للتأهيل والتطوير الشامل في مجال اللاندسكيب",
  description:
    "تدريب عملي على البرامج والمهارات المطلوبة، مع التطبيق على مشروعات تحاكي تجربة العمل داخل المكاتب الفنية، والمتابعة المستمرة للمتدربين.",
  ctaText: "اكتشف برامجنا التدريبية",
  ctaLink: "/course-list",
  cardHeading: "ما الذي يميز تدريبنا؟",
  advantages: [
    {
      id: "practical-training",
      number: "01",
      title: "التدريب العملي",
      description:
        "تدريب عملي على البرامج والمهارات المطلوبة، بالتطبيق على مشروعات حقيقية تحاكي تجربة العمل داخل المكاتب الفنية.",
    },
    {
      id: "course-system",
      number: "02",
      title: "نظام الدورات",
      description:
        "دورات أونلاين تفاعلية مع المحاضر، مع تسجيل المحاضرات وإتاحتها للمتدربين للرجوع إليها.",
    },
    {
      id: "support-and-practice",
      number: "03",
      title: "التطبيق والدعم المستمر",
      description:
        "مهام وتطبيقات عملية بعد المحاضرات، مع المتابعة والمراجعة والرد على أسئلة المتدربين.",
    },
    {
      id: "integrity-discipline",
      number: "04",
      title: "الانضباط والأمانة في الشرح",
      description:
        "نلتزم بالجودة والانضباط في المواعيد والشفافية، مع الحرص على إيصال المعلومة وتهيئة بيئة مناسبة للتعلم.",
    },
    {
      id: "comprehensiveness-growth",
      number: "05",
      title: "الشمولية والتطوير المستمر",
      description:
        "نسعى لتوفير احتياجات التأهيل في مجال اللاندسكيب والمكتب الفني، مع التطوير المستمر للبرامج وأساليب التدريب لمواكبة سوق العمل.",
    },
  ] as AdvantageItem[],
};
