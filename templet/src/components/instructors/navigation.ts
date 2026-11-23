/**
 * Tracks the internal origin URL before navigating to an instructor profile,
 * enabling precise back-navigation to the exact originating page and section.
 */
export function recordInstructorReferrer() {
  if (typeof window !== "undefined") {
    try {
      sessionStorage.setItem("instructor_referrer", window.location.href);
    } catch {
      // Ignore sessionStorage exceptions in private/restricted environments
    }
  }
}
