export interface AboutNavAnchor {
  id: string;
  title: string;
  href: string;
  icon?: string;
}

export const aboutNavAnchors: AboutNavAnchor[] = [
  { id: "who-we-are", title: "من نحن", href: "#who-we-are" },
  { id: "vision", title: "رؤيتنا", href: "#vision" },
  { id: "mission", title: "رسالتنا", href: "#mission" },
  { id: "services", title: "خدماتنا", href: "#services" },
  { id: "why-choose-us", title: "لماذا تختارنا", href: "#why-choose-us" },
  { id: "legal", title: "أوراقنا القانونية", href: "#legal" },
  { id: "contact", title: "تواصل معنا", href: "#contact" },
];

export const aboutCompanyData = {
  hero: {
    title: "عن الشركة",
    subtitle: "تعرف على المكتب الفني لأعمال اللآندسكيب ورؤيتنا ورسالتنا وخدماتنا.",
    brandName: "المكتب الفني لأعمال اللآندسكيب",
  },
  whoWeAre: {
    id: "who-we-are",
    heading: "من نحن",
    subtitle: "نبذة عن المكتب الفني لأعمال اللآندسكيب",
    text: "شركة مسجلة رسمياً متخصصة في تقديم خدمات تدريبية وفنية في مجال اللآندسكيب، ونقدم التدريب الاحترافي للمهندسين والشركات لرفع كفاءتهم وتأهيلهم، إلى جانب خدمات التصميم عن بُعد مع الالتزام بمعايير الجودة.",
    founder: {
      name: "م. إسلام الشاعر",
      title: "المدير التنفيذي والمؤسس",
      catalogRole: "Executive Director & Founder",
      company: "المكتب الفني لأعمال اللآندسكيب",
      image: "/images/team/eslam-elshaer.webp",
    },
  },
  vision: {
    id: "vision",
    heading: "رؤيتنا",
    targetYear: "2030",
    text: "أن نصبح بحلول عام 2030 المرجع الأول والاسم الأكثر ثقة في مجال اللآندسكيب والمكتب الفني داخل مصر وخارجها، من خلال تأهيل المهندسين والشركات وتقديم تصميمات مميزة تساهم في نجاح المشروعات ورفع جودة البيئة العمرانية.",
    note: "رؤية مستقبلية استراتيجية لتحقيق التميز في البيئة العمرانية والهندسة الفنية.",
  },
  mission: {
    id: "mission",
    heading: "رسالتنا",
    openingStatement:
      "نحن نؤمن أن كل شخص قابل للتعلم، وكل شركة قابلة للتطوير، وكل مشروع قابل للنجاح، بشرط الحصول على الخدمة المناسبة مع الدعم والتوجيه المستمر.",
    primaryMission:
      "المساهمة الفعالة في تطوير قطاع اللآندسكيب والمكتب الفني في الوطن العربي.",
    pillars: [
      {
        id: "pillar-training",
        title: "التدريب والتأهيل الهندسي",
        text: "تقديم تدريبات متخصصة وحلول تعليمية للمهندسين والشركات.",
        icon: "fa-graduation-cap",
      },
      {
        id: "pillar-design",
        title: "خدمات التصميم المتخصصة",
        text: "تقديم خدمات التصميم المتخصصة عن بُعد.",
        icon: "fa-compass-drafting",
      },
    ],
  },
  services: {
    id: "services",
    heading: "خدماتنا",
    subtitle: "خدماتنا الرئيسية الموجهة للمهندسين والشركات",
    cards: [
      {
        id: "service-training",
        title: "التدريب",
        description:
          "برامج تدريب احترافية ومتخصصة للمهندسين والشركات في مجال تصميم اللآندسكيب وشبكات الري وأعمال المكتب الفني.",
        ctaText: "استكشف برامج التدريب",
        ctaHref: "/course-list",
        image: "/images/categories/landscape-design.jpg",
        icon: "fa-chalkboard-user",
      },
      {
        id: "service-design",
        title: "التصميم",
        description:
          "خدمات تصميم متخصصة في مجال اللآندسكيب وشبكات الري، باستخدام البرامج المناسبة والالتزام بمعايير الجودة.",
        ctaText: "تعرف على خدمات التصميم",
        ctaHref: "/contact",
        image: "/images/categories/irrigation-design.jpg",
        icon: "fa-bezier-curve",
      },
    ],
  },
  legal: {
    id: "legal",
    heading: "أوراقنا القانونية",
    officialStatus: "الشركة مسجلة رسمياً — يمكنك الاطلاع على مستنداتها الرسمية.",
    documents: [
      {
        id: "commercial-registry",
        title: "السجل التجاري",
        description: "الاطلاع على مستند السجل التجاري الخاص بالشركة.",
        icon: "fa-building-columns",
        image: "/images/legal/commercial-register.webp",
        imageWidth: 1096,
        imageHeight: 720,
        imageAlt:
          "صورة مستند السجل التجاري الخاص بالمكتب الفني لأعمال اللآندسكيب",
      },
      {
        id: "tax-card",
        title: "البطاقة الضريبية",
        description: "الاطلاع على البطاقة الضريبية الخاصة بالشركة.",
        icon: "fa-file-invoice",
        image: "/images/legal/tax-card.webp",
        imageWidth: 582,
        imageHeight: 361,
        imageAlt:
          "صورة البطاقة الضريبية الخاصة بالمكتب الفني لأعمال اللآندسكيب",
      },
    ],
  },
  contact: {
    id: "contact",
    heading: "تواصل معنا",
    subtitle: "تواصل مباشر مع فريق المكتب الفني لأعمال اللآندسكيب",
    phone: "+20 108 0537 163",
    phoneRaw: "+201080537163",
    whatsappUrl: "https://wa.me/201080537163",
    email: "info@landscape-tech-office.com",
    facebookUrl: "https://www.facebook.com/share/SfbS4QdjGewaYpCW/",
    contactPageHref: "/contact",
  },
};
