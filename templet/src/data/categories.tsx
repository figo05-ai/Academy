import React from "react";

export interface Category {
  id: string;
  title: string;
  titleEn: string;
  description: string;
  catalogSource: string;
  image: string;
  href: string;
  icon?: React.ReactNode;
}

export const categoriesData: Category[] = [
  {
    id: "landscape-design",
    title: "تصميم اللآندسكيب",
    titleEn: "Landscape Design",
    description: "تصميم ثنائي وثلاثي الأبعاد، السوفت سكيب والهارد سكيب باستخدام برامج التصميم المتخصصة.",
    catalogSource: "Page 8 — Landscape Design Programs",
    image: "/images/categories/landscape-design.jpg",
    icon: (
      <svg
        xmlns="http://www.w3.org/2000/svg"
        width="30"
        height="30"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M12 22v-7" />
        <path d="M9 18l3-3 3 3" />
        <path d="M12 2a7 7 0 0 0-7 7c0 2.38 1.19 4.47 3 5.74V17a2 2 0 0 0 2 2h4a2 2 0 0 0 2-2v-2.26c1.81-1.27 3-3.36 3-5.74a7 7 0 0 0-7-7z" />
        <path d="M8 9.5c1.2-1 2.8-1 4 0" />
        <path d="M12 6.5c1-0.8 2.2-0.8 3.2 0" />
      </svg>
    ),
    href: "/training/landscape",
  },
  {
    id: "irrigation-design",
    title: "تصميم شبكات الري",
    titleEn: "Irrigation Design",
    description: "الباقة الأساسية Core وباقة الاحتراف Master لتصميم وتحليل شبكات الري.",
    catalogSource: "Page 9 — Irrigation Systems Design",
    image: "/images/categories/irrigation-design.jpg",
    icon: (
      <svg
        xmlns="http://www.w3.org/2000/svg"
        width="30"
        height="30"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z" />
        <path d="M12 11a3 3 0 0 0-3 3" />
        <path d="M18 19c1.5-1.5 2-3 2-4" />
        <path d="M4 15c0 1 .5 2.5 2 4" />
      </svg>
    ),
    href: "/training/irrigation",
  },
  {
    id: "technical-office",
    title: "دبلومة المكتب الفني",
    titleEn: "Technical Office Diploma",
    description: "دبلومة شاملة ومتكاملة (كورس متكامل يضم 8 محاور رئيسية) في المهارات العملية لأعمال المكتب الفني.",
    catalogSource: "Page 7 — Technical Office Diploma (TOD)",
    image: "/images/courses/technical-office-diploma.jpg",
    icon: (
      <svg
        xmlns="http://www.w3.org/2000/svg"
        width="30"
        height="30"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <circle cx="12" cy="5" r="2" />
        <path d="M12 7v3" />
        <path d="M5 21l6.2-11" />
        <path d="M19 21l-6.2-11" />
        <path d="M7.8 16h8.4" />
        <circle cx="12" cy="16" r="0.8" fill="currentColor" />
      </svg>
    ),
    href: "/training/technical-office",
  },
  {
    id: "volunteer-programs",
    title: "البرامج التطوعية",
    titleEn: "Volunteer Programs",
    description: "دورات وورش مجانية لدعم الطلبة وحديثي التخرج وتأهيلهم لسوق العمل.",
    catalogSource: "Page 10 — Volunteer Programs",
    image: "/images/categories/volunteer-programs.jpg",
    icon: (
      <svg
        xmlns="http://www.w3.org/2000/svg"
        width="30"
        height="30"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M22 10v6M2 10l10-5 10 5-10 5z" />
        <path d="M6 12v5c0 2 2.7 3.5 6 3.5s6-1.5 6-3.5v-5" />
        <path d="M12 15v3" />
      </svg>
    ),
    href: "/volunteer",
  },
];
