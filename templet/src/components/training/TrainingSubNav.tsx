"use client";

import { useEffect, useState } from "react";
import { trainingNavAnchors } from "@/data/training";

export default function TrainingSubNav() {
  const [activeSection, setActiveSection] = useState<string>("programs");

  useEffect(() => {
    const sectionIds = trainingNavAnchors.map((item) => item.id);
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
      className="training-local-subnav"
      aria-label="أقسام صفحة التدريب"
      dir="rtl"
    >
      <div className="container">
        <div className="training-local-subnav-inner">
          <ul className="training-subnav-pills-list" role="tablist">
            {trainingNavAnchors.map((item) => {
              const isActive = activeSection === item.id;
              return (
                <li key={item.id} className="training-subnav-item" role="presentation">
                  <a
                    href={item.href}
                    className={`training-subnav-pill ${isActive ? "active" : ""}`}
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
