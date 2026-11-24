export interface NavItem {
  id: string;
  title: string;
  href?: string;
  disabled?: boolean;
  futureHref?: string;
  badge?: string;
  dir?: "ltr" | "rtl";
  children?: NavItem[];
}

export const navigationItems: NavItem[] = [
  {
    id: "home",
    title: "الرئيسية",
    href: "/",
  },
  {
    id: "about",
    title: "عن الشركة",
    href: "/about",
    children: [
      {
        id: "who-we-are",
        title: "من نحن",
        href: "/about#who-we-are",
      },
      {
        id: "vision",
        title: "رؤيتنا",
        href: "/about#vision",
      },
      {
        id: "mission",
        title: "رسالتنا",
        href: "/about#mission",
      },
      {
        id: "services",
        title: "خدماتنا",
        href: "/about#services",
      },
      {
        id: "legal",
        title: "أوراقنا القانونية",
        href: "/about#legal",
      },
      {
        id: "contact-about",
        title: "تواصل معنا",
        href: "/about#contact",
      },
    ],
  },
  {
    id: "training",
    title: "التدريب",
    href: "/training",
    children: [
      {
        id: "courses",
        title: "كورساتنا",
        href: "/training#programs",
        children: [
          {
            id: "course-landscape",
            title: "تصميم اللاندسكيب",
            href: "/training#landscape",
          },
          {
            id: "course-irrigation",
            title: "تصميم شبكات الري",
            href: "/training#irrigation",
          },
          {
            id: "course-diploma",
            title: "دبلومة المكتب الفني",
            href: "/training#technical-office",
          },
          // Note: Volunteer programs deferred from primary display; source data preserved below
          /*
          {
            id: "course-volunteer",
            title: "البرامج والمبادرات التطوعية",
            disabled: true,
            futureHref: "/courses/volunteer-programs",
            badge: "قريباً",
          },
          */
        ],
      },
      {
        id: "student-dashboard",
        title: "لوحة متابعة المتدرب",
        href: "/user/dashboard",
      },
      {
        id: "user-certificates",
        title: "شهاداتي المعتمدة",
        href: "/user/certificates",
      },
      {
        id: "admin-academy",
        title: "مركز إدارة الأكاديمية",
        href: "/admin/academy",
      },
      {
        id: "admin-courses",
        title: "إدارة الكورسات والمحتوى",
        href: "/admin/academy/courses",
      },
      {
        id: "student-works",
        title: "من أعمال متدربينا",
        href: "/training#trainee-work",
      },
      {
        id: "gallery-projects",
        title: "معرض مشاريع التخرج",
        href: "/gallery",
      },
      {
        id: "team",
        title: "فريقنا",
        href: "/training#team",
      },
      {
        id: "why-us-training",
        title: "لماذا تختارنا؟",
        href: "/training#why-us",
      },
      {
        id: "testimonials",
        title: "تقييمات العملاء",
        href: "/training#reviews",
      },
    ],
  },
  {
    id: "design",
    title: "التصميم",
    children: [
      {
        id: "portfolio",
        title: "سابقة أعمالنا",
        disabled: true,
        futureHref: "/portfolio",
        badge: "قريباً",
      },
      {
        id: "design-landscape",
        title: "تصميم اللاندسكيب",
        disabled: true,
        futureHref: "/services/landscape",
        badge: "قريباً",
      },
      {
        id: "design-irrigation",
        title: "تصميم شبكات الري",
        disabled: true,
        futureHref: "/services/irrigation",
        badge: "قريباً",
      },
      {
        id: "why-us-design",
        title: "لماذا تختارنا؟",
        disabled: true,
        futureHref: "/design/why-us",
        badge: "قريباً",
      },
      {
        id: "contact-design",
        title: "تواصل معنا",
        href: "/contact",
      },
    ],
  },
  {
    id: "tools",
    title: "الأدوات",
    href: "/tools",
    children: [
      {
        id: "tool-autocad",
        title: "AutoCAD Tools",
        href: "/tools/autocad",
        dir: "ltr",
      },
      {
        id: "tool-sketchup",
        title: "SketchUp Tools",
        href: "/tools/sketchup",
        dir: "ltr",
      },
      {
        id: "tool-3dsmax",
        title: "3ds Max Tools",
        href: "/tools/3ds-max",
        dir: "ltr",
      },
    ],
  },
  {
    id: "certificates",
    title: "الشهادات",
    children: [
      {
        id: "cert-claim",
        title: "استلم شهادتك",
        disabled: true,
        futureHref: "/certificates/claim",
        badge: "قريباً",
      },
      {
        id: "cert-verify",
        title: "الاستعلام عن شهادة",
        disabled: true,
        futureHref: "/certificates/verify",
        badge: "قريباً",
      },
    ],
  },
];
