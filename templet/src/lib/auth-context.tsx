"use client";

import React, { createContext, useContext, useEffect, useState } from "react";
import { apiRequest, authClient, UserProfile } from "./api";
import { normalizeNetworkError } from "./messages";

interface AuthContextType {
  user: UserProfile | null;
  loading: boolean;
  /** Backend-driven: the student has at least one earned/issued certificate. */
  certificateAccess: boolean;
  login: (email: string, password: string) => Promise<{ ok: boolean; message?: string; user?: UserProfile }>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
  refreshCertificateAccess: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  loading: true,
  certificateAccess: false,
  login: async () => ({ ok: false }),
  logout: async () => {},
  refreshUser: async () => {},
  refreshCertificateAccess: async () => {},
});

const SESSION_CACHE_KEY = "academy_user_cache";

function readCache(): UserProfile | null {
  try {
    const raw = sessionStorage.getItem(SESSION_CACHE_KEY);
    return raw ? (JSON.parse(raw) as UserProfile) : null;
  } catch {
    return null;
  }
}

function writeCache(user: UserProfile | null) {
  try {
    if (user) {
      sessionStorage.setItem(SESSION_CACHE_KEY, JSON.stringify(user));
    } else {
      sessionStorage.removeItem(SESSION_CACHE_KEY);
    }
  } catch {
    // sessionStorage unavailable (e.g. private mode restrictions) — ignore
  }
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  // Start from the server-safe (guest) state. sessionStorage is not available
  // during SSR, so reading the cache during the first render would make the
  // client markup differ from the server HTML and break hydration. The cache is
  // rehydrated in the mount effect below instead.
  const [user, setUser] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState<boolean>(true);

  // Certificate access is decided by the backend eligibility records only.
  // Guests and students without earned certificates keep this false, so the
  // certificates section never renders for them.
  const [certificateAccess, setCertificateAccess] = useState<boolean>(false);

  const refreshCertificateAccess = async () => {
    try {
      const res = await apiRequest<{ data: { has_certificate_access: boolean } }>(
        "/v1/student/certificates/eligibility",
        { cache: "no-store" }
      );
      setCertificateAccess(res.ok ? Boolean(res.data?.data?.has_certificate_access) : false);
    } catch {
      setCertificateAccess(false);
    }
  };

  const refreshUser = async () => {
    try {
      const res = await authClient.getMe();
      if (res.ok && res.data?.user) {
        setUser(res.data.user);
        writeCache(res.data.user);
      } else {
        setUser(null);
        writeCache(null);
      }
    } catch {
      setUser(null);
      writeCache(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    // Rehydrate cached display data only after mount, but never treat it as
    // proof of authentication/authorization. Keep loading=true until the
    // authoritative /api/auth/me response arrives so a tampered sessionStorage
    // cache cannot briefly render protected or admin UI.
    const cached = readCache();
    if (cached) {
      setUser(cached);
    }
    refreshUser();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (loading) return;
    if (!user) {
      setCertificateAccess(false);
      return;
    }
    refreshCertificateAccess();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.uuid, loading]);

  const login = async (email: string, password: string) => {
    const res = await authClient.login(email, password);
    if (res.ok && res.data?.user) {
      setUser(res.data.user);
      writeCache(res.data.user);
      return { ok: true, user: res.data.user };
    }
    return {
      ok: false,
      message: res.message || normalizeNetworkError().message,
    };
  };

  const logout = async () => {
    await authClient.logout();
    setUser(null);
    writeCache(null);
    setCertificateAccess(false);
    if (typeof window !== "undefined") {
      window.location.href = "/";
    }
  };

  return (
    <AuthContext.Provider
      value={{ user, loading, certificateAccess, login, logout, refreshUser, refreshCertificateAccess }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
