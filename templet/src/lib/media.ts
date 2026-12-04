/**
 * Project files are returned by Laravel as absolute URLs
 * (e.g. http://127.0.0.1:8000/api/v1/projects/files/{uuid}). next/image only
 * optimises same-origin paths or explicitly configured remote hosts, so map
 * these API file URLs to the frontend origin. The BFF proxies them to Laravel.
 */
export function toSameOriginMediaUrl(url: string): string {
  if (!url) return url;
  try {
    const base =
      typeof window !== "undefined" ? window.location.origin : "http://localhost";
    const parsed = new URL(url, base);
    if (parsed.pathname.startsWith("/api/v1/projects/files/")) {
      return `${parsed.pathname}${parsed.search}`;
    }
  } catch {
    // Keep relative or unusual URLs untouched.
  }
  return url;
}
