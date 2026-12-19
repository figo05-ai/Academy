export const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL?.trim() ||
  "https://landscape-tech-office.com"
).replace(/\/+$/, "");

export const SITE_NAME_AR = "المكتب الفني لأعمال اللآندسكيب";
export const SITE_NAME_EN = "Landscape Technical Office";
export const SITE_TAGLINE = "المنصة التعليمية والتدريب الهندسي";
export const SITE_DEFAULT_TITLE = `${SITE_NAME_AR} — ${SITE_TAGLINE}`;
export const SITE_DEFAULT_DESCRIPTION =
  "المنصة الرسمية للمكتب الفني لأعمال اللآندسكيب (Landscape Technical Office) — دورات وبرامج هندسية احترافية في تصميم اللآندسكيب وشبكات الري والمكتب الفني.";

export const SITE_LOGO_PATH = "/images/logo.png";
export const SITE_LOGO_WIDTH = 1024;
export const SITE_LOGO_HEIGHT = 1024;
export const SITE_EMAIL = "info@landscape-tech-office.com";
export const SITE_PHONE = "+201080537163";
export const SITE_WHATSAPP_URL = "https://wa.me/201080537163";

export const FOUNDER_SLUG = "eslam-elshaer";
export const FOUNDER_NAME_AR = "م. إسلام الشاعر";
export const FOUNDER_NAME_EN = "Eng. Eslam Elshaer";

export function absoluteUrl(path: string): string {
  if (/^https?:\/\//i.test(path)) return path;
  if (!path || path === "/") return SITE_URL;
  return `${SITE_URL}${path.startsWith("/") ? path : `/${path}`}`;
}
