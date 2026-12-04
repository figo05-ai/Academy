export interface NavItem {
  id: string;
  title: string;
  href?: string;
  disabled?: boolean;
  futureHref?: string;
  badge?: string;
  dir?: "ltr" | "rtl";
  /** Shown only when the signed-in student has at least one earned certificate. */
  requiresCertificateAccess?: boolean;
  /** Hidden from guests; visible to any signed-in account. */
  requiresAuth?: boolean;
  /** Administrative entry point: only accounts with is_admin from the backend. */
  requiresAdmin?: boolean;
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
        id: "why-choose-us",
        title: "لماذا تختارنا",
        href: "/about#why-choose-us",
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
        requiresAuth: true,
      },
      {
        id: "user-certificates",
        title: "شهاداتي المعتمدة",
        href: "/user/certificates",
        requiresAdmin: true,
      },
      {
        id: "admin-academy",
        title: "مركز إدارة الأكاديمية",
        href: "/admin/academy",
        requiresAdmin: true,
      },
      {
        id: "admin-courses",
        title: "إدارة الكورسات والمحتوى",
        href: "/admin/academy/courses",
        requiresAdmin: true,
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
        id: "testimonials",
        title: "تقييمات العملاء",
        href: "/training#reviews",
      },
    ],
  },
  {
    id: "design",
    title: "سابقة أعمالنا",
    href: "/portfolio",
    children: [
      {
        id: "design-landscape",
        title: "تصميم اللاندسكيب",
        href: "/portfolio#landscape",
      },
      {
        id: "design-irrigation",
        title: "تصميم شبكات الري",
        href: "/portfolio#irrigation",
      },
      {
        id: "contact-design",
        title: "تواصل معنا",
        href: "/portfolio#contact",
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
        id: "tool-maxtree",
        title: "Maxtree Tools",
        href: "/tools/maxtree",
        dir: "ltr",
      },
    ],
  },
  {
    id: "certificates",
    title: "الشهادات",
    requiresCertificateAccess: true,
    children: [
      {
        id: "cert-claim",
        title: "استلام الشهادة",
        href: "/certificates/claim",
      },
      {
        id: "cert-verify",
        title: "الاستعلام عن الشهادة",
        href: "/certificates/verify",
      },
    ],
  },
];
