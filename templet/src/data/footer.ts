export interface FooterLink {
  title: string;
  href?: string;
  disabled?: boolean;
}

export interface FooterNavGroup {
  title: string;
  links: FooterLink[];
}

import { ACADEMY_SOCIAL_LINKS, SocialChannel, socialLinkRel } from "./social";

export type { SocialChannel };
export { ACADEMY_SOCIAL_LINKS, socialLinkRel };

export const footerCompanyInfo = {
  name: "المكتب الفني لأعمال اللآندسكيب",
  description:
    "شركة مسجلة رسمياً متخصصة في تقديم خدمات تدريبية وفنية في مجال اللآندسكيب",
  phone: "+20 108 0537 163",
  phoneRaw: "+201080537163",
  whatsappUrl: "https://wa.me/201080537163",
  whatsappCommunityUrl: "https://chat.whatsapp.com/C891jJY2quAAglD0Fk5eib",
  telegramUrl: "https://t.me/LandscapeTechOffice",
  email: "info@landscape-tech-office.com",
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
      { title: "تصميم اللآندسكيب", href: "/training/landscape" },
      { title: "دبلومة المكتب الفني", href: "/training/technical-office" },
      { title: "تصميم شبكات الري", href: "/training/irrigation" },
      { title: "أعمال المتدربين", href: "/gallery" },
      { title: "البرامج التطوعية", href: "/volunteer" },
    ],
  },
  {
    title: "التصميم والأدوات",
    links: [
      { title: "خدمات التصميم", href: "/portfolio#services" },
      { title: "تصميم اللآندسكيب", href: "/portfolio#landscape" },
      { title: "تصميم شبكات الري", href: "/portfolio#irrigation" },
      { title: "سابقة أعمالنا", href: "/portfolio" },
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
