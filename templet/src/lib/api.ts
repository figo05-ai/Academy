/**
 * Unified API Client for Academy Next.js Frontend.
 * Communicates with Next.js BFF Route Handlers which securely bridge
 * first-party HTTP-Only cookies to Laravel Sanctum Bearer tokens.
 * Long-lived authentication tokens are NEVER stored in browser localStorage.
 */

import { normalizeApiError, normalizeNetworkError } from "./messages";

export interface UserProfile {
  uuid: string;
  name: string;
  email: string;
  is_admin: boolean;
  is_supervisor?: boolean;
  can_manage_tools?: boolean;
  official_english_name?: string | null;
  is_english_name_locked?: boolean;
}

export interface ApiResponse<T = any> {
  ok: boolean;
  status: number;
  data?: T;
  message?: string;
  errors?: Record<string, string[]>;
  fieldErrors?: Record<string, string>;
  errorCode?: string;
}

export interface ApiRequestOptions extends RequestInit {
  /** Route this request through the direct-origin upload subdomain in production. */
  directUpload?: boolean;
}

const PRODUCTION_UPLOAD_ORIGIN = "https://upload.landscape-tech-office.com";

function resolveDirectUploadOrigin(): string | null {
  const configured = process.env.NEXT_PUBLIC_UPLOAD_ORIGIN?.trim().replace(/\/+$/, "");
  if (configured) return configured;

  if (typeof window !== "undefined") {
    const host = window.location.hostname.toLowerCase();
    if (host === "landscape-tech-office.com" || host === "www.landscape-tech-office.com") {
      return PRODUCTION_UPLOAD_ORIGIN;
    }
  }
  return null;
}

export async function apiRequest<T = any>(
  endpoint: string,
  options: ApiRequestOptions = {}
): Promise<ApiResponse<T>> {
  const { directUpload = false, ...requestOptions } = options;
  const cleanEndpoint = endpoint.startsWith("/") ? endpoint : `/${endpoint}`;
  const uploadOrigin = directUpload ? resolveDirectUploadOrigin() : null;
  const apiPath = cleanEndpoint.startsWith("/api") ? cleanEndpoint.slice(4) : cleanEndpoint;
  const url = uploadOrigin
    ? `${uploadOrigin}/api${apiPath}`
    : cleanEndpoint.startsWith("/api")
      ? cleanEndpoint
      : `/api${cleanEndpoint}`;

  const headers: Record<string, string> = {
    Accept: "application/json",
    ...(requestOptions.headers as Record<string, string>),
  };

  if (requestOptions.body && !(requestOptions.body instanceof FormData) && !headers["Content-Type"]) {
    headers["Content-Type"] = "application/json";
  }

  try {
    const res = await fetch(url, {
      ...requestOptions,
      headers,
      // Direct uploads are same-site cross-origin and need the shared HttpOnly cookie.
      credentials: uploadOrigin ? "include" : "same-origin",
    });

    const contentType = res.headers.get("content-type") || "";
    let json: any = null;
    if (contentType.includes("application/json")) {
      json = await res.json();
    } else {
      const text = await res.text();
      json = { message: text };
    }

    if (!res.ok) {
      const normalized = normalizeApiError(json, res.status);
      return {
        ok: false,
        status: res.status,
        message: normalized.message,
        errors: json?.errors,
        fieldErrors: normalized.fieldErrors,
        errorCode: normalized.code,
        data: json,
      };
    }

    return {
      ok: true,
      status: res.status,
      data: json,
    };
  } catch {
    const normalized = normalizeNetworkError();
    return {
      ok: false,
      status: 0,
      message: normalized.message,
      fieldErrors: normalized.fieldErrors,
    };
  }
}

/**
 * Auth Client API methods.
 */
export const authClient = {
  async login(email: string, password: string): Promise<ApiResponse<{ user: UserProfile }>> {
    return apiRequest<{ user: UserProfile }>("/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    });
  },

  async logout(): Promise<ApiResponse<void>> {
    return apiRequest<void>("/auth/logout", {
      method: "POST",
    });
  },

  async getMe(): Promise<ApiResponse<{ user: UserProfile }>> {
    return apiRequest<{ user: UserProfile }>("/auth/me", {
      method: "GET",
      cache: "no-store",
    });
  },
};
