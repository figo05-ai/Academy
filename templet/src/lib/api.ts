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

function resolveApiTarget(endpoint: string, directUpload: boolean) {
  const cleanEndpoint = endpoint.startsWith("/") ? endpoint : `/${endpoint}`;
  const uploadOrigin = directUpload ? resolveDirectUploadOrigin() : null;
  const apiPath = cleanEndpoint.startsWith("/api") ? cleanEndpoint.slice(4) : cleanEndpoint;
  const url = uploadOrigin
    ? `${uploadOrigin}/api${apiPath}`
    : cleanEndpoint.startsWith("/api")
      ? cleanEndpoint
      : `/api${cleanEndpoint}`;
  return { uploadOrigin, url };
}

export interface UploadProgress {
  loaded: number;
  total: number;
  percent: number;
}

export async function apiRequest<T = any>(
  endpoint: string,
  options: ApiRequestOptions = {}
): Promise<ApiResponse<T>> {
  const { directUpload = false, ...requestOptions } = options;
  const { uploadOrigin, url } = resolveApiTarget(endpoint, directUpload);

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
 * Multipart upload with real upload-progress callbacks (used by the admin
 * installer upload so the UI can show percentage, elapsed time, and ETA).
 */
export function apiUpload<T = unknown>(
  endpoint: string,
  options: {
    body: FormData;
    directUpload?: boolean;
    onProgress?: (progress: UploadProgress) => void;
  }
): Promise<ApiResponse<T>> {
  const { body, directUpload = false, onProgress } = options;
  const { uploadOrigin, url } = resolveApiTarget(endpoint, directUpload);

  return new Promise((resolve) => {
    const xhr = new XMLHttpRequest();
    xhr.open("POST", url, true);
    xhr.withCredentials = Boolean(uploadOrigin);
    xhr.setRequestHeader("Accept", "application/json");

    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable && event.total > 0) {
        onProgress?.({
          loaded: event.loaded,
          total: event.total,
          percent: Math.min(100, Math.round((event.loaded / event.total) * 100)),
        });
      }
    };

    const resolveNetworkError = () => {
      const normalized = normalizeNetworkError();
      resolve({
        ok: false,
        status: 0,
        message: normalized.message,
        fieldErrors: normalized.fieldErrors,
      });
    };

    xhr.onload = () => {
      const contentType = xhr.getResponseHeader("content-type") || "";
      let json: Record<string, unknown> | null = null;
      if (contentType.includes("application/json")) {
        try {
          const parsed: unknown = JSON.parse(xhr.responseText);
          json = parsed !== null && typeof parsed === "object" && !Array.isArray(parsed)
            ? (parsed as Record<string, unknown>)
            : null;
        } catch {
          json = null;
        }
      } else {
        json = { message: xhr.responseText };
      }

      if (xhr.status >= 200 && xhr.status < 300) {
        resolve({ ok: true, status: xhr.status, data: json as T });
        return;
      }

      const normalized = normalizeApiError(json, xhr.status);
      resolve({
        ok: false,
        status: xhr.status,
        message: normalized.message,
        errors: json?.errors as Record<string, string[]> | undefined,
        fieldErrors: normalized.fieldErrors,
        errorCode: normalized.code,
        data: json as T,
      });
    };

    xhr.onerror = resolveNetworkError;
    xhr.onabort = resolveNetworkError;
    xhr.ontimeout = resolveNetworkError;
    xhr.send(body);
  });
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
