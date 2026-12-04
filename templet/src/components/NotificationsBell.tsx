"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useRouter } from "next/navigation";
import { useNotifications, type NotificationItem } from "@/lib/notifications-context";
import styles from "./NotificationsBell.module.css";

interface PanelPosition {
  top: number;
  left: number;
  width: number;
}

const PANEL_GUTTER = 12;

export default function NotificationsBell() {
  const router = useRouter();
  const { items, unread, loading, refresh, markRead, markAllRead } = useNotifications();
  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [position, setPosition] = useState<PanelPosition | null>(null);

  const containerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => setMounted(true), []);

  // Position the panel next to the trigger and keep it fully inside the
  // viewport. The mobile drawer is transform-animated, so `position: fixed`
  // inside it would be offset — the panel is portalled to <body> instead.
  const updatePosition = useCallback(() => {
    const trigger = triggerRef.current;
    if (!trigger) return;

    const rect = trigger.getBoundingClientRect();
    const width = Math.min(360, window.innerWidth - PANEL_GUTTER * 2);

    let left = rect.left;
    if (left + width > window.innerWidth - PANEL_GUTTER) {
      left = window.innerWidth - PANEL_GUTTER - width;
    }
    if (left < PANEL_GUTTER) {
      left = PANEL_GUTTER;
    }

    setPosition({ top: rect.bottom + 8, left, width });
  }, []);

  useEffect(() => {
    if (!open) return;
    updatePosition();

    window.addEventListener("resize", updatePosition);
    window.addEventListener("scroll", updatePosition, true);
    return () => {
      window.removeEventListener("resize", updatePosition);
      window.removeEventListener("scroll", updatePosition, true);
    };
  }, [open, updatePosition]);

  useEffect(() => {
    if (!open) return;

    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as Node;
      if (containerRef.current?.contains(target) || panelRef.current?.contains(target)) {
        return;
      }
      setOpen(false);
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  const toggle = async () => {
    const next = !open;
    if (next) updatePosition();
    setOpen(next);
    // Opening the panel is an explicit request for the latest feed; the
    // shared provider keeps route changes from triggering this request.
    if (next) await refresh();
  };

  const handleOpenNotification = async (item: NotificationItem) => {
    await markRead(item);
    setOpen(false);
    if (item.url) router.push(item.url);
  };

  const handleMarkAllRead = async () => {
    await markAllRead();
  };

  const panel = open && position && (
    <div
      ref={panelRef}
      className={styles.panel}
      role="menu"
      dir="rtl"
      data-testid="notifications-panel"
      style={{ top: position.top, left: position.left, width: position.width }}
    >
      <div className={styles.panelHeader}>
        <span>الإشعارات</span>
        {unread > 0 && (
          <button type="button" className={styles.markAll} onClick={handleMarkAllRead}>
            تعليم الكل كمقروء
          </button>
        )}
      </div>

      {loading ? (
        <div className={styles.state}>جارٍ تحميل الإشعارات...</div>
      ) : items.length === 0 ? (
        <div className={styles.state}>لا توجد إشعارات حالياً.</div>
      ) : (
        <ul className={styles.list}>
          {items.map((item) => (
            <li key={item.id}>
              <button
                type="button"
                className={`${styles.item} ${item.is_read ? "" : styles.itemUnread}`.trim()}
                onClick={() => handleOpenNotification(item)}
              >
                <span className={styles.itemTitle} dir="auto">
                  {!item.is_read && <span className={styles.dot} aria-hidden="true" />}
                  {item.title}
                </span>
                <span className={styles.itemMessage} dir="auto">
                  {item.message}
                </span>
                {item.created_at && (
                  <span className={styles.itemDate}>
                    {new Date(item.created_at).toLocaleDateString("ar-EG", {
                      day: "numeric",
                      month: "long",
                      year: "numeric",
                    })}
                  </span>
                )}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );

  return (
    <div className={styles.wrapper} ref={containerRef}>
      <button
        ref={triggerRef}
        type="button"
        className={styles.trigger}
        onClick={toggle}
        aria-label={unread > 0 ? `الإشعارات، ${unread} غير مقروء` : "الإشعارات"}
        aria-haspopup="true"
        aria-expanded={open}
      >
        <i className="fa-regular fa-bell" aria-hidden="true" />
        {unread > 0 && <span className={styles.badge}>{unread > 9 ? "9+" : unread}</span>}
      </button>

      {mounted && panel ? createPortal(panel, document.body) : null}
    </div>
  );
}
