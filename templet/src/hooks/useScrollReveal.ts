"use client";

import { useEffect, useRef, useState } from "react";

export interface ScrollRevealOptions {
  threshold?: number;
  rootMargin?: string;
  sectionId?: string;
  delay?: number;
}

/**
 * useScrollReveal
 * Unified, lightweight scroll-triggered reveal hook.
 * Standardized across Homepage, About, and Training pages.
 * Handles IntersectionObserver, URL hash navigation, and prefers-reduced-motion.
 */
export function useScrollReveal<T extends HTMLElement = HTMLDivElement>(
  options?: ScrollRevealOptions
) {
  const ref = useRef<T>(null);
  const [isRevealed, setIsRevealed] = useState(false);

  useEffect(() => {
    // 1. Accessibility: Immediate reveal for reduced-motion users
    if (
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      requestAnimationFrame(() => setIsRevealed(true));
      return;
    }

    // 2. Hash Navigation: Immediate reveal if URL hash targets this section
    if (options?.sectionId && typeof window !== "undefined") {
      const currentHash = window.location.hash.replace("#", "");
      if (currentHash === options.sectionId) {
        requestAnimationFrame(() => setIsRevealed(true));
        return;
      }
    }

    const target = ref.current;
    if (!target) {
      return;
    }

    // 3. Fallback if IntersectionObserver is unavailable
    if (typeof window === "undefined" || !("IntersectionObserver" in window)) {
      requestAnimationFrame(() => setIsRevealed(true));
      return;
    }

    // Mark document as motion-ready for progressive enhancement
    document.documentElement.classList.add("motion-ready");

    // 3b. Immediate reveal if element is already in or above the viewport on mount
    const rect = target.getBoundingClientRect();
    if (rect.top < window.innerHeight) {
      requestAnimationFrame(() => setIsRevealed(true));
      return;
    }

    // 4. Scroll reveal observer with standardized tokens
    const observer = new IntersectionObserver(
      (entries) => {
        const [entry] = entries;
        if (entry.isIntersecting) {
          if (options?.delay) {
            setTimeout(() => {
              setIsRevealed(true);
            }, options.delay);
          } else {
            setIsRevealed(true);
          }
          observer.disconnect(); // Reveal only ONCE per page visit
        }
      },
      {
        threshold: options?.threshold ?? 0.01,
        rootMargin: options?.rootMargin ?? "0px",
      }
    );

    observer.observe(target);

    // 5. Hash change listener for in-page anchor clicks
    const handleHashChange = () => {
      if (options?.sectionId && typeof window !== "undefined") {
        const hash = window.location.hash.replace("#", "");
        if (hash === options.sectionId) {
          setIsRevealed(true);
          observer.disconnect();
        }
      }
    };

    window.addEventListener("hashchange", handleHashChange);

    return () => {
      observer.disconnect();
      window.removeEventListener("hashchange", handleHashChange);
    };
  }, [options?.threshold, options?.rootMargin, options?.sectionId, options?.delay]);

  return { ref, isRevealed };
}
