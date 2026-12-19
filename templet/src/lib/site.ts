export const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL?.trim() ||
  "https://the-technical-office-for-landscaping-works.com"
).replace(/\/+$/, "");
