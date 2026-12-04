"use client";

import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { apiRequest } from "./api";
import { useAuth } from "./auth-context";

export interface NotificationItem {
  id: string;
  title: string;
  message: string;
  url: string | null;
  course_title?: string | null;
  is_read: boolean;
  created_at?: string | null;
}

interface NotificationsPayload {
  data: NotificationItem[];
  meta?: { unread_count?: number };
}

interface NotificationsContextType {
  items: NotificationItem[];
  unread: number;
  loading: boolean;
  /** Re-fetch from the API (used when the bell panel is opened). */
  refresh: () => Promise<void>;
  markRead: (item: NotificationItem) => Promise<void>;
  markAllRead: () => Promise<void>;
}

const NotificationsContext = createContext<NotificationsContextType>({
  items: [],
  unread: 0,
  loading: false,
  refresh: async () => {},
  markRead: async () => {},
  markAllRead: async () => {},
});

/**
 * Single owner of the notification feed for the whole browser session.
 *
 * The header (desktop + mobile drawer) is remounted on every route change and
 * renders two NotificationBell instances. Before this provider each mount
 * triggered two identical `/v1/notifications` requests. The provider lives in
 * the root layout, so route changes reuse the same state and only one request
 * is made per signed-in user (plus an explicit refresh when the panel opens).
 */
export function NotificationsProvider({ children }: { children: React.ReactNode }) {
  const { user, loading: authLoading } = useAuth();
  const userId = user?.uuid ?? null;

  const [items, setItems] = useState<NotificationItem[]>([]);
  const [unread, setUnread] = useState(0);
  const [loading, setLoading] = useState(false);

  const loadedFor = useRef<string | null>(null);
  const inFlight = useRef(false);

  const load = useCallback(
    async (force: boolean) => {
      if (!userId) return;
      if (!force && loadedFor.current === userId) return;
      if (inFlight.current) return;

      inFlight.current = true;
      setLoading(true);
      try {
        const res = await apiRequest<NotificationsPayload>("/v1/notifications", {
          cache: "no-store",
        });
        if (res.ok && res.data) {
          setItems(Array.isArray(res.data.data) ? res.data.data : []);
          setUnread(res.data.meta?.unread_count ?? 0);
          loadedFor.current = userId;
        }
      } finally {
        inFlight.current = false;
        setLoading(false);
      }
    },
    [userId]
  );

  useEffect(() => {
    if (authLoading) return;
    if (!userId) {
      // Logged out (or session expired): clear the previous user's feed.
      loadedFor.current = null;
      setItems([]);
      setUnread(0);
      return;
    }
    load(false);
  }, [authLoading, userId, load]);

  const refresh = useCallback(() => load(true), [load]);

  const markRead = useCallback(async (item: NotificationItem) => {
    if (item.is_read) return;
    const res = await apiRequest(`/v1/notifications/${item.id}/read`, { method: "POST" });
    if (res.ok) {
      setItems((prev) => prev.map((n) => (n.id === item.id ? { ...n, is_read: true } : n)));
      setUnread((prev) => Math.max(0, prev - 1));
    }
  }, []);

  const markAllRead = useCallback(async () => {
    const res = await apiRequest("/v1/notifications/read-all", { method: "POST" });
    if (res.ok) {
      setItems((prev) => prev.map((n) => ({ ...n, is_read: true })));
      setUnread(0);
    }
  }, []);

  return (
    <NotificationsContext.Provider value={{ items, unread, loading, refresh, markRead, markAllRead }}>
      {children}
    </NotificationsContext.Provider>
  );
}

export function useNotifications() {
  return useContext(NotificationsContext);
}
