"use client";

import { useEffect } from "react";

export default function ToolsHashScroll() {
  useEffect(() => {
    const handleHash = () => {
      const hash = window.location.hash;
      if (hash) {
        try {
          const target = document.querySelector(hash);
          if (target) {
            const prefersReducedMotion = window.matchMedia(
              "(prefers-reduced-motion: reduce)"
            ).matches;
            setTimeout(() => {
              target.scrollIntoView({
                behavior: prefersReducedMotion ? "auto" : "smooth",
              });
            }, 120);
          }
        } catch {
          // Ignore invalid selector
        }
      }
    };

    handleHash();
    window.addEventListener("hashchange", handleHash);
    return () => window.removeEventListener("hashchange", handleHash);
  }, []);

  return null;
}
