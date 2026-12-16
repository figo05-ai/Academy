export interface InstructorCourse {
  id: string;
  title: string;
  titleEn: string;
  modes: string[];
  isLiveOnly: boolean;
  image: string;
  description: string;
  trainingAnchor: string;
  whatsappMessage: string;
  instructorSlugs: string[];
}

export interface TeamMember {
  id: number;
  slug: string;
  name: string;
  englishName: string;
  role: string;
  catalogRole: string;
  specialization: string;
  image: string;
  bio: string;
  courseIds: string[];
}

export const allInstructorCourses: InstructorCourse[] = [
  {
    id: "tod-diploma",
    title: "دبلومة المكتب الفني الشاملة (TOD)",
    titleEn: "Technical Office Diploma (TOD)",
    modes: ["أونلاين مباشر + تسجيلات المحاضرات"],
    isLiveOnly: true,
    image: "/images/courses/technical-office-diploma.webp",
    description:
      "دبلومة هندسية شاملة ومتكاملة (كورس متكامل يضم 8 محاور رئيسية) لإعداد مهندس مكتب فني محترف، تتناول: الأوتوكاد، الشوب دروينج، التوثيق، الحصر، المقايسات، المناقصات، والعقود.",
    trainingAnchor: "/training#technical-office",
    whatsappMessage:
      "مرحباً المكتب الفني لأعمال اللآندسكيب، أود الاستفسار والتسجيل في دبلومة المكتب الفني الشاملة (TOD) مع م. إسلام الشاعر",
    instructorSlugs: ["eslam-elshaer"],
  },
  {
    id: "manual-design",
    title: "التصميم اليدوي وأسس التصميم",
    titleEn: "Manual Design & Design Principles",
    modes: ["أونلاين مباشر + تسجيلات المحاضرات"],
    isLiveOnly: true,
    image: "/images/courses/manual-artistry-white.webp",
    description:
      "إتقان الرسم اليدوي، السكيتشات المعمارية، وفهم أسس التصميم والتوزيع النباتي وتدرج الفراغات والعناصر الصلبة قبل البدء الرقمي.",
    trainingAnchor: "/training#landscape",
    whatsappMessage:
      "مرحباً المكتب الفني لأعمال اللآندسكيب، أود الاستفسار والتسجيل في كورس التصميم اليدوي وأسس التصميم",
    instructorSlugs: ["george-alexander", "miada-ibrahim"],
  },
  {
    id: "autocad-2d",
    title: "أوتوكاد ثنائي الأبعاد للآندسكيب",
    titleEn: "AutoCAD for Landscape Design (2D)",
    modes: ["أونلاين مباشر + تسجيلات المحاضرات"],
    isLiveOnly: false,
    image: "/images/courses/autocad.webp",
    description:
      "رسم المخططات المعمارية ثنائية الأبعاد، التقسيمات الهندسية، الرموز والمكتبات النباتية، ومخططات الـ Hardscape و Softscape بدقة هندسية.",
    trainingAnchor: "/training#landscape",
    whatsappMessage:
      "مرحباً المكتب الفني لأعمال اللآندسكيب، أود الاستفسار والتسجيل في كورس أوتوكاد ثنائي الأبعاد للآندسكيب",
    instructorSlugs: ["george-alexander", "miada-ibrahim"],
  },
  {
    id: "realtime-landscaping",
    title: "ريل تايم لآندسكيبنج",
    titleEn: "Real-Time Landscaping",
    modes: ["أونلاين مباشر + تسجيلات المحاضرات"],
    isLiveOnly: false,
    image: "/images/courses/realtime-landscaping-white.webp",
    description:
      "بناء البيئات التفاعلية ثلاثية الأبعاد بسرعة وسهولة، مع مكتبات نباتية واقعية ومساقط المياه وحمامات السباحة والحدائق السكنية.",
    trainingAnchor: "/training#landscape",
    whatsappMessage:
      "مرحباً المكتب الفني لأعمال اللآندسكيب، أود الاستفسار والتسجيل في كورس ريل تايم لآندسكيبنج مع م. جورج ألكسندر",
    instructorSlugs: ["george-alexander"],
  },
  {
    id: "sketchup",
    title: "سكتش آب للآندسكيب",
    titleEn: "SketchUp for Landscape Design",
    modes: ["أونلاين مباشر + تسجيلات المحاضرات"],
    isLiveOnly: false,
    image: "/images/courses/sketchup-landscape.webp",
    description:
      "النمذجة ثلاثية الأبعاد الدقيقة للعناصر المعمارية، البرجولات، الجلسات الخارجية، وتضاريس الموقع وحساب المناسيب بدقة هندسية.",
    trainingAnchor: "/training#landscape",
    whatsappMessage:
      "مرحباً المكتب الفني لأعمال اللآندسكيب، أود الاستفسار والتسجيل في كورس سكتش آب للآندسكيب",
    instructorSlugs: ["george-alexander", "miada-ibrahim"],
  },
  {
    id: "lumion",
    title: "لوميون للإظهار المعماري",
    titleEn: "Lumion for Landscape Design",
    modes: ["أونلاين مباشر + تسجيلات المحاضرات"],
    isLiveOnly: false,
    image: "/images/courses/lumion-landscape.webp",
    description:
      "إخراج اللقطات والمقاطع السينمائية الواقعية بسرعة فائقة، محاكاة حركة الرياح والماء والغيوم، وتوزيع الغطاء النباتي بكثافة واقعية.",
    trainingAnchor: "/training#landscape",
    whatsappMessage:
      "مرحباً المكتب الفني لأعمال اللآندسكيب، أود الاستفسار والتسجيل في كورس لوميون للإظهار المعماري مع م. جورج ألكسندر",
    instructorSlugs: ["george-alexander"],
  },
  {
    id: "3ds-max",
    title: "ثري دي ماكس للآندسكيب",
    titleEn: "3ds Max for Landscape Design",
    modes: ["أونلاين مباشر + تسجيلات المحاضرات"],
    isLiveOnly: false,
    image: "/images/courses/3ds-max-landscape.webp",
    description:
      "النمذجة ثلاثية الأبعاد المتقدمة للكتل المعمارية والعناصر الخارجية وتضاريس اللآندسكيب المعقدة وإدارة المشاهد الضخمة.",
    trainingAnchor: "/training#landscape",
    whatsappMessage:
      "مرحباً المكتب الفني لأعمال اللآندسكيب، أود الاستفسار والتسجيل في كورس ثري دي ماكس للآندسكيب مع م. جورج ألكسندر",
    instructorSlugs: ["george-alexander"],
  },
  {
    id: "corona-renderer",
    title: "كورونا رندر للآندسكيب",
    titleEn: "Corona Renderer for Landscape",
    modes: ["أونلاين مباشر + تسجيلات المحاضرات"],
    isLiveOnly: false,
    image: "/images/courses/corona-renderer-landscape.webp",
    description:
      "أعلى درجات الواقعية البصرية (Photorealism) وضبط خامات الـ PBR والإضاءة وتوزيع مصفوفات النباتات بنظام Corona Scatter.",
    trainingAnchor: "/training#landscape",
    whatsappMessage:
      "مرحباً المكتب الفني لأعمال اللآندسكيب، أود الاستفسار والتسجيل في كورس كورونا رندر للآندسكيب مع م. جورج ألكسندر",
    instructorSlugs: ["george-alexander"],
  },
  {
    id: "d5-render",
    title: "D5 رندر للآندسكيب",
    titleEn: "D5 Render for Landscape",
    modes: ["أونلاين مباشر + تسجيلات المحاضرات"],
    isLiveOnly: true,
    image: "/images/courses/d5-render-official.webp",
    description:
      "محرك الرندر الأحدث بتقنية Real-Time Ray Tracing وميزات الذكاء الاصطناعي لتسريع الإخراج وتحقيق واقعية استثنائية.",
    trainingAnchor: "/training#landscape",
    whatsappMessage:
      "مرحباً المكتب الفني لأعمال اللآندسكيب، أود الاستفسار والتسجيل في كورس D5 رندر للآندسكيب مع م. ميادة إبراهيم",
    instructorSlugs: ["miada-ibrahim"],
  },
  {
    id: "irrigation-level-1",
    title: "دبلومة تصميم شبكات الري — المستوى الأول",
    titleEn: "Irrigation Systems Design — Level 1 (Core)",
    modes: ["أونلاين مباشر + تسجيلات المحاضرات"],
    isLiveOnly: true,
    image: "/images/courses/irrigation-core-package.webp",
    description:
      "مستوى الأساسيات: تحليل الموقع، مكونات الري، أسس توزيع الرشاشات، حسابات الكابلات والتحكم، وحصر الكميات وجدولة الري.",
    trainingAnchor: "/training#irrigation",
    whatsappMessage:
      "مرحباً المكتب الفني لأعمال اللآندسكيب، أود الاستفسار والتسجيل في دبلومة شبكات الري (المستوى الأول - الأساسيات) مع م. خضر شعراوي",
    instructorSlugs: ["khedr-shaarawy"],
  },
  {
    id: "irrigation-level-2",
    title: "دبلومة تصميم شبكات الري — المستوى الثاني",
    titleEn: "Irrigation Systems Design — Level 2 (Master)",
    modes: ["أونلاين مباشر + تسجيلات المحاضرات"],
    isLiveOnly: true,
    image: "/images/courses/irrigation-master-package.webp",
    description:
      "مستوى الاحترافية والتحليل الهيدروليكي المتقدم عبر برامج RainCAD & WaterGEMS، محطات الرفع، المضخات، والمشاريع الكبرى المتشعبة.",
    trainingAnchor: "/training#irrigation",
    whatsappMessage:
      "مرحباً المكتب الفني لأعمال اللآندسكيب، أود الاستفسار والتسجيل في دبلومة شبكات الري (المستوى الثاني - الاحترافية) مع م. خضر شعراوي",
    instructorSlugs: ["khedr-shaarawy"],
  },
];

export const teamData: TeamMember[] = [
  {
    id: 1,
    slug: "eslam-elshaer",
    name: "م. إسلام الشاعر",
    englishName: "Eng. Eslam Elshaer",
    role: "المدير التنفيذي والمؤسس",
    catalogRole: "Executive Director & Founder",
    specialization:
      "اللآندسكيب وشبكات الري، إدارة المكتب الفني، وتأهيل وتدريب مهندسي اللآندسكيب",
    image: "/images/team/eslam-elshaer.webp",
    bio:
      "المدير التنفيذي والمؤسس للمكتب الفني لأعمال اللآندسكيب.\n\n" +
      "مهندس متخصص في اللآندسكيب وشبكات الري، ومحاضر دولي معتمد لدى المكتب الفني لأعمال اللآندسكيب.\n\n" +
      "حاصل على TOT من جامعة عين شمس، ومحاضر دولي معتمد من Cambridge Academy الدولية.\n\n" +
      "يمتلك خبرة واسعة في كبرى مشروعات اللآندسكيب داخل مصر والمملكة العربية السعودية، ويقدم «دبلومة المكتب الفني الشاملة» بهدف تطوير وتأهيل مهندسي اللآندسكيب في أنحاء الوطن العربي.\n\n" +
      "يقدم الدبلومة بمحتوى قوي وتدريب عملي مكثف، وبأسلوب واضح ومبسط في إيصال المعلومة، انطلاقًا من رغبته الحقيقية في إحداث فارق في مجال اللآندسكيب، من خلال تأهيل الكفاءات وإعداد الطلاب والخريجين لمتطلبات سوق العمل.",
    courseIds: ["tod-diploma"],
  },
  {
    id: 2,
    slug: "george-alexander",
    name: "م. جورج ألكسندر",
    englishName: "George Alexander",
    role: "محاضر تصميم اللآندسكيب",
    catalogRole: "Landscape Instructor",
    specialization:
      "أسس التصميم المعماري، الرسم والاسكتشات اليدوية، والنمذجة ثلاثية الأبعاد ومحركات الرندر والإظهار الواقعي (2D & 3D)",
    image: "/images/team/george-alexander.webp",
    bio:
      "مهندس متخصص ومحاضر برامج التصميم والإظهار المعماري في «المكتب الفني لأعمال اللآندسكيب»، يقدم تدريبات تطبيقية متخصصة في التصميم اليدوي وبرامج AutoCAD, Real-Time Landscaping, SketchUp, Lumion, 3ds Max, و Corona Renderer للمشاريع السكنية والتجارية.",
    courseIds: [
      "manual-design",
      "autocad-2d",
      "realtime-landscaping",
      "sketchup",
      "lumion",
      "3ds-max",
      "corona-renderer",
    ],
  },
  {
    id: 3,
    slug: "khedr-shaarawy",
    name: "م. خضر شعراوي",
    englishName: "Eng. Khedr Shaarawy",
    role: "محاضر شبكات الري",
    catalogRole: "Irrigation Instructor",
    specialization:
      "تصميم شبكات الري باستخدام AutoCAD وRainCAD وWaterGEMS وCivil 3D، ونمذجة أنظمة الري باستخدام Revit",
    image: "/images/team/khedr-shaarawy.webp",
    bio:
      "محاضر متخصص في تصميم شبكات الري باستخدام مجموعة من البرامج الهندسية المتخصصة، أبرزها AutoCAD وRainCAD وWaterGEMS وCivil 3D، بالإضافة إلى نمذجة أنظمة الري باستخدام Revit.\n\n" +
      "يشغل منصب مهندس مكتب فني أول ومتخصص في تصميم شبكات الري (Senior Technical Office Engineer & Irrigation Design Engineer) لدى أحد الوكلاء المعتمدين لشركة Rain Bird العالمية المتخصصة في منتجات الري، ويجمع بين الخبرة العملية في تنفيذ وتطوير التصميمات الهندسية والخبرة في التعامل مع منتجات وأنظمة الري العالمية.\n\n" +
      "شارك في تصميم وتطوير أكثر من 200 مشروع داخل مصر وخارجها، مع تركيز ملحوظ على المشروعات الدولية في المملكة العربية السعودية والإمارات العربية المتحدة وقطر والعراق، والتي شملت مشروعات كبرى في مجالات اللآندسكيب والملاعب والمنشآت التعليمية والمرافق العامة.\n\n" +
      "ويقدم دورات متخصصة في تصميم شبكات الري، مع التركيز على نقل الخبرات العملية المستمدة من المشروعات الفعلية، والربط بين الأسس العلمية والتطبيق الهندسي؛ بدايةً من دراسة الموقع وتحليل متطلبات التصميم، مرورًا بتصميم الشبكات واختيار المنتجات وتوزيع الرشاشات ومسارات المواسير، وصولًا إلى إعداد اللوحات التنفيذية باستخدام البرامج الهندسية المتخصصة، بما يؤهل المتدربين لاكتساب منهجية تصميم احترافية والاستعداد لمتطلبات سوق العمل.",
    courseIds: ["irrigation-level-1", "irrigation-level-2"],
  },
  {
    id: 4,
    slug: "miada-ibrahim",
    name: "م. ميادة إبراهيم",
    englishName: "Eng. Miada Ibrahim",
    role: "محاضِرة الإظهار المعماري",
    catalogRole: "Architectural Visualization Instructor",
    specialization:
      "الإظهار المعماري ثلاثي الأبعاد (3D Visualization)، تصميم الفراغات الخارجية، وتنسيق المواقع",
    image: "/images/team/miada-ibrahim.webp",
    bio:
      "محاضِرة متخصصة في الإظهار المعماري لدى المكتب الفني لأعمال اللآندسكيب، وتعمل في مجال الإظهار ثلاثي الأبعاد (3D Visualizer)، وتمتلك خبرة واسعة في تصميم الفراغات الخارجية وتنسيق المواقع.\n\n" +
      "تخرّجت في كلية الهندسة الزراعية، وحصلت على دبلومة تنسيق المواقع من كلية التخطيط العمراني.\n\n" +
      "نفّذت مشروعات تصميم متنوعة شملت الفلل والكمبوندات السكنية، والمراكز والمناطق التجارية، والمرافق الخدمية والرياضية، والمناطق الصناعية الكبرى، داخل مصر وليبيا ودول الخليج.\n\n" +
      "وتقدّم في محاضراتها محتوى تطبيقيًا مستمدًا من مشروعات واقعية، مع التركيز على تحويل الفكرة التصميمية إلى دراسة بصرية واقعية ومدروسة، بما يسهم في بناء أسلوب تصميمي واضح لدى المتدربين، ويؤهلهم لمتطلبات سوق العمل.",
    courseIds: ["manual-design", "autocad-2d", "sketchup", "d5-render"],
  },
];

// Alias for backwards compatibility
export const instructorsData = teamData;
export type Instructor = TeamMember;

/**
 * Helper query functions
 */
export function getAllInstructors(): TeamMember[] {
  return teamData;
}

export function getAllInstructorSlugs(): string[] {
  return teamData.map((item) => item.slug);
}

export function getInstructorBySlug(slug: string): TeamMember | undefined {
  return teamData.find((item) => item.slug === slug);
}

export function getCoursesForInstructor(slug: string): InstructorCourse[] {
  return allInstructorCourses.filter((course) =>
    course.instructorSlugs.includes(slug)
  );
}
