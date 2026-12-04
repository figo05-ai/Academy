export interface FooterLink {
  title: string;
  href?: string;
  disabled?: boolean;
}

export interface FooterNavGroup {
  title: string;
  links: FooterLink[];
}

import { ACADEMY_SOCIAL_LINKS, SocialChannel } from "./social";

export type { SocialChannel };
export { ACADEMY_SOCIAL_LINKS };

export const footerCompanyInfo = {
  name: "المكتب الفني لأعمال اللاندسكيب",
  description:
    "شركة رائدة متخصصة في أعمال اللاندسكيب، نقدم برامج تدريبية احترافية لتأهيل المهندسين، وخدمات التصميم والمكتب الفني المتكاملة بأعلى معايير الجودة والالتزام.",
  phone: "+20 108 0537 163",
  phoneRaw: "+201080537163",
  whatsappUrl: "https://wa.me/201080537163",
  whatsappCommunityUrl: "https://chat.whatsapp.com/C891jJY2quAAglD0Fk5eib",
  telegramUrl: "https://t.me/LandscapeTechOffice",
  email: "info@landscape-technical-office.com",
  facebookUrl: "https://www.facebook.com/share/SfbS4QdjGewaYpCW/",
};

export const footerNavGroups: FooterNavGroup[] = [
  {
    title: "عن المؤسسة",
    links: [
      { title: "من نحن", href: "/about#who-we-are" },
      { title: "رؤيتنا ورسالتنا", href: "/about#vision" },
      { title: "فريقنا", href: "/#top_rating_instructor" },
      { title: "لماذا تختارنا", href: "/about#why-choose-us" },
      { title: "الأوراق القانونية", href: "/about#legal" },
    ],
  },
  {
    title: "التدريب",
    links: [
      { title: "تصميم اللاندسكيب", href: "/course-list" },
      { title: "دبلومة المكتب الفني", href: "/course-list" },
      { title: "تصميم شبكات الري", href: "/course-list" },
      { title: "أعمال المتدربين", href: "/gallery" },
    ],
  },
  {
    title: "التصميم والأدوات",
    links: [
      { title: "تصميم اللاندسكيب", href: "/category" },
      { title: "تصميم شبكات الري", href: "/category" },
      { title: "سابقة أعمالنا", href: "/gallery" },
      { title: "الأدوات الهندسية", href: "/tools" },
    ],
  },
  {
    title: "روابط مهمة",
    links: [
      { title: "الشهادات", href: "/certificates/claim" },
      { title: "الاستعلام عن شهادة", href: "/certificates/verify" },
      { title: "تسجيل الدخول", href: "/signin" },
      { title: "تواصل معنا", href: "/contact" },
    ],
  },
];
