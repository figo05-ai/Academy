"use client";

import { useEffect, useState } from "react";
import { aboutNavAnchors } from "@/data/about";

export default function AboutSubNav() {
  const [activeSection, setActiveSection] = useState<string>("who-we-are");

  useEffect(() => {
    const sectionIds = aboutNavAnchors.map((item) => item.id);
    const observerCallback: IntersectionObserverCallback = (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          setActiveSection(entry.target.id);
        }
      });
    };

    const observerOptions: IntersectionObserverInit = {
      root: null,
      rootMargin: "-20% 0px -60% 0px",
      threshold: 0,
    };

    const observer = new IntersectionObserver(observerCallback, observerOptions);

    sectionIds.forEach((id) => {
      const el = document.getElementById(id);
      if (el) observer.observe(el);
    });

    return () => observer.disconnect();
  }, []);

  const handleAnchorClick = (e: React.MouseEvent<HTMLAnchorElement>, id: string) => {
    e.preventDefault();
    setActiveSection(id);
    const target = document.getElementById(id);
    if (target) {
      target.scrollIntoView({ behavior: "smooth" });
      if (window.history.pushState) {
        window.history.pushState(null, "", `#${id}`);
      }
    }
  };

  return (
    <nav
      className="about-local-subnav"
      aria-label="أقسام صفحة عن الشركة"
      dir="rtl"
    >
      <div className="container">
        <div className="about-local-subnav-inner">
          <ul className="about-subnav-pills-list" role="tablist">
            {aboutNavAnchors.map((item) => {
              const isActive = activeSection === item.id;
              return (
                <li key={item.id} className="about-subnav-item" role="presentation">
                  <a
                    href={item.href}
                    className={`about-subnav-pill ${isActive ? "active" : ""}`}
                    onClick={(e) => handleAnchorClick(e, item.id)}
                    role="tab"
                    aria-selected={isActive}
                  >
                    <span>{item.title}</span>
                  </a>
                </li>
              );
            })}
          </ul>
        </div>
      </div>
    </nav>
  );
}
