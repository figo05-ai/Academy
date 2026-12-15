"use client";

import { usePathname } from "next/navigation";
import { footerCompanyInfo } from "@/data/footer";
import s from "./WhatsAppFloat.module.css";

const HIDDEN_PREFIXES = [
  "/admin",
  "/user",
  "/signin",
  "/signup",
  "/forgot-password",
  "/reset-password",
  "/sketchup",
  "/autocad",
];

const WHATSAPP_MESSAGE =
  "مرحباً المكتب الفني لأعمال اللآندسكيب، أود الاستفسار عن خدمات الأكاديمية.";

export default function WhatsAppFloat() {
  const pathname = usePathname();

  const isHidden = HIDDEN_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
  );

  if (!pathname || isHidden) return null;

  const href = `${footerCompanyInfo.whatsappUrl}?text=${encodeURIComponent(
    WHATSAPP_MESSAGE
  )}`;

  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className={s.float}
      aria-label="تواصل مع خدمة العملاء عبر واتساب"
      title="تواصل عبر واتساب"
    >
      <span className={s.pulse} aria-hidden="true"></span>
      <i className="fab fa-whatsapp" aria-hidden="true"></i>
    </a>
  );
}
