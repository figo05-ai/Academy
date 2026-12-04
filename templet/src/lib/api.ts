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

export async function apiRequest<T = any>(
  endpoint: string,
  options: RequestInit = {}
): Promise<ApiResponse<T>> {
  const cleanEndpoint = endpoint.startsWith("/") ? endpoint : `/${endpoint}`;
  const url = cleanEndpoint.startsWith("/api") ? cleanEndpoint : `/api${cleanEndpoint}`;

  const headers: Record<string, string> = {
    Accept: "application/json",
    ...(options.headers as Record<string, string>),
  };

  if (options.body && !(options.body instanceof FormData) && !headers["Content-Type"]) {
    headers["Content-Type"] = "application/json";
  }

  try {
    const res = await fetch(url, {
      ...options,
      headers,
      credentials: "same-origin", // Automatically sends first-party academy_session HTTP-only cookie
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
