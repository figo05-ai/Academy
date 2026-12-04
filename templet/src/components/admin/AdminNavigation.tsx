"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAuth } from "@/lib/auth-context";

interface AdminNavigationProps {
  currentSection?: "overview" | "courses" | "tools" | "rounds" | "certificates" | "questionnaires" | "users" | "students" | "projects" | "audit" | "audit-logs";
  breadcrumbs?: { label: string; href?: string }[];
}

export default function AdminNavigation({
  currentSection,
  breadcrumbs = [],
}: AdminNavigationProps) {
  const pathname = usePathname();
  const { user } = useAuth();

  // Supervisor-only tools must default to hidden until the backend profile
  // confirms the role (no optimistic default).
  const isSupervisor = user?.is_supervisor === true;

  const navItems = [
    {
      id: "overview",
      label: "لوحة التحكم الرئيسية",
      icon: "fa-solid fa-chart-pie",
      href: "/admin/academy",
      isActive: currentSection === "overview" || pathname === "/admin/academy",
    },
    {
      id: "courses",
      label: "إدارة الكورسات والمحتوى",
      icon: "fa-solid fa-book-bookmark",
      href: "/admin/academy/courses",
      isActive: currentSection === "courses" || pathname.startsWith("/admin/academy/courses"),
    },
    {
      id: "tools",
      label: "إدارة الأدوات الهندسية",
      icon: "fa-solid fa-toolbox",
      href: "/admin/academy/tools",
      isActive: currentSection === "tools" || pathname.startsWith("/admin/academy/tools"),
    },
    {
      id: "certificates",
      label: "الشهادات والاعتمادات",
      icon: "fa-solid fa-award",
      href: "/admin/academy/certificates",
      isActive: currentSection === "certificates" || pathname.startsWith("/admin/academy/certificates"),
    },
    {
      id: "questionnaires",
      label: "نماذج التقييم والاستبيانات",
      icon: "fa-solid fa-clipboard-question",
      href: "/admin/academy/questionnaires",
      isActive: currentSection === "questionnaires" || pathname.startsWith("/admin/academy/questionnaires"),
    },
    ...(isSupervisor
      ? [
          {
            id: "users",
            label: "المستخدمون وتراخيص CAD",
            icon: "fa-solid fa-users-gear",
            href: "/admin/academy/users",
            isActive: currentSection === "users" || pathname.startsWith("/admin/academy/users"),
          },
          {
            id: "audit-logs",
            label: "سجل الرقابة والتدقيق",
            icon: "fa-solid fa-shield-halved",
            href: "/admin/academy/audit-logs",
            isActive: currentSection === "audit-logs" || pathname.startsWith("/admin/academy/audit-logs"),
          },
        ]
      : []),
    {
      id: "gallery",
      label: "معرض المشاريع المعتمدة",
      icon: "fa-solid fa-images",
      href: "/gallery",
      isActive: pathname === "/gallery",
    },
  ];

  return (
    <div className="admin-navigation-wrapper mb-4" dir="rtl">
      {/* Top Bar with Role & Breadcrumbs */}
      <div className="admin-breadcrumb-bar">
        <div className="d-flex flex-column flex-md-row justify-content-between align-items-md-center gap-2 w-100">
          {/* Breadcrumbs */}
          <nav aria-label="breadcrumb">
            <ol className="breadcrumb mb-0 align-items-center small" style={{ fontSize: "13px" }}>
              <li className="breadcrumb-item">
                <Link href="/" className="text-muted text-decoration-none d-flex align-items-center gap-1">
                  <i className="fa-solid fa-house-chimney text-muted" style={{ fontSize: "11px" }}></i>
                  <span>الرئيسية</span>
                </Link>
              </li>
              <li className="breadcrumb-item">
                <Link href="/admin/academy" className="text-decoration-none fw-bold" style={{ color: "var(--brand-primary)" }}>
                  إدارة الأكاديمية
                </Link>
              </li>
              {breadcrumbs.map((bc, idx) => {
                const isLast = idx === breadcrumbs.length - 1;
                return (
                  <li
                    key={idx}
                    className={`breadcrumb-item ${isLast ? "active text-dark fw-bold" : ""}`}
                    aria-current={isLast ? "page" : undefined}
                  >
                    {bc.href && !isLast ? (
                      <Link href={bc.href} className="text-muted text-decoration-none">
                        {bc.label}
                      </Link>
                    ) : (
                      <span>{bc.label}</span>
                    )}
                  </li>
                );
              })}
            </ol>
          </nav>

          {/* User & Role Badge */}
          <div className="d-flex align-items-center gap-2">
            <span
              className="badge px-3 py-1.5 rounded-pill fw-bold d-inline-flex align-items-center gap-1.5"
              style={{
                backgroundColor: isSupervisor ? "#ede9fe" : "#e0f2fe",
                color: isSupervisor ? "#6d28d9" : "#0369a1",
                fontSize: "12px",
              }}
            >
              <i className={`fa-solid ${isSupervisor ? "fa-crown" : "fa-user-gear"}`}></i>
              {isSupervisor ? "مشرف عام (Global Supervisor)" : "مدير كورس معتمد (Course Admin)"}
            </span>

            {user?.name && (
              <span className="text-muted small d-none d-sm-inline">
                | {user.name}
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Main Admin Navigation Tabs */}
      <nav className="admin-subnav-shell" aria-label="أقسام إدارة الأكاديمية">
        <div className="admin-subnav">
          {navItems.map((item) => (
            <Link
              key={item.id}
              href={item.href}
              className={`admin-subnav-link ${item.isActive ? "is-active" : ""}`}
              aria-current={item.isActive ? "page" : undefined}
            >
              <i className={item.icon} aria-hidden="true"></i>
              <span>{item.label}</span>
            </Link>
          ))}
        </div>
      </nav>
    </div>
  );
}
