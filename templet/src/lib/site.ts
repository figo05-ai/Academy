export const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL?.trim() ||
  "https://landscape-tech-office.com"
).replace(/\/+$/, "");
