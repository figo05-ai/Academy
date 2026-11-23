export interface ToolSpec {
  label: string;
  value: string;
  dir?: "ltr" | "rtl";
}

export interface ToolInstallStep {
  step: number;
  title: string;
  description: string;
}

export interface ToolItem {
  id: string;
  slug: string;
  anchorId: string;
  href: string;
  title: string;
  subtitle: string;
  badge: string;
  category: string;
  version: string;
  fileName: string;
  fileSize: string;
  fileType: string;
  compatibility: string;
  description: string;
  detailedDescription: string;
  instructions: string;
  licenseRequirement: string;
  ctaText: string;
  ctaType: "download" | "launch" | "details";
  downloadUrl: string;
  authorizeUrl?: string;
  iconBg: string;
  iconColor: string;
  features: string[];
  specs: ToolSpec[];
  installationSteps: ToolInstallStep[];
  licensingGuide: string[];
}

export const engineeringToolsData: ToolItem[] = [
  {
    id: "autocad",
    slug: "autocad",
    anchorId: "autocad",
    href: "/tools/autocad",
    title: "AutoCAD Tools",
    subtitle: "أدوات الأوتوكاد",
    badge: "Autodesk AutoCAD Plugin",
    category: "AutoCAD",
    version: "v3.2.1",
    fileName: "Maktabat_Office_Setup_3.2.1_Licensed.exe",
    fileSize: "22.8 MB",
    fileType: "Windows EXE (مثبت مستقل)",
    compatibility: "AutoCAD 2020 – 2027 (Win64)",
    description:
      "مكتبة وأدوات المكتب الفني لبرنامج Autodesk AutoCAD: حصر وتوصيف النباتات، إدراج البلوكات الهندسية، إدارة جداول الكميات، ومقاييس الهاتش الذكية ومكتبة أوامر LISP المتكاملة.",
    detailedDescription:
      "حزمة برمجية متطورة تم تطويرها خصيصاً لمهندسي المكتب الفني وتصميم اللاندسكيب العاملين على بيئة Autodesk AutoCAD الكاملة. توفر الأداة أتمتة شاملة لعمليات حصر كميات النباتات وعناصر الفرش، إدراج البلوكات الديناميكية المعتمدة، وضبط مقاييس الهاتش، إلى جانب مكتبة LISP مركزية يتم استدعاؤها بأمر واحد لتسريع الإنتاجية وتقليل الأخطاء البشرية في المخططات التنفيذية.",
    instructions:
      "أغلق برنامج AutoCAD، شغّل المثبت المعتمد، ثم افتح AutoCAD واكتب الأمر MOT أو MOTLOGIN للبدء.",
    licenseRequirement:
      "يتطلب حساباً معتمداً وترخيصاً مفعلاً لمنتج AutoCAD من إدارة الأكاديمية (مستقل عن تراخيص المنتجات الأخرى).",
    ctaText: "تحميل الأداة",
    ctaType: "download",
    downloadUrl: "/autocad/download",
    authorizeUrl: "/autocad/authorize",
    iconBg: "rgba(235, 78, 61, 0.12)",
    iconColor: "#c73024",
    features: [
      "حصر وتوصيف نباتات ومسطحات اللاندسكيب بدقة فائقة وتصدير جداول الكميات",
      "إدراج البلوكات الهندسية والرموز التنفيذية المعتمدة تلقائياً في المخطط",
      "أدوات الهاتش ومكتبة أوامر LISP المتطورة لتسريع الرسم الفني والمراجعة",
      "أمر التشغيل السريع الموحد داخل البرنامج: MOT أو MOTLOGIN",
      "حماية وترخيص مستقل يدعم ربط الجهاز والتحقق الفوري الآمن",
    ],
    specs: [
      { label: "الإصدار الحالي", value: "v3.2.1", dir: "ltr" },
      { label: "نظام التشغيل", value: "Windows 64-bit", dir: "ltr" },
      { label: "إصدارات AutoCAD", value: "AutoCAD 2020 – 2027", dir: "ltr" },
      { label: "حجم ملف التثبيت", value: "22.8 MB", dir: "ltr" },
      { label: "صيغة الحزمة", value: "Windows Executable (.exe)" },
      { label: "أمر التشغيل", value: "MOT / MOTLOGIN", dir: "ltr" },
    ],
    installationSteps: [
      {
        step: 1,
        title: "إغلاق برنامج AutoCAD",
        description:
          "تأكد من إغلاق برنامج Autodesk AutoCAD وجميع برامج التصميم التابعة له قبل بدء عملية التثبيت.",
      },
      {
        step: 2,
        title: "تشغيل ملف التثبيت",
        description:
          "قم بتحميل وتشغيل ملف Maktabat_Office_Setup_3.2.1_Licensed.exe واتبع تعليمات معالج التثبيت.",
      },
      {
        step: 3,
        title: "فتح البرنامج وكتابة أمر التشغيل",
        description:
          "افتح برنامج AutoCAD واكتب في شريط الأوامر (Command Line) الأمر MOT أو MOTLOGIN واضغط Enter.",
      },
      {
        step: 4,
        title: "تسجيل الدخول والربط",
        description:
          "ستظهر شاشة تسجيل الدخول؛ سجّل بحساب الأكاديمية المفعّل له ترخيص AutoCAD للبدء في استخدام المكتبة فوراً.",
      },
    ],
    licensingGuide: [
      "ترخيص منتج AutoCAD مستقل تماماً عن تراخيص Maxtree أو SketchUp.",
      "يتم تفعيل الصلاحية لحسابك من قبل إدارة الأكاديمية بعد الاشتراك في الخدمة.",
      "تعتمد الأداة توثيقاً مشفراً للربط مع الجهاز الحالي لضمان حماية حقوق الاستخدام.",
      "في حال انتهاء صلاحية الترخيص تتوقف أوامر التنفيذ والحصر حتى تجديد الاشتراك.",
    ],
  },
  {
    id: "sketchup",
    slug: "sketchup",
    anchorId: "sketchup",
    href: "/tools/sketchup",
    title: "SketchUp Tools",
    subtitle: "أدوات سكتش أب",
    badge: "Trimble SketchUp Plugin",
    category: "SketchUp",
    version: "v0.6.7 Beta",
    fileName: "Technical_Office_Tools_v0.6.7.rbz.zip",
    fileSize: "598 KB",
    fileType: "SketchUp Extension (RBZ)",
    compatibility: "SketchUp 2021 – 2026+ (Win / Mac)",
    description:
      "إضافة وأدوات المكتب الفني لبرنامج SketchUp: أدوات المناسيب والرسم على الأسطح، وتوليد البروفايلات والتجميعات، وتعديل المجسمات والعناصر المعمارية واللاندسكيب.",
    detailedDescription:
      "إضافة برمجية رسمية متكاملة لبرنامج Trimble SketchUp تم برمجتها بصيغة Ruby Extension القياسية (.rbz). صممت الأداة خصيصاً لمعالجة تضاريس اللاندسكيب الصعبة، ضبط المناسيب الهندسية بدقة، الرسم المباشر على الأسطح المنحدرة والمائلة، وتوليد البروفايلات والعناصر المعمارية والتجميعات المعقدة بضغطة زر واحدة.",
    instructions:
      "يتم التثبيت من مدير الإضافات (Extension Manager) داخل SketchUp، ثم تسجيل الدخول عبر زر Sign In داخل الإضافة.",
    licenseRequirement:
      "يتطلب حساباً معتمداً وترخيصاً مفعلاً لإضافة SketchUp من إدارة الأكاديمية (مستقل عن تراخيص المنتجات الأخرى).",
    ctaText: "تحميل الأداة",
    ctaType: "download",
    downloadUrl: "/sketchup/download",
    authorizeUrl: "/sketchup/authorize",
    iconBg: "rgba(0, 95, 175, 0.12)",
    iconColor: "#005faf",
    features: [
      "أدوات المناسيب والرسم الذكي المباشر على الأسطح المائلة والمعقدة",
      "توليد وتعديل البروفايلات والتجميعات والعناصر المعمارية واللاندسكيب",
      "مكتبة مخصصة لمجسمات ومكونات اللاندسكيب ثلاثية الأبعاد خفيفة الوزن",
      "تثبيت وتكامل قياسي مباشر عبر صيغة الإضافات الرسمية (RBZ)",
      "نظام تفويض الجهاز وربط الحساب عبر رمز التحقق (Device Code Pairing)",
    ],
    specs: [
      { label: "الإصدار الحالي", value: "v0.6.7 Beta", dir: "ltr" },
      { label: "نظام التشغيل", value: "Windows / macOS", dir: "ltr" },
      { label: "إصدارات SketchUp", value: "SketchUp 2021 – 2026+", dir: "ltr" },
      { label: "حجم الحزمة", value: "598 KB", dir: "ltr" },
      { label: "صيغة الحزمة", value: "SketchUp Extension (.rbz)" },
      { label: "آلية الربط", value: "Device Pairing & Sign In", dir: "ltr" },
    ],
    installationSteps: [
      {
        step: 1,
        title: "فتح برنامج SketchUp",
        description: "شغّل برنامج Trimble SketchUp وتوجه إلى القائمة العلوية Extensions ثم اضغط على Extension Manager.",
      },
      {
        step: 2,
        title: "تثبيت حزمة الإضافة",
        description:
          "اضغط على زر Install Extension بالأسفل، وحدد ملف Technical_Office_Tools_v0.6.7.rbz.zip الذي قمت بتحميله.",
      },
      {
        step: 3,
        title: "ظهور شريط الأدوات",
        description: "ستظهر أيقونات أدوات المكتب الفني في شريط أدوات جديد داخل واجهة SketchUp.",
      },
      {
        step: 4,
        title: "تسجيل الدخول والربط",
        description:
          "اضغط على زر Sign In داخل الإضافة، سيفتح المتصفح للموافقة وربط جهازك بحسابك المفعّل في الأكاديمية.",
      },
    ],
    licensingGuide: [
      "ترخيص إضافة SketchUp مستقل عن ترخيص مكتبة بلوكات الماكس أو أوتوكاد.",
      "تتطلب الإضافة اتصالاً مصرحاً لحسابك المعتمد في الأكاديمية وتجديد الجلسة تلقائياً.",
      "يتم ربط الجهاز عبر جلسة مصادقة آمنة تدوم حتى 30 يوماً مع خيار Remember Me.",
      "يتم التحقق من سلامة وصلاحية النسخة رقمياً وفق المعايير البرمجية المعتمدة.",
    ],
  },
  {
    id: "3dsmax",
    slug: "3ds-max",
    anchorId: "3ds-max",
    href: "/tools/3ds-max",
    title: "3ds Max Tools",
    subtitle: "أدوات ثري دي ماكس",
    badge: "Autodesk 3ds Max Plugin",
    category: "3ds Max",
    version: "v3.3.1",
    fileName: "Maxtree_Setup_3.3.1_x64.exe",
    fileSize: "2.5 MB",
    fileType: "Windows EXE (مثبت مستقل)",
    compatibility: "3ds Max 2020 – 2027 (Win64)",
    description:
      "إضافة Maxtree Tool الاحترافية لبرنامج Autodesk 3ds Max: إدارة واستعراض وإدراج البلوكات والمجسمات والنباتات وتوزيع خامات اللاندسكيب بسهولة واحترافية.",
    detailedDescription:
      "أداة Maxtree Tool الاحترافية المخصصة لبيئة Autodesk 3ds Max لتنظيم واستعراض وإدراج أصول ومكتبات النباتات والأشجار وعناصر اللاندسكيب ثلاثية الأبعاد بدقة واقعية مذهلة. تمكنك الأداة من معاينة البلوكات بكامل خاماتها وإدراجها الفوري داخل المشهد مع ضبط مقاييس الواقعية وتوافقية محركات الريندر (V-Ray / Corona).",
    instructions:
      "مثبت Windows مستقل لنظام 64-bit، يقوم بالتثبيت والدمج التلقائي مع شريط أدوات Autodesk 3ds Max.",
    licenseRequirement:
      "يتطلب حساباً معتمداً وترخيصاً مفعلاً لمكتبة بلوكات الماكس من إدارة الأكاديمية (مستقل عن تراخيص المنتجات الأخرى).",
    ctaText: "تحميل الأداة",
    ctaType: "download",
    downloadUrl: "/maxtree/download",
    iconBg: "rgba(35, 147, 113, 0.12)",
    iconColor: "#154a30",
    features: [
      "استعراض وإدارة مكتبة بلوكات ونباتات وأشجار Maxtree الضخمة",
      "إدراج فوري للمجسمات ثلاثية الأبعاد مع خاماتها الكاملة في المشهد",
      "توزيع ونشر نباتات اللاندسكيب تلقائياً وتجهيز المشاهد الهندسية للريندر",
      "مثبت متكامل متوافق مع كافة الإصدارات الحديثة لبرنامج 3ds Max",
      "تكامل سريع وسلس مع محركات الريندر العالمية V-Ray و Corona",
    ],
    specs: [
      { label: "الإصدار الحالي", value: "v3.3.1", dir: "ltr" },
      { label: "نظام التشغيل", value: "Windows 64-bit", dir: "ltr" },
      { label: "إصدارات 3ds Max", value: "3ds Max 2020 – 2027", dir: "ltr" },
      { label: "حجم ملف التثبيت", value: "2.5 MB", dir: "ltr" },
      { label: "صيغة الحزمة", value: "Windows Executable (.exe)" },
      { label: "محركات الريندر", value: "V-Ray / Corona Compatible" },
    ],
    installationSteps: [
      {
        step: 1,
        title: "إغلاق برنامج 3ds Max",
        description: "أغلق برنامج Autodesk 3ds Max بالكامل قبل تشغيل معالج التثبيت.",
      },
      {
        step: 2,
        title: "تشغيل المثبت",
        description:
          "قم بتحميل وتشغيل ملف Maxtree_Setup_3.3.1_x64.exe وحدد إصدار 3ds Max المثبت على جهازك.",
      },
      {
        step: 3,
        title: "فتح 3ds Max",
        description:
          "شغّل برنامج 3ds Max لتجد شريط أدوات Maxtree مدمجاً تلقائياً في الواجهة الرئيسية للبرنامج.",
      },
      {
        step: 4,
        title: "تسجيل الدخول للمكتبة",
        description:
          "اضغط على أيقونة الأداة وسجّل دخولك بحساب الأكاديمية للوصول الفوري إلى مكتبة البلوكات والنباتات.",
      },
    ],
    licensingGuide: [
      "ترخيص مكتبة Maxtree مستقل عن تراخيص الأدوات الأخرى في المنصة.",
      "يتطلب تفعيل صلاحية منتج الماكس لحسابك من قبل إدارة الأكاديمية.",
      "تسجيل الدخول يمنح وصولاً آمناً للمكتبة مع التحقق الدوري من حالة الترخيص عبر Sanctum Token.",
      "يمكن إدارة رخص الأجهزة وإلغاء الربط من لوحة تحكم حسابك عند الحاجة.",
    ],
  },
];

export const toolsPageMetadata = {
  eyebrow: "أدوات المكتب الفني",
  title: "الأدوات الهندسية",
  description:
    "استكشف برمجيات وإضافات المكتب الفني للمساعدة في أعمال التصميم — حزم ومثبتات هندسية رسمية معتمدة ومطورة لخدمة مهندسي اللاندسكيب.",
  breadcrumbActive: "الأدوات",
  brandName: "المكتب الفني لأعمال اللاندسكيب",
};

export function getAllToolSlugs(): string[] {
  return engineeringToolsData.map((tool) => tool.slug);
}

export function getToolBySlug(slug: string): ToolItem | undefined {
  const normalized = slug.toLowerCase().replace(/_/g, "-");
  if (normalized === "3dsmax") {
    return engineeringToolsData.find((tool) => tool.slug === "3ds-max");
  }
  return engineeringToolsData.find(
    (tool) => tool.slug === normalized || tool.id === normalized
  );
}
