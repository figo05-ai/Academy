/**
 * API client helper for Academy Next.js frontend communicating with Laravel backend.
 */

const API_BASE_URL = typeof window === "undefined" 
  ? (process.env.LARAVEL_API_URL || "http://127.0.0.1:8000/api")
  : "/api";

export interface ApiResponse<T = any> {
  data?: T;
  error?: string;
  errors?: Record<string, string[]>;
  status: number;
}

export function getAuthToken(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem("academy_token");
}

export function setAuthToken(token: string): void {
  if (typeof window !== "undefined") {
    localStorage.setItem("academy_token", token);
  }
}

export function clearAuthToken(): void {
  if (typeof window !== "undefined") {
    localStorage.removeItem("academy_token");
    localStorage.removeItem("academy_user");
  }
}

export async function apiRequest<T = any>(
  endpoint: string,
  options: RequestInit = {}
): Promise<{ ok: boolean; status: number; data?: T; message?: string; errors?: Record<string, string[]> }> {
  const token = getAuthToken();
  const headers: Record<string, string> = {
    Accept: "application/json",
    "Content-Type": "application/json",
    ...(options.headers as Record<string, string>),
  };

  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
  }

  const cleanEndpoint = endpoint.startsWith("/") ? endpoint : `/${endpoint}`;
  const url = `${API_BASE_URL}${cleanEndpoint}`;

  try {
    const res = await fetch(url, {
      ...options,
      headers,
    });

    const contentType = res.headers.get("content-type");
    let json: any = null;
    if (contentType && contentType.includes("application/json")) {
      json = await res.json();
    }

    if (!res.ok) {
      return {
        ok: false,
        status: res.status,
        message: json?.message || json?.error || "حدث خطأ أثناء معالجة الطلب.",
        errors: json?.errors,
        data: json,
      };
    }

    return {
      ok: true,
      status: res.status,
      data: json,
    };
  } catch (err: any) {
    return {
      ok: false,
      status: 500,
      message: err?.message || "تعذر الاتصال بالخادم. يرجى التحقق من الاتصال بالإنترنت.",
    };
  }
}
