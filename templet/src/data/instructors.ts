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
    modes: ["أونلاين مباشر تفاعلي فقط (Live Only)"],
    isLiveOnly: true,
    image: "/images/courses/technical-office-diploma.webp",
    description:
      "دبلومة هندسية شاملة ومتكاملة (كورس متكامل يضم 8 محاور رئيسية) لإعداد مهندس مكتب فني محترف، تتناول: الأوتوكاد، الشوب دروينج، التوثيق، الحصر، المقايسات، المناقصات، والعقود.",
    trainingAnchor: "/training#technical-office",
    whatsappMessage:
      "مرحباً المكتب الفني لأعمال اللاندسكيب، أود الاستفسار والتسجيل في دبلومة المكتب الفني الشاملة (TOD) مع م. إسلام الشاعر",
    instructorSlugs: ["eslam-elshaer"],
  },
  {
    id: "manual-design",
    title: "التصميم اليدوي وأسس التصميم",
    titleEn: "Manual Design & Design Principles",
    modes: ["مباشر تفاعلي فقط (Live Only)"],
    isLiveOnly: true,
    image: "/images/courses/manual-artistry-white.webp",
    description:
      "إتقان الرسم اليدوي، السكيتشات المعمارية، وفهم أسس التصميم والتوزيع النباتي وتدرج الفراغات والعناصر الصلبة قبل البدء الرقمي.",
    trainingAnchor: "/training#landscape",
    whatsappMessage:
      "مرحباً المكتب الفني لأعمال اللاندسكيب، أود الاستفسار والتسجيل في كورس التصميم اليدوي وأسس التصميم",
    instructorSlugs: ["george-alexander", "miada-ibrahim"],
  },
  {
    id: "autocad-2d",
    title: "أوتوكاد ثنائي الأبعاد للاندسكيب",
    titleEn: "AutoCAD for Landscape Design (2D)",
    modes: ["مباشر تفاعلي (Live)", "مسجل (Recorded)"],
    isLiveOnly: false,
    image: "/images/courses/autocad.webp",
    description:
      "رسم المخططات المعمارية ثنائية الأبعاد، التقسيمات الهندسية، الرموز والمكتبات النباتية، ومخططات الـ Hardscape و Softscape بدقة هندسية.",
    trainingAnchor: "/training#landscape",
    whatsappMessage:
      "مرحباً المكتب الفني لأعمال اللاندسكيب، أود الاستفسار والتسجيل في كورس أوتوكاد ثنائي الأبعاد للاندسكيب",
    instructorSlugs: ["george-alexander", "miada-ibrahim"],
  },
  {
    id: "realtime-landscaping",
    title: "ريل تايم لاندسكيبنج",
    titleEn: "Real-Time Landscaping",
    modes: ["مباشر تفاعلي (Live)", "مسجل (Recorded)"],
    isLiveOnly: false,
    image: "/images/courses/realtime-landscaping-white.webp",
    description:
      "بناء البيئات التفاعلية ثلاثية الأبعاد بسرعة وسهولة، مع مكتبات نباتية واقعية ومساقط المياه وحمامات السباحة والحدائق السكنية.",
    trainingAnchor: "/training#landscape",
    whatsappMessage:
      "مرحباً المكتب الفني لأعمال اللاندسكيب، أود الاستفسار والتسجيل في كورس ريل تايم لاندسكيبنج مع م. جورج ألكسندر",
    instructorSlugs: ["george-alexander"],
  },
  {
    id: "sketchup",
    title: "سكتش آب للاندسكيب",
    titleEn: "SketchUp for Landscape Design",
    modes: ["مباشر تفاعلي (Live)", "مسجل (Recorded)"],
    isLiveOnly: false,
    image: "/images/courses/sketchup-landscape.webp",
    description:
      "النمذجة ثلاثية الأبعاد الدقيقة للعناصر المعمارية، البرجولات، الجلسات الخارجية، وتضاريس الموقع وحساب المناسيب بدقة هندسية.",
    trainingAnchor: "/training#landscape",
    whatsappMessage:
      "مرحباً المكتب الفني لأعمال اللاندسكيب، أود الاستفسار والتسجيل في كورس سكتش آب للاندسكيب",
    instructorSlugs: ["george-alexander", "miada-ibrahim"],
  },
  {
    id: "lumion",
    title: "لوميون للإظهار المعماري",
    titleEn: "Lumion for Landscape Design",
    modes: ["مباشر تفاعلي (Live)", "مسجل (Recorded)"],
    isLiveOnly: false,
    image: "/images/courses/lumion-landscape.webp",
    description:
      "إخراج اللقطات والمقاطع السينمائية الواقعية بسرعة فائقة، محاكاة حركة الرياح والماء والغيوم، وتوزيع الغطاء النباتي بكثافة واقعية.",
    trainingAnchor: "/training#landscape",
    whatsappMessage:
      "مرحباً المكتب الفني لأعمال اللاندسكيب، أود الاستفسار والتسجيل في كورس لوميون للإظهار المعماري مع م. جورج ألكسندر",
    instructorSlugs: ["george-alexander"],
  },
  {
    id: "3ds-max",
    title: "ثري دي ماكس للاندسكيب",
    titleEn: "3ds Max for Landscape Design",
    modes: ["مباشر تفاعلي (Live)", "مسجل (Recorded)"],
    isLiveOnly: false,
    image: "/images/courses/3ds-max-landscape.webp",
    description:
      "النمذجة ثلاثية الأبعاد المتقدمة للكتل المعمارية والعناصر الخارجية وتضاريس اللاندسكيب المعقدة وإدارة المشاهد الضخمة.",
    trainingAnchor: "/training#landscape",
    whatsappMessage:
      "مرحباً المكتب الفني لأعمال اللاندسكيب، أود الاستفسار والتسجيل في كورس ثري دي ماكس للاندسكيب مع م. جورج ألكسندر",
    instructorSlugs: ["george-alexander"],
  },
  {
    id: "corona-renderer",
    title: "كورونا رندر للاندسكيب",
    titleEn: "Corona Renderer for Landscape",
    modes: ["مباشر تفاعلي (Live)", "مسجل (Recorded)"],
    isLiveOnly: false,
    image: "/images/courses/corona-renderer-landscape.webp",
    description:
      "أعلى درجات الواقعية البصرية (Photorealism) وضبط خامات الـ PBR والإضاءة وتوزيع مصفوفات النباتات بنظام Corona Scatter.",
    trainingAnchor: "/training#landscape",
    whatsappMessage:
      "مرحباً المكتب الفني لأعمال اللاندسكيب، أود الاستفسار والتسجيل في كورس كورونا رندر للاندسكيب مع م. جورج ألكسندر",
    instructorSlugs: ["george-alexander"],
  },
  {
    id: "d5-render",
    title: "D5 رندر للاندسكيب",
    titleEn: "D5 Render for Landscape",
    modes: ["مباشر تفاعلي فقط (Live Only)"],
    isLiveOnly: true,
    image: "/images/courses/d5-render-official.webp",
    description:
      "محرك الرندر الأحدث بتقنية Real-Time Ray Tracing وميزات الذكاء الاصطناعي لتسريع الإخراج وتحقيق واقعية استثنائية.",
    trainingAnchor: "/training#landscape",
    whatsappMessage:
      "مرحباً المكتب الفني لأعمال اللاندسكيب، أود الاستفسار والتسجيل في كورس D5 رندر للاندسكيب مع م. ميادة إبراهيم",
    instructorSlugs: ["miada-ibrahim"],
  },
  {
    id: "irrigation-level-1",
    title: "دبلومة تصميم شبكات الري — المستوى الأول",
    titleEn: "Irrigation Systems Design — Level 1 (Core)",
    modes: ["أونلاين مباشر تفاعلي فقط (Live Only)"],
    isLiveOnly: true,
    image: "/images/courses/irrigation-core-package.webp",
    description:
      "مستوى الأساسيات: تحليل الموقع، مكونات الري، أسس توزيع الرشاشات، حسابات الكابلات والتحكم، وحصر الكميات وجدولة الري.",
    trainingAnchor: "/training#irrigation",
    whatsappMessage:
      "مرحباً المكتب الفني لأعمال اللاندسكيب، أود الاستفسار والتسجيل في دبلومة شبكات الري (المستوى الأول - الأساسيات) مع م. خضر شعراوي",
    instructorSlugs: ["khedr-shaarawy"],
  },
  {
    id: "irrigation-level-2",
    title: "دبلومة تصميم شبكات الري — المستوى الثاني",
    titleEn: "Irrigation Systems Design — Level 2 (Master)",
    modes: ["أونلاين مباشر تفاعلي فقط (Live Only)"],
    isLiveOnly: true,
    image: "/images/courses/irrigation-master-package.webp",
    description:
      "مستوى الاحترافية والتحليل الهيدروليكي المتقدم عبر برامج RainCAD & WaterGEMS، محطات الرفع، المضخات، والمشاريع الكبرى المتشعبة.",
    trainingAnchor: "/training#irrigation",
    whatsappMessage:
      "مرحباً المكتب الفني لأعمال اللاندسكيب، أود الاستفسار والتسجيل في دبلومة شبكات الري (المستوى الثاني - الاحترافية) مع م. خضر شعراوي",
    instructorSlugs: ["khedr-shaarawy"],
  },
];

export const teamData: TeamMember[] = [
  {
    id: 1,
    slug: "eslam-elshaer",
    name: "م. إسلام الشاعر",
    englishName: "Eslam Elshaer",
    role: "المدير العام والمحاضر",
    catalogRole: "Manager & Instructor",
    specialization:
      "إدارة المكتب الفني وحصر الكميات والتسعير وإعداد المستخلصات والمناقصات والعقود الهندسية وتجهيز المخططات التنفيذية",
    image: "/images/team/eslam-elshaer.webp",
    bio:
      "مهندس متخصص والمدير العام في «المكتب الفني لأعمال اللاندسكيب»، ومحاضر دبلومة المكتب الفني الشاملة (TOD) المتخصصة في تأهيل مهندسي اللاندسكيب لسوق العمل وإعداد المستندات والمخططات التنفيذية وحصر الكميات والتسعير وفق المعايير الهندسية المعتمدة.",
    courseIds: ["tod-diploma"],
  },
  {
    id: 2,
    slug: "george-alexander",
    name: "م. جورج ألكسندر",
    englishName: "George Alexander",
    role: "محاضر تصميم اللاندسكيب",
    catalogRole: "Landscape Instructor",
    specialization:
      "أسس التصميم المعماري، الرسم والاسكتشات اليدوية، والنمذجة ثلاثية الأبعاد ومحركات الرندر والإظهار الواقعي (2D & 3D)",
    image: "/images/team/george-alexander.webp",
    bio:
      "مهندس متخصص ومحاضر برامج التصميم والإظهار المعماري في «المكتب الفني لأعمال اللاندسكيب»، يقدم تدريبات تطبيقية متخصصة في التصميم اليدوي وبرامج AutoCAD, Real-Time Landscaping, SketchUp, Lumion, 3ds Max, و Corona Renderer للمشاريع السكنية والتجارية.",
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
    englishName: "Khedr Shaarawy",
    role: "محاضر شبكات الري",
    catalogRole: "Irrigation Instructor",
    specialization:
      "تصميم وحسابات شبكات الري الأوتوماتيكية والهيدروليكية، برامج RainCAD & WaterGEMS، ومحطات الرفع والمضخات وأنظمة التحكم",
    image: "/images/team/khedr-shaarawy.webp",
    bio:
      "مهندس متخصص ومحاضر شبكات الري في «المكتب الفني لأعمال اللاندسكيب»، يقدم دبلومة تصميم شبكات الري بمستوييها الأساسي والاحترافي، متناولاً الحسابات الهيدروليكية ومحطات الرفع وبرامج RainCAD و WaterGEMS وكابلات التحكم الآلي.",
    courseIds: ["irrigation-level-1", "irrigation-level-2"],
  },
  {
    id: 4,
    slug: "miada-ibrahim",
    name: "م. ميادة إبراهيم",
    englishName: "Miada Ibrahim",
    role: "محاضرة تصميم اللاندسكيب",
    catalogRole: "Landscape Instructor",
    specialization:
      "التصميم المعماري للاندسكيب، الإظهار بالرندر الفوري وتقنيات الذكاء الاصطناعي ومحركات الرندر الحديثة",
    image: "/images/team/miada-ibrahim.webp",
    bio:
      "مهندسة متخصصة ومحاضرة تصميم اللاندسكيب في «المكتب الفني لأعمال اللاندسكيب»، تقدم مسارات تدريبية في الرسم والتصميم اليدوي، أوتوكاد ثنائي الأبعاد، وسكتش آب، بالإضافة إلى كورس الإظهار المعماري بمحرك D5 Render وتقنيات الرندر الفوري.",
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
