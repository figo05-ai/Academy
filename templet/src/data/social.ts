export interface SocialChannel {
  id: string;
  name: string;
  url: string;
  icon: string;
  category: "page" | "group" | "chat" | "channel";
  brandColor: string;
  ariaLabel: string;
}

export function socialLinkRel(channel: SocialChannel): string {
  return channel.category === "chat"
    ? "noopener noreferrer"
    : "me noopener noreferrer";
}

export const ACADEMY_SOCIAL_LINKS: SocialChannel[] = [
  {
    id: "facebook-page",
    name: "صفحتنا على فيسبوك",
    url: "https://www.facebook.com/share/SfbS4QdjGewaYpCW/",
    icon: "fa-brands fa-facebook-f",
    category: "page",
    brandColor: "#1877F2",
    ariaLabel: "صفحة فيسبوك الرسمية",
  },
  {
    id: "facebook-group",
    name: "مجموعتنا على فيسبوك",
    url: "https://www.facebook.com/share/g/19m9m4WxWF/",
    icon: "fa-brands fa-facebook",
    category: "group",
    brandColor: "#1877F2",
    ariaLabel: "مجموعة فيسبوك",
  },
  {
    id: "whatsapp-customer-service",
    name: "واتساب خدمة العملاء — +20 108 0537 163",
    url: "https://wa.me/201080537163",
    icon: "fa-brands fa-whatsapp",
    category: "chat",
    brandColor: "#25D366",
    ariaLabel: "واتساب خدمة العملاء +20 108 0537 163",
  },
  {
    id: "whatsapp-secondary",
    name: "واتساب رقم إضافي — +20 150 101 9477",
    url: "https://wa.me/201501019477",
    icon: "fa-brands fa-whatsapp",
    category: "chat",
    brandColor: "#25D366",
    ariaLabel: "واتساب رقم إضافي +20 150 101 9477",
  },
  {
    id: "telegram-group",
    name: "مجموعتنا على تليجرام",
    url: "https://t.me/LandscapeTechOffice",
    icon: "fa-brands fa-telegram",
    category: "group",
    brandColor: "#229ED9",
    ariaLabel: "مجموعة تليجرام الرسمية",
  },
  {
    id: "linkedin",
    name: "صفحتنا على لينكد إن",
    url: "https://www.linkedin.com/company/landscape-tec-office/",
    icon: "fa-brands fa-linkedin-in",
    category: "page",
    brandColor: "#0A66C2",
    ariaLabel: "صفحة لينكد إن الرسمية",
  },
  {
    id: "youtube",
    name: "قناتنا على يوتيوب",
    url: "https://www.youtube.com/channel/UCRTan_sxlh-8aKXiQgjTKfg",
    icon: "fa-brands fa-youtube",
    category: "channel",
    brandColor: "#FF0000",
    ariaLabel: "قناة يوتيوب الرسمية",
  },
  {
    id: "instagram",
    name: "صفحتنا على إنستجرام",
    url: "https://www.instagram.com/landscape_technical_office?igsh=MTIwdHp1N28zMTBveA==",
    icon: "fa-brands fa-instagram",
    category: "page",
    brandColor: "#E4405F",
    ariaLabel: "صفحة إنستجرام الرسمية",
  },
  {
    id: "tiktok",
    name: "قناتنا على تيك توك",
    url: "https://www.tiktok.com/@eslamelshaer83?_t=ZS-8yUuNj695mR&_r=1",
    icon: "fa-brands fa-tiktok",
    category: "channel",
    brandColor: "#000000",
    ariaLabel: "قناة تيك توك الرسمية",
  },
];
