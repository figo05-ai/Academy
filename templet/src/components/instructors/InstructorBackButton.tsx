"use client";

import { useRouter } from "next/navigation";
import { useCallback } from "react";

export default function InstructorBackButton() {
  const router = useRouter();

  const handleBack = useCallback(() => {
    if (typeof window !== "undefined") {
      try {
        const storedReferrer = sessionStorage.getItem("instructor_referrer");
        if (
          typeof storedReferrer === "string" &&
          storedReferrer.length > 0 &&
          storedReferrer.startsWith(window.location.origin)
        ) {
          sessionStorage.removeItem("instructor_referrer");
          window.history.back();
          return;
        }

        const docReferrer = document.referrer;
        if (
          typeof docReferrer === "string" &&
          docReferrer.length > 0 &&
          docReferrer.startsWith(window.location.origin) &&
          window.history.length > 1
        ) {
          window.history.back();
          return;
        }
      } catch {
        // Fallback below
      }
    }

    // Deterministic fallback for direct visits, refreshes, or external referrers
    router.push("/training#team");
  }, [router]);

  return (
    <nav className="instructor-back-nav" aria-label="التنقل للخلف" dir="rtl">
      <button
        type="button"
        onClick={handleBack}
        className="instructor-back-btn"
        aria-label="العودة للخلف — العودة لقسم الفريق أو الصفحة السابقة"
      >
        <i className="fas fa-arrow-right rtl-back-arrow" aria-hidden="true"></i>
        <span>العودة للخلف</span>
      </button>
    </nav>
  );
}
