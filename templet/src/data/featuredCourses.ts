export interface FeaturedCourse {
  id: string;
  title: string;
  titleEn: string;
  category: string;
  description: string;
  catalogSource: string;
  image: string;
  href: string;
  isAvailable?: boolean;
}

export const featuredCourses: FeaturedCourse[] = [
  {
    id: "technical-office-diploma",
    title: "دبلومة المكتب الفني الشاملة",
    titleEn: "Technical Office Diploma (TOD)",
    category: "المكتب الفني",
    description: "تأهيل متكامل لمهندسي المكتب الفني يغطي حصر الكميات، إعداد المستخلصات، دراسة الأسعار، وإدارة وتوثيق مشروعات اللاندسكيب وفق أصول التنفيذ.",
    catalogSource: "صفحة 7",
    image: "/images/courses/technical-office-diploma.jpg",
    isAvailable: true,
    href: "/single-course?id=b806ac83-fbea-4bc6-a936-4d6b1545a30f",
  },
  {
    id: "autocad-2d-landscape",
    title: "تصميم اللاندسكيب بالأوتوكاد",
    titleEn: "AutoCAD for Landscape Design (2D)",
    category: "تصميم اللاندسكيب",
    description: "إعداد المخططات التنفيذية والرسومات التفصيلية ثنائية الأبعاد، وتوزيع عناصر الهاردسكيب والسوفتسكيب وفق المعايير الفنية المعتمدة.",
    catalogSource: "صفحة 8",
    image: "/images/courses/autocad-2d-render.webp",
    isAvailable: true,
    href: "/single-course?id=ff718322-608c-435e-a050-2a49c1912712",
  },
  {
    id: "sketchup-lumion-landscape",
    title: "تصميم اللاندسكيب بـ SketchUp و Lumion",
    titleEn: "SketchUp & Lumion for Landscape Design",
    category: "تصميم اللاندسكيب",
    description: "النمذجة ثلاثية الأبعاد للمشاريع، إضافة الخامات والإضاءة الواقعية، وإنتاج لقطات وفيديوهات إظهار معماري احترافية تحاكي الواقع.",
    catalogSource: "صفحة 8",
    image: "/images/courses/sketchup-lumion-render.webp",
    isAvailable: true,
    href: "/training#landscape",
  },
  {
    id: "3dsmax-corona-landscape",
    title: "تصميم اللاندسكيب بـ 3ds Max و Corona",
    titleEn: "3ds Max & Corona Render",
    category: "تصميم اللاندسكيب",
    description: "الإخراج والنمذجة المعمارية المتقدمة، محاكاة المواد الطبيعية، وضبط الإضاءة الاحترافية لإنتاج مناظير لاندسكيب عالية الدقة والواقعية.",
    catalogSource: "صفحة 8",
    image: "/images/courses/3dsmax-corona-render.webp",
    isAvailable: true,
    href: "/training#landscape",
  },
  {
    id: "irrigation-core-package",
    title: "تصميم شبكات الري — الباقة الأساسية",
    titleEn: "Irrigation Design — Core Package",
    category: "تصميم شبكات الري",
    description: "أسس الهيدروليكا، حسابات الضغوط والأقطار، وحساب الاحتياجات المائية للنباتات، مع التصميم اليدوي والتطبيقي لشبكات الري الأوتوماتيكية.",
    catalogSource: "صفحة 9",
    image: "/images/courses/irrigation-core-package.jpg",
    isAvailable: true,
    href: "/single-course?id=dbdb3b82-596c-4873-a203-5e4afc24c964",
  },
  {
    id: "irrigation-master-package",
    title: "تصميم شبكات الري — باقة الاحتراف",
    titleEn: "Irrigation Design — Master Package",
    category: "تصميم شبكات الري",
    description: "التصميم المتقدم لشبكات الري باستخدام أحدث البرامج الهندسية (RainCAD و WaterGEMS)، مع محاكاة الضغوط ومحطات الطلمبات للمشاريع الكبرى.",
    catalogSource: "صفحة 9",
    image: "/images/courses/irrigation-master-package.jpg",
    isAvailable: true,
    href: "/single-course?id=ace32a20-3171-4629-a5a0-27b89300d5bd",
  },
];
