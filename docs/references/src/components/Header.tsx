"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { navigationItems } from "@/data/navigation";

export default function Header() {
  const [isSticky, setIsSticky] = useState(false);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [activeSubmenu, setActiveSubmenu] = useState<string | null>(null);

  useEffect(() => {
    const handleScroll = () => {
      if (window.scrollY > 250) {
        setIsSticky(true);
      } else {
        setIsSticky(false);
      }
    };

    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const toggleSubmenu = (title: string) => {
    setActiveSubmenu((prev) => (prev === title ? null : title));
  };

  return (
    <>
      {/* Start Hamburger area */}
      <div className={`ab-hamburger ${isDrawerOpen ? "ab-hamburger-open" : ""}`}>
        <div className="ab-hamburger-wrapper">
          <div className="ab-hamburger-header d-flex justify-content-between align-items-center mb-50">
            <div className="ab-hamburger-logo">
              <Link href="/">
                <Image src="/img/logo.svg" alt="Educat Logo" width={140} height={40} priority />
              </Link>
            </div>
            <div className="ab-hamburger-close">
              <button
                className="ab-hamburger-close-toggle"
                onClick={() => setIsDrawerOpen(false)}
                aria-label="Close menu"
              >
                <i className="fa fa-times"></i>
              </button>
            </div>
          </div>

          <div className="ab-hamburger-menu d-block d-xl-none mb-50">
            <nav>
              <ul className="ab-nav-list">
                {navigationItems.map((item) => (
                  <li
                    key={item.title}
                    className={`menu-item-children ${activeSubmenu === item.title ? "active" : ""}`}
                  >
                    {item.children ? (
                      <>
                        <div
                          className="d-flex justify-content-between align-items-center"
                          onClick={() => toggleSubmenu(item.title)}
                          style={{ cursor: "pointer" }}
                        >
                          <a
                            href={item.href}
                            onClick={(e) => {
                              e.preventDefault();
                              toggleSubmenu(item.title);
                            }}
                          >
                            {item.title} <i className="arrow down"></i>
                          </a>
                          <button
                            type="button"
                            className="ab-menu-close"
                            style={{ background: "none", border: "none", padding: "8px 12px" }}
                          >
                            <i
                              className={`fas ${
                                activeSubmenu === item.title ? "fa-chevron-down" : "fa-chevron-right"
                              }`}
                            ></i>
                          </button>
                        </div>
                        <ul
                          className="sub-menu"
                          style={{
                            display: activeSubmenu === item.title ? "block" : "none",
                            transition: "all 0.3s ease",
                          }}
                        >
                          {item.children.map((sub) => (
                            <li key={sub.title}>
                              <Link
                                href={sub.href}
                                className="menu_item"
                                onClick={() => setIsDrawerOpen(false)}
                              >
                                {sub.title}
                              </Link>
                            </li>
                          ))}
                        </ul>
                      </>
                    ) : (
                      <Link href={item.href} onClick={() => setIsDrawerOpen(false)}>
                        {item.title}
                      </Link>
                    )}
                  </li>
                ))}
              </ul>
            </nav>
          </div>

          <div className="ab-hamburger-social mb-50">
            <h3 className="ab-hamburger-sm-title">Follow Me</h3>
            <a href="#" aria-label="Facebook">
              <i className="fab fa-facebook-f"></i>
            </a>
            <a href="#" aria-label="Twitter">
              <i className="fa-brands fa-x-twitter"></i>
            </a>
            <a href="#" aria-label="LinkedIn">
              <i className="fab fa-linkedin-in"></i>
            </a>
            <a href="#" aria-label="Instagram">
              <i className="fab fa-instagram"></i>
            </a>
          </div>
        </div>
      </div>

      <div
        className={`ab-hamburger-overlay ${isDrawerOpen ? "ab-hamburger-overlay-open" : ""}`}
        onClick={() => setIsDrawerOpen(false)}
      ></div>
      {/* End Hamburger area */}

      {/* START HEADER SECTION */}
      <header className="ab-header-area">
        <div
          className={`ab-site-header ab-style1 ab-sticky-header ${
            isSticky ? "ab-sticky-active" : ""
          }`}
        >
          <div className="container-fluid">
            <div className="row align-items-center">
              <div className="col-xl-2 col-md-2 col-6">
                <div className="ab-site-logo">
                  <Link href="/">
                    <Image src="/img/logo.svg" alt="Educat Logo" width={140} height={40} priority />
                  </Link>
                </div>
              </div>

              <div className="col-xl-7 col-md-7 d-none d-xl-block">
                <div className="ab-main-menu d-flex justify-content-center">
                  <nav className="ab-nav ab-mobile-menu-active">
                    <ul className="ab-nav-list">
                      {navigationItems.map((item) => (
                        <li key={item.title} className="menu-item-children">
                          <Link href={item.href}>
                            {item.title} {item.children && <i className="arrow down"></i>}
                          </Link>
                          {item.children && (
                            <ul className="sub-menu">
                              {item.children.map((sub) => (
                                <li key={sub.title}>
                                  <Link href={sub.href} className="menu_item">
                                    {sub.title}
                                  </Link>
                                </li>
                              ))}
                            </ul>
                          )}
                        </li>
                      ))}
                    </ul>
                  </nav>
                </div>
              </div>

              <div className="col-xl-3 col-md-3 col-6 text-end">
                <div className="buttons_area d-inline-block">
                  <Link href="/signup" className="btn_1">
                    Create Account{" "}
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      width="10"
                      height="10"
                      viewBox="0 0 12 12"
                      fill="none"
                    >
                      <path
                        d="M12 0.514515V9.43267C12 9.56914 11.9459 9.7 11.8494 9.79647C11.7528 9.89294 11.6219 9.94721 11.4856 9.94721C11.3491 9.94721 11.2183 9.89294 11.1217 9.79647C11.0252 9.7 10.971 9.56914 10.971 9.43267V1.75791L0.869497 11.8508C0.77398 11.9463 0.644425 12 0.509332 12C0.374252 12 0.244696 11.9463 0.149179 11.8508C0.0536616 11.7554 0 11.6258 0 11.4907C0 11.3556 0.0536616 11.2261 0.149179 11.1306L10.2421 1.02903H2.56737C2.43092 1.02903 2.30005 0.974819 2.20356 0.878326C2.10707 0.781834 2.05286 0.650973 2.05286 0.514515C2.05286 0.378056 2.10707 0.247196 2.20356 0.150703C2.30005 0.0542101 2.43092 1.21958e-05 2.56737 0H11.4856C11.6219 1.21958e-05 11.7528 0.0542101 11.8494 0.150703C11.9459 0.247196 12 0.378056 12 0.514515Z"
                        fill="white"
                      />
                    </svg>
                  </Link>
                </div>
                <div className="ab-main-menu-bars d-inline-block d-xl-none ms-3">
                  <button
                    className="ab-hamburger-toogle"
                    onClick={() => setIsDrawerOpen(true)}
                    aria-label="Open menu"
                  >
                    <i className="fa fa-bars"></i>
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
