"use client";

import { useEffect, useState, useRef } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { navigationItems, type NavItem } from "@/data/navigation";
import { ACADEMY_SOCIAL_LINKS, socialLinkRel } from "@/data/social";
import { useAuth } from "@/lib/auth-context";
import { useToolsNav } from "@/lib/tools-nav-context";
import { filterNavigationItems } from "@/lib/navigation-access";
import NotificationsBell from "@/components/NotificationsBell";

export default function Header() {
  const { user, logout, certificateAccess } = useAuth();
  const { tools: catalogueTools, loaded: toolsNavLoaded } = useToolsNav();
  const pathname = usePathname();
  const [isSticky, setIsSticky] = useState(false);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);

  // Desktop active dropdown state
  const [activeDropdown, setActiveDropdown] = useState<string | null>(null);
  const [activeNestedDropdown, setActiveNestedDropdown] = useState<string | null>(null);

  // Mobile drawer expanded accordion state (array of item IDs)
  const [expandedMobileItems, setExpandedMobileItems] = useState<string[]>([]);

  // Role-based navigation: admin links come from the backend profile, and the
  // certificates section is additionally gated by backend eligibility.
  // The tools dropdown is replaced with the published MySQL catalogue as soon
  // as it is available; until then the approved static fallback is rendered so
  // the server HTML and first client render match.
  const navigationWithTools: NavItem[] = toolsNavLoaded
    ? navigationItems.map((item) => {
        if (item.id !== "tools") return item;
        const children = catalogueTools.map((tool) => ({
          id: `tool-${tool.slug}`,
          title: tool.label,
          href: `/tools/${tool.slug}`,
          dir: "ltr" as const,
        }));
        return { ...item, children: children.length > 0 ? children : undefined };
      })
    : navigationItems;

  const visibleNavigationItems = filterNavigationItems(navigationWithTools, user)
    .filter((item) => !item.requiresCertificateAccess || certificateAccess)
    .map((item) => {
      // Keep the certificates section visible for everyone, but only show the
      // claim entry when the student actually has an earned certificate.
      if (item.id !== "certificates" || certificateAccess) return item;
      const children = item.children?.filter(
        (child) => !child.requiresCertificateAccess
      );
      return { ...item, children };
    })
    .filter((item) => !item.children || item.children.length > 0);

  const headerRef = useRef<HTMLElement>(null);
  const hoverTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  // Scroll listener for seamless morphing sticky header with hysteresis (enter > 100px, exit < 50px)
  useEffect(() => {
    let lastState = false;
    const handleScroll = () => {
      const y = window.scrollY;
      let nextState = lastState;
      if (!lastState && y > 100) {
        nextState = true;
      } else if (lastState && y < 50) {
        nextState = false;
      }
      if (nextState !== lastState) {
        lastState = nextState;
        setIsSticky(nextState);
      }
    };

    handleScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  // Keyboard (Escape) & click-outside handlers
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setActiveDropdown(null);
        setActiveNestedDropdown(null);
        setIsDrawerOpen(false);
      }
    };

    const handleClickOutside = (e: MouseEvent) => {
      if (headerRef.current && !headerRef.current.contains(e.target as Node)) {
        setActiveDropdown(null);
        setActiveNestedDropdown(null);
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    document.addEventListener("mousedown", handleClickOutside);

    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  // Desktop hover with small intent buffer
  const handleMouseEnter = (itemId: string) => {
    if (hoverTimeoutRef.current) {
      clearTimeout(hoverTimeoutRef.current);
      hoverTimeoutRef.current = null;
    }
    setActiveDropdown(itemId);
  };

  const handleMouseLeave = () => {
    hoverTimeoutRef.current = setTimeout(() => {
      setActiveDropdown(null);
      setActiveNestedDropdown(null);
    }, 150);
  };

  const toggleDesktopDropdown = (itemId: string) => {
    if (activeDropdown === itemId) {
      setActiveDropdown(null);
      setActiveNestedDropdown(null);
    } else {
      setActiveDropdown(itemId);
      setActiveNestedDropdown(null);
    }
  };

  const closeAllDropdowns = () => {
    setActiveDropdown(null);
    setActiveNestedDropdown(null);
    setIsDrawerOpen(false);
  };

  const handleNavClick = (href?: string) => {
    closeAllDropdowns();
    if (href && href.includes("#")) {
      const hash = href.substring(href.indexOf("#"));
      const route = href.split("#")[0];
      const isCurrentRoute =
        (route === "/about" && (pathname === "/about" || pathname === "/about/")) ||
        (route === "/training" && (pathname === "/training" || pathname === "/training/")) ||
        (route === "/tools" && (pathname === "/tools" || pathname === "/tools/")) ||
        pathname === route;

      if (isCurrentRoute) {
        const target = document.querySelector(hash);
        if (target) {
          target.scrollIntoView({ behavior: "smooth" });
        }
      }
    }
  };

  const handleMobileNavClick = (href?: string) => {
    setIsDrawerOpen(false);
    if (href && href.includes("#")) {
      const hash = href.substring(href.indexOf("#"));
      const route = href.split("#")[0];
      const isCurrentRoute =
        (route === "/about" && (pathname === "/about" || pathname === "/about/")) ||
        (route === "/training" && (pathname === "/training" || pathname === "/training/")) ||
        (route === "/tools" && (pathname === "/tools" || pathname === "/tools/")) ||
        pathname === route;

      if (isCurrentRoute) {
        const target = document.querySelector(hash);
        if (target) {
          target.scrollIntoView({ behavior: "smooth" });
        }
      }
    }
  };

  // Mobile drawer accordion toggle
  const toggleMobileItem = (id: string) => {
    setExpandedMobileItems((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  return (
    <>
      {/* Start Mobile Hamburger Drawer */}
      <div className={`ab-hamburger ${isDrawerOpen ? "ab-hamburger-open" : ""}`} dir="rtl">
        <div className="ab-hamburger-wrapper" dir="rtl">
          <div className="ab-hamburger-header d-flex justify-content-between align-items-center mb-40" dir="rtl">
            <div className="ab-hamburger-logo">
              <Link href="/" onClick={closeAllDropdowns}>
                <Image
                  src="/images/logo.webp"
                  alt="المكتب الفني لأعمال اللآندسكيب"
                  width={140}
                  height={46}
                  style={{ width: "auto", height: "46px", maxHeight: "46px", objectFit: "contain" }}
                  priority
                />
              </Link>
            </div>
            <div className="ab-hamburger-close">
              <button
                type="button"
                className="ab-hamburger-close-toggle"
                onClick={() => setIsDrawerOpen(false)}
                aria-label="إغلاق القائمة"
              >
                <i className="fa fa-times" aria-hidden="true"></i>
              </button>
            </div>
          </div>

          <div className="ab-hamburger-menu d-block d-lg-none mb-40">
            <nav aria-label="قائمة الموبايل">
              <ul className="ab-nav-list" dir="rtl">
                {visibleNavigationItems.map((item) => {
                  const hasChildren = Boolean(item.children && item.children.length > 0);
                  const isExpanded = expandedMobileItems.includes(item.id);

                  if (!hasChildren && item.href) {
                    return (
                      <li key={item.id} className="mobile-nav-item">
                        <Link
                          href={item.href}
                          className="mobile-nav-link"
                          onClick={() => setIsDrawerOpen(false)}
                        >
                          {item.title}
                        </Link>
                      </li>
                    );
                  }

                  return (
                    <li key={item.id} className={`mobile-nav-item ${isExpanded ? "expanded" : ""}`}>
                      <div className="d-flex justify-content-between align-items-center mobile-accordion-header">
                        {item.href ? (
                          <Link
                            href={item.href}
                            className="mobile-nav-title flex-grow-1 text-decoration-none"
                            onClick={() => handleMobileNavClick(item.href)}
                          >
                            {item.title}
                          </Link>
                        ) : (
                          <span
                            className="mobile-nav-title flex-grow-1"
                            onClick={() => toggleMobileItem(item.id)}
                            style={{ cursor: "pointer" }}
                          >
                            {item.title}
                          </span>
                        )}
                        <button
                          type="button"
                          className="mobile-accordion-btn"
                          aria-label={`تبديل قائمة ${item.title}`}
                          aria-expanded={isExpanded}
                          onClick={() => toggleMobileItem(item.id)}
                        >
                          <i
                            className={`fas ${isExpanded ? "fa-chevron-down" : "fa-chevron-left"}`}
                            aria-hidden="true"
                          ></i>
                        </button>
                      </div>

                      {isExpanded && (
                        <ul className="mobile-sub-menu">
                          {item.children?.map((subItem) => {
                            const hasNested = Boolean(subItem.children && subItem.children.length > 0);
                            const isNestedExpanded = expandedMobileItems.includes(subItem.id);

                            if (hasNested) {
                              return (
                                <li key={subItem.id} className="mobile-nested-item">
                                  <div className="d-flex justify-content-between align-items-center mobile-nested-header">
                                    {subItem.href ? (
                                      <Link
                                        href={subItem.href}
                                        className="mobile-nested-title flex-grow-1 text-decoration-none"
                                        onClick={() => handleMobileNavClick(subItem.href)}
                                      >
                                        {subItem.title}
                                      </Link>
                                    ) : (
                                      <span
                                        className="mobile-nested-title flex-grow-1"
                                        onClick={() => toggleMobileItem(subItem.id)}
                                        style={{ cursor: "pointer" }}
                                      >
                                        {subItem.title}
                                      </span>
                                    )}
                                    <button
                                      type="button"
                                      className="mobile-nested-accordion-btn"
                                      aria-label={`تبديل قائمة ${subItem.title}`}
                                      aria-expanded={isNestedExpanded}
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        toggleMobileItem(subItem.id);
                                      }}
                                    >
                                      <i
                                        className={`fas ${isNestedExpanded ? "fa-chevron-down" : "fa-chevron-left"}`}
                                        aria-hidden="true"
                                      ></i>
                                    </button>
                                  </div>

                                  {isNestedExpanded && (
                                    <ul className="mobile-nested-sub-menu">
                                      {subItem.children?.map((nested) => (
                                        <li key={nested.id} className="mobile-sub-link-item">
                                          {nested.disabled ? (
                                            <span className="mobile-disabled-link" aria-disabled="true">
                                              <span>{nested.title}</span>
                                              {nested.badge && (
                                                <span className="menu_item_badge">{nested.badge}</span>
                                              )}
                                            </span>
                                          ) : nested.href ? (
                                            <Link
                                              href={nested.href}
                                              className="mobile-sub-link"
                                              onClick={() => handleMobileNavClick(nested.href)}
                                            >
                                              <span>{nested.title}</span>
                                            </Link>
                                          ) : null}
                                        </li>
                                      ))}
                                    </ul>
                                  )}
                                </li>
                              );
                            }

                            return (
                              <li key={subItem.id} className="mobile-sub-link-item">
                                {subItem.disabled ? (
                                  <span className="mobile-disabled-link" aria-disabled="true">
                                    <span dir={subItem.dir}>{subItem.title}</span>
                                    {subItem.badge && (
                                      <span className="menu_item_badge">{subItem.badge}</span>
                                    )}
                                  </span>
                                ) : subItem.href ? (
                                  <Link
                                    href={subItem.href}
                                    className="mobile-sub-link"
                                    onClick={() => handleMobileNavClick(subItem.href)}
                                  >
                                    <span dir={subItem.dir}>{subItem.title}</span>
                                  </Link>
                                ) : null}
                              </li>
                            );
                          })}
                        </ul>
                      )}
                    </li>
                  );
                })}
              </ul>
            </nav>

            {/* Mobile Drawer Actions */}
            <div className="mobile-drawer-actions mt-4 pt-3 border-top">
              {user && (
                <div className="d-flex justify-content-between align-items-center mb-3">
                  <span className="fw-bold small" style={{ color: "var(--brand-primary)" }}>
                    الإشعارات
                  </span>
                  <NotificationsBell />
                </div>
              )}
              {user ? (
                <>
                  <div className="p-2.5 rounded-3 mb-2 text-center" style={{ backgroundColor: "var(--bg-alt)" }}>
                    <div className="fw-bold small" style={{ color: "var(--brand-primary)" }}>
                      <i className="fa-solid fa-user-circle text-success me-1"></i> {user.name}
                    </div>
                    <div className="text-muted small" style={{ fontSize: "11px" }}>{user.email}</div>
                  </div>
                  <Link
                    href={user.is_admin ? "/admin/academy" : "/user/dashboard"}
                    className="btn_1 w-100 text-center mb-2 d-inline-flex justify-content-center align-items-center"
                    onClick={() => setIsDrawerOpen(false)}
                  >
                    {user.is_admin ? "لوحة إدارة الأكاديمية" : "لوحة متابعة الطالب"}
                  </Link>
                  <button
                    onClick={() => { setIsDrawerOpen(false); logout(); }}
                    className="btn btn-outline-danger w-100 text-center py-2 rounded-pill fw-bold small mb-2"
                  >
                    تسجيل الخروج
                  </button>
                </>
              ) : (
                <Link
                  href="/signin"
                  className="btn_1 w-100 text-center mb-2 d-inline-flex justify-content-center align-items-center"
                  onClick={() => setIsDrawerOpen(false)}
                >
                  تسجيل الدخول
                  <i className="fas fa-sign-in-alt ms-2" aria-hidden="true"></i>
                </Link>
              )}
              <Link
                href="/contact"
                className="btn_secondary w-100 text-center d-inline-flex justify-content-center align-items-center"
                onClick={() => setIsDrawerOpen(false)}
              >
                تواصل معنا
                <i className="fas fa-envelope ms-2" aria-hidden="true"></i>
              </Link>
            </div>
          </div>

          <div className="ab-hamburger-social mb-50">
            <h3 className="ab-hamburger-sm-title">تابعنا وتواصل معنا</h3>
            <div className="d-flex flex-wrap gap-2">
              {ACADEMY_SOCIAL_LINKS.map((item) => (
                <a
                  key={item.id}
                  href={item.url}
                  target="_blank"
                  rel={socialLinkRel(item)}
                  aria-label={item.ariaLabel}
                  title={item.name}
                  className="d-inline-flex align-items-center justify-content-center"
                >
                  <i className={item.icon}></i>
                </a>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div
        className={`ab-hamburger-overlay ${isDrawerOpen ? "ab-hamburger-overlay-open" : ""}`}
        onClick={() => setIsDrawerOpen(false)}
        aria-hidden="true"
      ></div>
      {/* End Mobile Hamburger Drawer */}

      {/* START HEADER SECTION */}
      <header ref={headerRef} className={`ab-header-area ${isSticky ? "header-is-scrolled" : ""}`} dir="rtl">
        <div
          className={`ab-site-header ab-style1 ab-sticky-header ${
            isSticky ? "ab-sticky-active is-scrolled" : ""
          }`}
          dir="rtl"
        >
          <div className="container-fluid" dir="rtl">
            <div className="row align-items-center" dir="rtl" style={{ direction: "rtl" }}>
              {/* Right Column: Official Logo */}
              <div className="col-xl-3 col-lg-3 col-6 ab-header-logo-col" style={{ textAlign: "right" }}>
                <div className="ab-site-logo">
                  <Link href="/" className="header-logo-card d-inline-flex align-items-center" onClick={closeAllDropdowns}>
                    <Image
                      src="/images/logo.webp"
                      alt="المكتب الفني لأعمال اللآندسكيب"
                      width={160}
                      height={52}
                      className="header-logo-img"
                      priority
                    />
                  </Link>
                </div>
              </div>

              {/* Center Column: Official Arabic Navigation */}
              <div className="col-xl-6 col-lg-6 d-none d-lg-block ab-header-menu-col">
                <div className="ab-main-menu d-flex justify-content-center" dir="rtl">
                  <nav className="ab-nav ab-mobile-menu-active nav-capsule" aria-label="القائمة الرئيسية">
                    <ul className="ab-nav-list" dir="rtl" role="menubar">
                      {visibleNavigationItems.map((item) => {
                        const hasChildren = Boolean(item.children && item.children.length > 0);
                        const isCurrentActive = item.href
                          ? item.href === "/"
                            ? pathname === "/"
                            : pathname === item.href || (pathname?.startsWith(item.href + "/") ?? false)
                          : false;
                        const isDropdownOpen = activeDropdown === item.id;

                        if (!hasChildren && item.href) {
                          return (
                            <li key={item.id} className="menu-item-simple" role="none">
                              <Link
                                href={item.href}
                                className={`ab-nav-link ${isCurrentActive ? "active" : ""}`}
                                role="menuitem"
                              >
                                {item.title}
                              </Link>
                            </li>
                          );
                        }

                        if (hasChildren && item.href) {
                          return (
                            <li
                              key={item.id}
                              className={`menu-item-children menu-item-split ${isDropdownOpen ? "dropdown-open" : ""}`}
                              onMouseEnter={() => handleMouseEnter(item.id)}
                              onMouseLeave={handleMouseLeave}
                              role="none"
                            >
                              <div className="ab-nav-split-group d-inline-flex align-items-center">
                                <Link
                                  href={item.href}
                                  className={`ab-nav-link ab-nav-link-main ${isCurrentActive ? "active" : ""}`}
                                  role="menuitem"
                                  onClick={() => handleNavClick(item.href)}
                                >
                                  {item.title}
                                </Link>
                                <button
                                  type="button"
                                  className={`ab-dropdown-trigger-btn ${isDropdownOpen ? "active" : ""}`}
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    toggleDesktopDropdown(item.id);
                                  }}
                                  aria-haspopup="true"
                                  aria-expanded={isDropdownOpen}
                                  aria-controls={`dropdown-${item.id}`}
                                  id={`btn-${item.id}`}
                                  aria-label={`خيارات قائمة ${item.title}`}
                                >
                                  <i
                                    className={`fas fa-chevron-down ab-arrow-icon ${
                                      isDropdownOpen ? "arrow-rotated" : ""
                                    }`}
                                    aria-hidden="true"
                                  ></i>
                                </button>
                              </div>

                              <ul
                                id={`dropdown-${item.id}`}
                                className={`sub-menu ${isDropdownOpen ? "sub-menu-open" : ""}`}
                                role="menu"
                                aria-labelledby={`btn-${item.id}`}
                              >
                                {item.children?.map((subItem) => {
                                  const hasNested = Boolean(subItem.children && subItem.children.length > 0);
                                  const isNestedOpen = activeNestedDropdown === subItem.id;

                                  if (hasNested) {
                                    return (
                                      <li
                                        key={subItem.id}
                                        className={`has-nested-menu ${isNestedOpen ? "nested-open" : ""}`}
                                        onMouseEnter={() => setActiveNestedDropdown(subItem.id)}
                                        onMouseLeave={() => setActiveNestedDropdown(null)}
                                        role="none"
                                      >
                                        <div
                                          className="menu_item d-flex justify-content-between align-items-center"
                                          onClick={() =>
                                            setActiveNestedDropdown((prev) =>
                                              prev === subItem.id ? null : subItem.id
                                            )
                                          }
                                          style={{ cursor: "pointer" }}
                                          role="menuitem"
                                          aria-haspopup="true"
                                          aria-expanded={isNestedOpen}
                                        >
                                          <span className="nested-title-wrap">
                                            {subItem.href ? (
                                              <Link
                                                href={subItem.href}
                                                onClick={(e) => {
                                                  e.stopPropagation();
                                                  handleNavClick(subItem.href);
                                                }}
                                                className="nested-parent-link"
                                              >
                                                {subItem.title}
                                              </Link>
                                            ) : (
                                              <span>{subItem.title}</span>
                                            )}
                                          </span>
                                          <i
                                            className="fas fa-chevron-left nested-arrow-icon"
                                            aria-hidden="true"
                                          ></i>
                                        </div>

                                        <ul
                                          className={`sub-menu sub-menu-nested ${
                                            isNestedOpen ? "sub-menu-open" : ""
                                          }`}
                                          role="menu"
                                        >
                                          {subItem.children?.map((nested) => (
                                            <li key={nested.id} role="none">
                                              {nested.disabled ? (
                                                <span
                                                  className="menu_item menu_item_disabled"
                                                  aria-disabled="true"
                                                  title="الصفحة قيد التجهيز"
                                                >
                                                  <span>{nested.title}</span>
                                                  {nested.badge && (
                                                    <span className="menu_item_badge">{nested.badge}</span>
                                                  )}
                                                </span>
                                              ) : nested.href ? (
                                                <Link
                                                  href={nested.href}
                                                  className="menu_item"
                                                  onClick={() => handleNavClick(nested.href)}
                                                  role="menuitem"
                                                >
                                                  <span>{nested.title}</span>
                                                </Link>
                                              ) : null}
                                            </li>
                                          ))}
                                        </ul>
                                      </li>
                                    );
                                  }

                                  return (
                                    <li key={subItem.id} role="none">
                                      {subItem.disabled ? (
                                        <span
                                          className="menu_item menu_item_disabled"
                                          aria-disabled="true"
                                          title="الصفحة قيد التجهيز"
                                        >
                                          <span dir={subItem.dir}>{subItem.title}</span>
                                          {subItem.badge && (
                                            <span className="menu_item_badge">{subItem.badge}</span>
                                          )}
                                        </span>
                                      ) : subItem.href ? (
                                        <Link
                                          href={subItem.href}
                                          className="menu_item"
                                          onClick={() => handleNavClick(subItem.href)}
                                          role="menuitem"
                                        >
                                          <span dir={subItem.dir}>{subItem.title}</span>
                                        </Link>
                                      ) : null}
                                    </li>
                                  );
                                })}
                              </ul>
                            </li>
                          );
                        }

                        return (
                          <li
                            key={item.id}
                            className={`menu-item-children ${isDropdownOpen ? "dropdown-open" : ""}`}
                            onMouseEnter={() => handleMouseEnter(item.id)}
                            onMouseLeave={handleMouseLeave}
                            role="none"
                          >
                            <button
                              type="button"
                              className={`ab-nav-link ab-dropdown-btn ${isDropdownOpen ? "active" : ""}`}
                              onClick={() => toggleDesktopDropdown(item.id)}
                              aria-haspopup="true"
                              aria-expanded={isDropdownOpen}
                              aria-controls={`dropdown-${item.id}`}
                              id={`btn-${item.id}`}
                            >
                              <span>{item.title}</span>
                              <i
                                className={`fas fa-chevron-down ab-arrow-icon ${
                                  isDropdownOpen ? "arrow-rotated" : ""
                                }`}
                                aria-hidden="true"
                              ></i>
                            </button>

                            <ul
                              id={`dropdown-${item.id}`}
                              className={`sub-menu ${isDropdownOpen ? "sub-menu-open" : ""}`}
                              role="menu"
                              aria-labelledby={`btn-${item.id}`}
                            >
                              {item.children?.map((subItem) => {
                                const hasNested = Boolean(subItem.children && subItem.children.length > 0);
                                const isNestedOpen = activeNestedDropdown === subItem.id;

                                if (hasNested) {
                                  return (
                                    <li
                                      key={subItem.id}
                                      className={`has-nested-menu ${isNestedOpen ? "nested-open" : ""}`}
                                      onMouseEnter={() => setActiveNestedDropdown(subItem.id)}
                                      onMouseLeave={() => setActiveNestedDropdown(null)}
                                      role="none"
                                    >
                                      <div
                                        className="menu_item d-flex justify-content-between align-items-center"
                                        onClick={() =>
                                          setActiveNestedDropdown((prev) =>
                                            prev === subItem.id ? null : subItem.id
                                          )
                                        }
                                        style={{ cursor: "pointer" }}
                                        role="menuitem"
                                        aria-haspopup="true"
                                        aria-expanded={isNestedOpen}
                                      >
                                        <span className="nested-title-wrap">
                                          {subItem.href ? (
                                            <Link
                                              href={subItem.href}
                                              onClick={(e) => {
                                                e.stopPropagation();
                                                closeAllDropdowns();
                                              }}
                                              className="nested-parent-link"
                                            >
                                              {subItem.title}
                                            </Link>
                                          ) : (
                                            <span>{subItem.title}</span>
                                          )}
                                        </span>
                                        <i
                                          className="fas fa-chevron-left nested-arrow-icon"
                                          aria-hidden="true"
                                        ></i>
                                      </div>

                                      <ul
                                        className={`sub-menu sub-menu-nested ${
                                          isNestedOpen ? "sub-menu-open" : ""
                                        }`}
                                        role="menu"
                                      >
                                        {subItem.children?.map((nested) => (
                                          <li key={nested.id} role="none">
                                            {nested.disabled ? (
                                              <span
                                                className="menu_item menu_item_disabled"
                                                aria-disabled="true"
                                                title="الصفحة قيد التجهيز"
                                              >
                                                <span>{nested.title}</span>
                                                {nested.badge && (
                                                  <span className="menu_item_badge">{nested.badge}</span>
                                                )}
                                              </span>
                                            ) : nested.href ? (
                                              <Link
                                                href={nested.href}
                                                className="menu_item"
                                                onClick={closeAllDropdowns}
                                                role="menuitem"
                                              >
                                                <span>{nested.title}</span>
                                              </Link>
                                            ) : null}
                                          </li>
                                        ))}
                                      </ul>
                                    </li>
                                  );
                                }

                                return (
                                  <li key={subItem.id} role="none">
                                    {subItem.disabled ? (
                                      <span
                                        className="menu_item menu_item_disabled"
                                        aria-disabled="true"
                                        title="الصفحة قيد التجهيز"
                                      >
                                        <span dir={subItem.dir}>{subItem.title}</span>
                                        {subItem.badge && (
                                          <span className="menu_item_badge">{subItem.badge}</span>
                                        )}
                                      </span>
                                    ) : subItem.href ? (
                                      <Link
                                        href={subItem.href}
                                        className="menu_item"
                                        onClick={closeAllDropdowns}
                                        role="menuitem"
                                      >
                                        <span dir={subItem.dir}>{subItem.title}</span>
                                      </Link>
                                    ) : null}
                                  </li>
                                );
                              })}
                            </ul>
                          </li>
                        );
                      })}
                    </ul>
                  </nav>
                </div>
              </div>

              {/* Left Column: Action Buttons & Mobile Hamburger */}
              <div className="col-xl-3 col-lg-3 col-6 ab-header-btn-col" style={{ textAlign: "left", direction: "rtl" }}>
                <div className="buttons_area d-inline-flex align-items-center gap-2">
                  {user ? (
                    <div className="ab-header-user-bar">
                      <NotificationsBell />
                      <Link
                        href={user.is_admin ? "/admin/academy" : "/user/dashboard"}
                        className="ab-header-user-pill"
                        title={user.is_admin ? "لوحة إدارة الأكاديمية" : "لوحة المتابعة"}
                      >
                        <span className="ab-header-user-avatar" aria-hidden="true">
                          <i className="fa-solid fa-user"></i>
                        </span>
                        <span className="ab-header-user-name">{user.name.split(" ")[0]}</span>
                        {user.is_admin && (
                          <span className="ab-header-role-badge">
                            مشرف
                          </span>
                        )}
                      </Link>
                      <button
                        type="button"
                        onClick={() => logout()}
                        className="ab-header-logout-btn"
                        title="تسجيل الخروج"
                        aria-label="تسجيل الخروج"
                      >
                        <i className="fa-solid fa-right-from-bracket"></i>
                      </button>
                    </div>
                  ) : (
                    <Link
                      href="/signin"
                      className="btn_1 header_signin_btn"
                      title="تسجيل الدخول إلى حسابك"
                    >
                      تسجيل الدخول{" "}
                      <svg
                        xmlns="http://www.w3.org/2000/svg"
                        width="10"
                        height="10"
                        viewBox="0 0 12 12"
                        fill="none"
                        style={{ transform: "scaleX(-1)", marginRight: "6px", marginLeft: 0 }}
                        aria-hidden="true"
                      >
                        <path
                          d="M12 0.514515V9.43267C12 9.56914 11.9459 9.7 11.8494 9.79647C11.7528 9.89294 11.6219 9.94721 11.4856 9.94721C11.3491 9.94721 11.2183 9.89294 11.1217 9.79647C11.0252 9.7 10.971 9.56914 10.971 9.43267V1.75791L0.869497 11.8508C0.77398 11.9463 0.644425 12 0.509332 12C0.374252 12 0.244696 11.9463 0.149179 11.8508C0.0536616 11.7554 0 11.6258 0 11.4907C0 11.3556 0.0536616 11.2261 0.149179 11.1306L10.2421 1.02903H2.56737C2.43092 1.02903 2.30005 0.974819 2.20356 0.878326C2.10707 0.781834 2.05286 0.650973 2.05286 0.514515C2.05286 0.378056 2.10707 0.247196 2.20356 0.150703C2.30005 0.0542101 2.43092 1.21958e-05 2.56737 0H11.4856C11.6219 1.21958e-05 11.7528 0.0542101 11.8494 0.150703C11.9459 0.247196 12 0.378056 12 0.514515Z"
                          fill="white"
                        />
                      </svg>
                    </Link>
                  )}
                </div>
                <div className="ab-main-menu-bars d-inline-block d-lg-none ms-3">
                  <button
                    type="button"
                    className="ab-hamburger-toogle"
                    onClick={() => setIsDrawerOpen(true)}
                    aria-label="فتح القائمة الرئيسية"
                    aria-expanded={isDrawerOpen}
                  >
                    <i className="fa fa-bars" aria-hidden="true"></i>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </header>
      {/* END HEADER SECTION */}
    </>
  );
}
