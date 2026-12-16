export interface TrainingNavAnchor {
  id: string;
  title: string;
  href: string;
  icon?: string;
}

export const trainingNavAnchors: TrainingNavAnchor[] = [
  { id: "programs", title: "الكورسات والبرامج", href: "#programs" },
  { id: "landscape", title: "تصميم اللآندسكيب", href: "#landscape" },
  { id: "technical-office", title: "دبلومة المكتب الفني", href: "#technical-office" },
  { id: "irrigation", title: "تصميم شبكات الري", href: "#irrigation" },
  { id: "trainee-work", title: "أعمال المتدربين", href: "#trainee-work" },
  { id: "team", title: "فريقنا", href: "#team" },
  { id: "why-us", title: "لماذا تختارنا؟", href: "#why-us" },
  { id: "reviews", title: "تقييمات العملاء", href: "#reviews" },
];

export interface ProgramOverviewItem {
  id: string;
  title: string;
  titleEn: string;
  badge: string;
  description: string;
  instructor: string;
  mode: string;
  href: string;
  icon: string;
  accent: "emerald" | "primary" | "teal";
  subscribers: string;
}

export interface LandscapeCourseItem {
  id: string;
  title: string;
  titleEn: string;
  instructors: string[];
  modes: string[];
  isLiveOnly: boolean;
  image: string;
  description: string;
  topics: string[];
}

export interface ReviewItem {
  id: number;
  image: string;
  quote: string;
  highlight: string;
}

export const trainingPageData = {
  hero: {
    eyebrow: "برامج التأهيل والتدريب الهندسي",
    brandName: "المكتب الفني لأعمال اللآندسكيب",
    title: "برامج التدريب والتطوير المهني",
    subtitle:
      "مسارات هندسية متكاملة في تصميم اللآندسكيب، شبكات الري، وأعمال المكتب الفني لإعداد مهندسين محترفين مؤهلين للعمل في كبرى المشروعات داخل وخارج مصر.",
    ctaText: "استكشف الكورسات والبرامج",
    ctaHref: "#programs",
  },

  programsOverview: {
    id: "programs",
    eyebrow: "المسارات التدريبية",
    heading: "الكورسات والبرامج التدريبية المتخصصة",
    description:
      "نقدم برامج تأهيلية تطبيقية تغطي كافة متطلبات سوق العمل الهندسي، من التصميم اليدوي والإظهار ثلاثي الأبعاد إلى أعمال المكتب الفني والري المتكامل.",
    programs: [
      {
        id: "landscape",
        title: "برامج تصميم اللآندسكيب",
        titleEn: "Landscape Design Programs",
        badge: "+500 مشترك — 8 كورسات متخصصة",
        description:
          "برامج تصميم اللآندسكيب (سوفت، هارد، أثاث ومناسيب) بتقنية ثنائي وثلاثي الأبعاد (2D & 3D) تغطي كافة مراحل التصميم من الصفر حتى الإظهار المعماري الواقعي بأحدث التقنيات.",
        instructor: "م. جورج ألكسندر & م. ميادة إبراهيم",
        mode: "متاح بنظام المباشر والمسجل",
        href: "/training/landscape",
        icon: "fa-tree",
        accent: "emerald",
        subscribers: "+500 مشترك",
      },
      {
        id: "technical-office",
        title: "دبلومة المكتب الفني الشاملة",
        titleEn: "Technical Office Diploma (TOD)",
        badge: "+800 مشترك — دبلومة شاملة متكاملة (8 محاور رئيسية)",
        description:
          "دبلومة هندسية شاملة ومتكاملة (كورس متكامل يضم 8 محاور رئيسية) لإعداد مهندس مكتب فني محترف، تتناول: الأوتوكاد، الشوب دروينج، التوثيق، الحصر، المقايسات، المناقصات، والعقود.",
        instructor: "م. إسلام الشاعر",
        mode: "أونلاين مباشر + تسجيلات المحاضرات",
        href: "/training/technical-office",
        icon: "fa-building-shield",
        accent: "primary",
        subscribers: "+800 مشترك",
      },
      {
        id: "irrigation",
        title: "دبلومة تصميم شبكات الري",
        titleEn: "Irrigation Systems Design",
        badge: "+200 مشترك — مستويا الأساسيات والاحترافية",
        description:
          "برنامج تدريبي متكامل لتصميم شبكات الري ينقسم إلى مستويين متدرجين: مستوى الأساسيات ومستوى الاحترافية، ويشمل الحسابات الهيدروليكية ومحطات الرفع وأنظمة التحكم والكابلات.",
        instructor: "م. خضر شعراوي",
        mode: "أونلاين مباشر + تسجيلات المحاضرات",
        href: "/training/irrigation",
        icon: "fa-faucet-drip",
        accent: "teal",
        subscribers: "+200 مشترك",
      },
      {
        id: "volunteer",
        title: "البرامج التطوعية",
        titleEn: "Volunteer Programs",
        badge: "مبادرات مجانية",
        description:
          "كورسات وورش مجانية في شبكات الري وAutoCAD وتصميم اللآندسكيب، تُنشر عبر قناة الأكاديمية الرسمية على يوتيوب بعد اعتماد المحتوى.",
        instructor: "فريق المكتب الفني",
        mode: "محتوى يوتيوب مجاني",
        href: "/volunteer",
        icon: "fa-hand-holding-heart",
        accent: "teal",
        subscribers: "مبادرات مجتمعية",
      },
    ] as ProgramOverviewItem[],
  },

  landscapeCourses: {
    id: "landscape",
    eyebrow: "برامج الإظهار والتصميم",
    heading: "كورسات تصميم اللآندسكيب (2D & 3D)",
    description:
      "مسار متسلسل ومدروس يبدأ من أسس التصميم والرسم اليدوي والمخططات الهندسية، وصولاً إلى أقوى محركات الرندر والإخراج الواقعي السينمائي.",
    instructors: [
      {
        name: "م. جورج ألكسندر",
        title: "محاضر لآندسكيب",
        catalogRole: "Landscape Instructor",
        company: "المكتب الفني لأعمال اللآندسكيب",
        image: "/images/team/george-alexander.webp",
      },
      {
        name: "م. ميادة إبراهيم",
        title: "محاضِرة الإظهار المعماري",
        catalogRole: "Architectural Visualization Instructor",
        company: "المكتب الفني لأعمال اللآندسكيب",
        image: "/images/team/miada-ibrahim.webp",
      },
    ],
    deliveryBadge: "متاح بنظام المباشر والمسجل",
    statsBadge: "+500 مشترك من أنحاء الوطن العربي",
    coursesBadge: "8 برامج متخصصة (2D & 3D)",
    overview:
      "يقدم هذا المسار الهندسي المتكامل نخبة من المتخصصين في تصميم وإظهار اللآندسكيب: م. جورج ألكسندر وم. ميادة إبراهيم، لنقل الخبرة العملية الشاملة خطوة بخطوة؛ بدءاً من أسس التصميم والاسكتشات اليدوية، والرسومات التنفيذية ببرنامج AutoCAD، وصولاً إلى أقوى محركات النمذجة والرندر الواقعي: SketchUp, Lumion, Real-Time Landscaping, 3ds Max, Corona Renderer, و D5 Render للتأهيل للعمل الاحترافي في كبرى المشروعات.",
    curriculumNotice: "8 برامج متخصصة تغطي دورة حياة التصميم والإظهار المعماري خطوة بخطوة:",
    courses: [
      {
        id: "manual-design",
        title: "التصميم اليدوي وأسس التصميم",
        titleEn: "Manual Design & Design Principles",
        instructors: ["م. جورج ألكسندر", "م. ميادة إبراهيم"],
        modes: ["أونلاين مباشر + تسجيلات المحاضرات"],
        isLiveOnly: true,
        image: "/images/courses/manual-artistry-white.webp",
        description:
          "إتقان الرسم اليدوي، السكيتشات المعمارية، وفهم أسس التصميم والتوزيع النباتي وتدرج الفراغات والعناصر الصلبة قبل البدء الرقمي.",
        topics: [
          "أسس وعناصر تصميم اللآندسكيب",
          "الاسكتشات السريعة وتوزيع الفراغات",
          "دراسة الظلال والمناسيب يدوياً",
          "التوافق والتناغم البصري للنباتات",
        ],
      },
      {
        id: "autocad-2d",
        title: "أوتوكاد ثنائي الأبعاد للآندسكيب",
        titleEn: "AutoCAD for Landscape Design (2D)",
        instructors: ["م. جورج ألكسندر", "م. ميادة إبراهيم"],
        modes: ["أونلاين مباشر + تسجيلات المحاضرات"],
        isLiveOnly: false,
        image: "/images/courses/autocad.webp",
        description:
          "رسم المخططات المعمارية ثنائية الأبعاد، التقسيمات الهندسية، الرموز والمكتبات النباتية، ومخططات الـ Hardscape و Softscape بدقة هندسية.",
        topics: [
          "الأوامر الاحترافية لرسومات اللآندسكيب",
          "إعداد الطبقات (Layers) والبلوكات الذكية",
          "لوحات توزيع النباتات وفرش الأثاث",
          "إخراج اللوحات بمقاييس رسم معتمدة",
        ],
      },
      {
        id: "realtime-landscaping",
        title: "ريل تايم لآندسكيبنج",
        titleEn: "Real-Time Landscaping",
        instructors: ["م. جورج ألكسندر"],
        modes: ["أونلاين مباشر + تسجيلات المحاضرات"],
        isLiveOnly: false,
        image: "/images/courses/realtime-landscaping-white.webp",
        description:
          "بناء البيئات التفاعلية ثلاثية الأبعاد بسرعة وسهولة، مع مكتبات نباتية واقعية ومساقط المياه وحمامات السباحة والحدائق السكنية.",
        topics: [
          "تصميم الحدائق السكنية ثلاثية الأبعاد",
          "إنشاء المسابح والشلالات والممرات",
          "محاكاة الإضاءة والتجول الافتراضي",
          "تصدير عروض تقديمية مقنعة للعملاء",
        ],
      },
      {
        id: "sketchup",
        title: "سكتش آب للآندسكيب",
        titleEn: "SketchUp for Landscape Design",
        instructors: ["م. جورج ألكسندر", "م. ميادة إبراهيم"],
        modes: ["أونلاين مباشر + تسجيلات المحاضرات"],
        isLiveOnly: false,
        image: "/images/courses/sketchup-landscape.webp",
        description:
          "النمذجة ثلاثية الأبعاد الدقيقة للعناصر المعمارية، البرجولات، الجلسات الخارجية، وتضاريس الموقع وحساب المناسيب بدقة هندسية.",
        topics: [
          "نمذجة العناصر الصلبة (Hardscape)",
          "بناء البرجولات والمقاعد والجدران الديكورية",
          "تشكيل التضاريس والمناسيب المعقدة",
          "استيراد ملفات الأوتوكاد والتحضير للرندر",
        ],
      },
      {
        id: "lumion",
        title: "لوميون للإظهار المعماري",
        titleEn: "Lumion for Landscape Design",
        instructors: ["م. جورج ألكسندر"],
        modes: ["أونلاين مباشر + تسجيلات المحاضرات"],
        isLiveOnly: false,
        image: "/images/courses/lumion-landscape.webp",
        description:
          "إخراج اللقطات والمقاطع السينمائية الواقعية بسرعة فائقة، محاكاة حركة الرياح والماء والغيوم، وتوزيع الغطاء النباتي بكثافة واقعية.",
        topics: [
          "إعداد الخامات والمواد الواقعية (PBR)",
          "توزيع الغابات والمزروعات بنقرات سريعة",
          "ضبط الإضاءة الطبيعية وظروف الطقس",
          "إنتاج فيديوهات ورندرات سينمائية عالية الدقة",
        ],
      },
      {
        id: "3ds-max",
        title: "ثري دي ماكس للآندسكيب",
        titleEn: "3ds Max for Landscape Design",
        instructors: ["م. جورج ألكسندر"],
        modes: ["أونلاين مباشر + تسجيلات المحاضرات"],
        isLiveOnly: false,
        image: "/images/courses/3ds-max-landscape.webp",
        description:
          "النمذجة ثلاثية الأبعاد المتقدمة للكتل المعمارية والعناصر الخارجية وتضاريس اللآندسكيب المعقدة وإدارة المشاهد الضخمة.",
        topics: [
          "النمذجة ثلاثية الأبعاد لعناصر اللآندسكيب والفرش",
          "تشكيل التضاريس والمناسيب المعقدة بالموقع",
          "إدارة وتنظيم المشاهد والبلوكات الضخمة",
          "تجهيز المشهد والتكامل مع محركات الرندر",
        ],
      },
      {
        id: "corona-renderer",
        title: "كورونا رندر للآندسكيب",
        titleEn: "Corona Renderer for Landscape",
        instructors: ["م. جورج ألكسندر"],
        modes: ["أونلاين مباشر + تسجيلات المحاضرات"],
        isLiveOnly: false,
        image: "/images/courses/corona-renderer-landscape.webp",
        description:
          "أعلى درجات الواقعية البصرية (Photorealism) وضبط خامات الـ PBR والإضاءة وتوزيع مصفوفات النباتات بنظام Corona Scatter.",
        topics: [
          "إعداد وضبط الخامات والمواد الواقعية الفائقة (PBR)",
          "نظام Corona Scatter لتوزيع الغطاء النباتي والمزروعات",
          "معالجة وضبط الإضاءة النهارية والليلية والـ HDRI",
          "الإخراج والرندر الواقعي النهائي للمشاريع الكبرى",
        ],
      },
      {
        id: "d5-render",
        title: "D5 رندر للآندسكيب",
        titleEn: "D5 Render for Landscape",
        instructors: ["م. ميادة إبراهيم"],
        modes: ["أونلاين مباشر + تسجيلات المحاضرات"],
        isLiveOnly: true,
        image: "/images/courses/d5-render-official.webp",
        description:
          "محرك الرندر الأحدث بتقنية Real-Time Ray Tracing وميزات الذكاء الاصطناعي لتسريع الإخراج وتحقيق واقعية استثنائية.",
        topics: [
          "تتبع الأشعة في الوقت الفعلي (Ray Tracing)",
          "مكتبات النباتات والخامات المتطورة",
          "الربط المباشر مع برامج النمذجة (Live Sync)",
          "توليد مشاهد فائقة الجودة بوقت قياسي",
        ],
      },
    ] as LandscapeCourseItem[],
  },

  technicalOfficeDiploma: {
    id: "technical-office",
    eyebrow: "برنامج التأهيل التنفيذي",
    heading: "دبلومة المكتب الفني الشاملة (TOD)",
    subtitle: "Technical Office Diploma — دبلومة شاملة متكاملة (كورس واحد متكامل يضم 8 محاور رئيسية)",
    instructor: {
      name: "م. إسلام الشاعر",
      title: "المدير التنفيذي والمؤسس",
      catalogRole: "Executive Director & Founder",
      company: "المكتب الفني لأعمال اللآندسكيب",
      image: "/images/team/eslam-elshaer.webp",
    },
    deliveryBadge: "أونلاين مباشر + تسجيلات المحاضرات",
    statsBadge: "+800 مشترك من أنحاء الوطن العربي",
    overview:
      "نقدم دبلومة المكتب الفني الشاملة (TOD) كبرنامج تدريبي متكامل واحد يتناول 8 محاور رئيسية تغطي كافة المهارات والأعمال العملية المطلوبة لدى شركات مقاولات اللآندسكيب بغرض التأهيل للعمل داخل أو خارج جمهورية مصر العربية، بالتطبيق على مشاريع حقيقية شاملة الري والزراعة والهاردسكيب.",
    curriculumNotice: "دبلومة هندسية كاملة وشاملة (كورس واحد متكامل) يتناول 8 محاور رئيسية لتغطية دورة حياة المشروع:",
    curriculum: [
      {
        id: "tod-autocad",
        number: "01",
        title: "AutoCAD in Technical Office",
        titleAr: "أوتوكاد المكتب الفني",
        description: "شرح عملي لبرنامج الأوتوكاد المتخصص في اللآندسكيب من الصفر، واحتراف أوامر الإخراج السريع والطبقات القياسية.",
        icon: "fa-pen-ruler",
      },
      {
        id: "tod-shopdrawings",
        number: "02",
        title: "Shop Drawings",
        titleAr: "المخططات التنفيذية",
        description: "إعداد اللوحات التنفيذية للري والزراعة والهاردسكيب خطوة بخطوة بالتطبيق العملي المباشر ونماذج التفاصيل الإنشائية.",
        icon: "fa-drafting-compass",
      },
      {
        id: "tod-documentation",
        number: "03",
        title: "Documentation & Logs",
        titleAr: "التوثيق وإدارة الوثائق",
        description: "كافة ورقيات ومستندات المكتب الفني والدورة المستندية للمشروع (RFI, Material Submittal, Inspection Request) مع نماذج جاهزة.",
        icon: "fa-folder-tree",
      },
      {
        id: "tod-cost",
        number: "04",
        title: "Cost Estimation",
        titleAr: "التسعير وتحليل التكاليف",
        description: "أعمال التسعير وتحليل الأسعار (Cost Breakdown) لكافة بنود الري والزراعة بأساليب واستراتيجيات مختلفة لضمان هامش الربح.",
        icon: "fa-calculator",
      },
      {
        id: "tod-invoices",
        number: "05",
        title: "Invoices & Contracts",
        titleAr: "المستخلصات والعقود",
        description: "إعداد المستخلصات من الصفر وفهم نسب الصرف والاستقطاعات والدفعة المقدمة مع قراءة دقيقة لعقود اللآندسكيب ونماذج الفيديك.",
        icon: "fa-file-invoice-dollar",
      },
      {
        id: "tod-tenders",
        number: "06",
        title: "Tenders & Bidding",
        titleAr: "المناقصات والعطاءات",
        description: "فهم شامل لمستندات المناقصة وإعداد العروض الفنية والمالية مع فهم طبيعة المناقصات واستراتيجيات الفوز بالمشاريع.",
        icon: "fa-handshake",
      },
      {
        id: "tod-boq",
        number: "07",
        title: "BOQ & Quantity Surveying",
        titleAr: "حصر الكميات والمقايسات",
        description: "حصر الكميات لكل بنود الري والزراعة وإعداد المقايسات الهندسية مع طرق مختلفة وليسبات متطورة لتسريع ودقة الحصر.",
        icon: "fa-table-list",
      },
      {
        id: "tod-closeout",
        number: "08",
        title: "Project Close Out",
        titleAr: "إغلاق وتسليم المشروع",
        description: "إعداد لوحات As-Built باستخدام النقاط المساحية، وكيفية التعامل مع الرفع المساحي وإغلاق المشروع وحل مشاكل الاستلام.",
        icon: "fa-circle-check",
      },
    ],
  },

  irrigationDiploma: {
    id: "irrigation",
    eyebrow: "الهندسة الهيدروليكية",
    heading: "دبلومة تصميم شبكات الري (Irrigation Systems)",
    subtitle: "برنامج شامل لتصميم شبكات الري بالتطبيق العملي على أقوى برامج التصميم الهيدروليكي",
    instructor: {
      name: "م. خضر شعراوي",
      title: "محاضر شبكات الري",
      catalogRole: "Irrigation Instructor",
      company: "المكتب الفني لأعمال اللآندسكيب",
      image: "/images/team/khedr-shaarawy.webp",
    },
    deliveryBadge: "أونلاين مباشر + تسجيلات المحاضرات",
    statsBadge: "+200 مشترك من أنحاء الوطن العربي",
    overview:
      "برنامج شامل لتصميم شبكات الري الرئيسية والفرعية ومحطات الرفع والكابلات وكافة الحسابات الهيدروليكية الخاصة بالشبكة بالتطبيق على أقوى برامج وأدوات التصميم المطلوبة في سوق العمل، والتي تغطي كافة احتياجات مصمم الري من الصفر للاحتراف وبأفضل الأساليب المتبعة في المكاتب الفنية.",
    packages: [
      {
        id: "core-package",
        number: "01",
        name: "مستوى الأساسيات",
        nameEn: "Basic Level (Core Package)",
        level: "من الصفر حتى التأسيس المتقن — From Zero to Core Mastery",
        tools: "AutoCAD & Excel",
        image: "/images/courses/irrigation-core-package.jpg",
        badge: "المستوى الأول: الأساسيات",
        topics: [
          "تحليل الموقع ومتطلبات التصميم (Site Analysis & Design Requirements)",
          "التعرف على مكونات ومنتجات شبكات الري (Irrigation Products)",
          "أسس تصميم شبكات الري وتوزيع الرشاشات والموزعات (Principles of Irrigation)",
          "حسابات الكابلات وأنظمة التحكم الكهربائي (Cables & Control Systems)",
          "حصر الكميات وإعداد جداول المقايسات (Quantity Takeoff & BOQ)",
          "جدولة الري وحسابات الفقد الهيدروليكي (Irrigation Scheduling & Hydraulic Loss)",
        ],
      },
      {
        id: "master-package",
        number: "02",
        name: "مستوى الاحترافية",
        nameEn: "Professional Level (Master Package)",
        level: "المستوى المتقدم والتحليل الهيدروليكي — Advanced Level",
        tools: "RainCAD & WaterGEMS",
        image: "/images/courses/irrigation-master-package.jpg",
        badge: "المستوى الثاني: الاحترافية",
        topics: [
          "النمذجة الهيدروليكية الرقمية للشبكات الكبرى والمتشعبة",
          "تصميم وحسابات الري المتقدمة عبر برنامج RainCAD",
          "محاكاة ضغوط وسريان المياه باستخدام برنامج WaterGEMS",
          "توصيف واختيار محطات الرفع والمضخات ومطابقة منحنيات التشغيل",
          "أنظمة التحكم الآلي المركزي ومحابس تخفيض وتثبيت الضغط",
          "إعداد المخططات الهيدروليكية التنفيذية للمشاريع الكبرى",
        ],
      },
    ],
  },

  traineeWork: {
    id: "trainee-work",
    eyebrow: "معرض التطبيقات العملية",
    heading: "من أعمال متدربينا",
    subtitle:
      "نماذج حقيقية من مشاريع اللآندسكيب التي نفذها متدربونا خلال البرامج والدبلومات التدريبية.",
    ctaBadge: "أكثر من 200+ مشروع وتطبيق عملي من إنجاز مهندسينا ومتدربينا",
    ctaButton: "طلب نماذج إضافية من أعمال المتدربين",
    ctaWhatsappMsg:
      "مرحباً المكتب الفني لأعمال اللآندسكيب، أود الاطلاع على مزيد من نماذج أعمال ومشروعات متدربي دورات اللآندسكيب",
    projectsRow1: [
      "/images/projects/1.webp",
      "/images/projects/4.webp",
      "/images/projects/7.webp",
      "/images/projects/10.webp",
      "/images/projects/14.webp",
      "/images/projects/18.webp",
      "/images/projects/23.webp",
      "/images/projects/28.webp",
      "/images/projects/34.webp",
      "/images/projects/41.webp",
      "/images/projects/48.webp",
      "/images/projects/50.webp",
      "/images/projects/57.webp",
      "/images/projects/66.webp",
      "/images/projects/73.webp",
      "/images/projects/81.webp",
      "/images/projects/92.webp",
      "/images/projects/100.webp",
      "/images/projects/108.webp",
      "/images/projects/115.webp",
    ],
    projectsRow2: [
      "/images/projects/122.webp",
      "/images/projects/129.webp",
      "/images/projects/136.webp",
      "/images/projects/144.webp",
      "/images/projects/151.webp",
      "/images/projects/158.webp",
      "/images/projects/165.webp",
      "/images/projects/172.webp",
      "/images/projects/179.webp",
      "/images/projects/186.webp",
      "/images/projects/193.webp",
      "/images/projects/200.webp",
      "/images/projects/204.webp",
      "/images/projects/208.webp",
      "/images/projects/212.webp",
      "/images/projects/12.webp",
      "/images/projects/25.webp",
      "/images/projects/37.webp",
      "/images/projects/75.webp",
      "/images/projects/95.webp",
    ],
  },

  reviews: {
    id: "reviews",
    eyebrow: "آراء موثقة",
    heading: "تقييمات عملائنا ومتدربينا",
    subtitle:
      "شكراً من القلب لكل من يثق بنا ويدعمنا ويجعلنا خياره الأول في التأهيل والتطوير الهندسي.",
    items: [
      {
        id: 1,
        image: "/images/reviews/review-1.png",
        quote: "إشادة بأسلوب م. إسلام الشاعر المميز في تبسيط موضوعات المكتب الفني والدورة المستندية بطريقة عملية واضحة.",
        highlight: "دبلومة المكتب الفني (TOD)",
      },
      {
        id: 2,
        image: "/images/reviews/review-2.png",
        quote: "تقييم متميز لكورس اللآندسكيب والمتابعة المستمرة والإجابة على كافة التساؤلات داخل وخارج المحاضرات.",
        highlight: "تصميم اللآندسكيب 2D & 3D",
      },
      {
        id: 3,
        image: "/images/reviews/review-3.png",
        quote: "شكر وتقدير للدقة العلمية في شرح الحسابات الهيدروليكية لشبكات الري مع م. خضر شعراوي.",
        highlight: "تصميم شبكات الري",
      },
      {
        id: 4,
        image: "/images/reviews/review-4.png",
        quote: "إشادة باحترافية كورس الماكس والكورونا رندر وتوفير معلومات حقيقية من واقع المشروعات الكبرى.",
        highlight: "3ds Max & Corona Render",
      },
      {
        id: 5,
        image: "/images/reviews/review-5.png",
        quote: "انطباع رائع عن المتابعة والدعم المستمر بعد انتهاء الكورس ومراجعة التطبيقات خطوة بخطوة.",
        highlight: "المتابعة والدعم المستمر",
      },
      {
        id: 6,
        image: "/images/reviews/review-6.png",
        quote: "ثناء على شمولية المحتوى الهندسي وقيمته الكبيرة للمهندسين العاملين بشركات المقاولات.",
        highlight: "التأهيل لسوق العمل",
      },
      {
        id: 7,
        image: "/images/reviews/review-7.png",
        quote: "تقدير خاص لأمانة المحاضرين وحرصهم على إيصال كل معلومة وتوفير مراجع تطبيقية دائمة للمتدربين.",
        highlight: "الأمانة في الشرح",
      },
      {
        id: 8,
        image: "/images/reviews/review-8.png",
        quote: "تجربة تعليمية مثمرة أهلتني مباشرة للتعامل مع مشروعات اللآندسكيب والمكتب الفني بثقة تامة.",
        highlight: "التطوير المهني الشامل",
      },
    ] as ReviewItem[],
  },

  cta: {
    title: "ابدأ رحلتك التدريبية معنا اليوم",
    description:
      "انضم إلى أكثر من +8000 متدرب من جميع أنحاء الوطن العربي واكتسب المهارات العملية المطلوبة لسوق العمل في تصميم اللآندسكيب، شبكات الري، وأعمال المكتب الفني.",
    whatsappNumber: "+201021481109",
    whatsappText: "تواصل عبر واتساب للاستفسار والحجز",
    contactHref: "/contact",
    contactText: "تواصل معنا مباشرة",
  },
};
