"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import type { NoticeKind } from "@/lib/messages";

interface Notice {
  id: number;
  kind: NoticeKind;
  message: string;
}

interface ConfirmOptions {
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  destructive?: boolean;
}

interface PromptOptions extends ConfirmOptions {
  defaultValue?: string;
  inputPlaceholder?: string;
  requiredMessage?: string;
}

type NotifyInput = string | { kind?: NoticeKind; message: string; duration?: number };

interface FeedbackContextValue {
  notify: (input: NotifyInput, kind?: NoticeKind) => void;
  success: (message: string) => void;
  error: (message: string) => void;
  warning: (message: string) => void;
  info: (message: string) => void;
  confirm: (options: ConfirmOptions) => Promise<boolean>;
  prompt: (options: PromptOptions) => Promise<string | null>;
  dismiss: (id: number) => void;
}

const FeedbackContext = createContext<FeedbackContextValue | null>(null);

const KIND_STYLES: Record<NoticeKind, { border: string; icon: string; label: string }> = {
  success: { border: "var(--accent-emerald)", icon: "fa-circle-check", label: "تمت العملية" },
  error: { border: "#dc3545", icon: "fa-circle-exclamation", label: "تعذر إكمال العملية" },
  warning: { border: "#b7791f", icon: "fa-triangle-exclamation", label: "يرجى الانتباه" },
  info: { border: "var(--brand-action)", icon: "fa-circle-info", label: "معلومة" },
};

const DEFAULT_DURATION: Record<NoticeKind, number> = {
  success: 4500,
  info: 5500,
  warning: 7000,
  error: 8000,
};

export function FeedbackProvider({ children }: { children: React.ReactNode }) {
  const [notices, setNotices] = useState<Notice[]>([]);
  const [confirmation, setConfirmation] = useState<(ConfirmOptions & { resolve: (value: boolean) => void }) | null>(null);
  const [promptState, setPromptState] = useState<(PromptOptions & { resolve: (value: string | null) => void }) | null>(null);
  const [promptValue, setPromptValue] = useState("");
  const [promptError, setPromptError] = useState<string | null>(null);
  const timers = useRef<Map<number, ReturnType<typeof setTimeout>>>(new Map());
  const nextId = useRef(1);
  const confirmButtonRef = useRef<HTMLButtonElement>(null);

  const dismiss = useCallback((id: number) => {
    const timer = timers.current.get(id);
    if (timer) {
      clearTimeout(timer);
      timers.current.delete(id);
    }
    setNotices((current) => current.filter((notice) => notice.id !== id));
  }, []);

  const notify = useCallback(
    (input: NotifyInput, kind: NoticeKind = "info") => {
      const payload = typeof input === "string" ? { message: input, kind } : input;
      const noticeKind = payload.kind || kind;
      const message = String(payload.message || "").trim();
      if (!message) return;
      const id = nextId.current++;
      setNotices((current) => [...current.slice(-3), { id, kind: noticeKind, message }]);
      const duration = payload.duration ?? DEFAULT_DURATION[noticeKind];
      const timer = setTimeout(() => dismiss(id), duration);
      timers.current.set(id, timer);
    },
    [dismiss]
  );

  const success = useCallback((message: string) => notify({ kind: "success", message }), [notify]);
  const error = useCallback((message: string) => notify({ kind: "error", message }), [notify]);
  const warning = useCallback((message: string) => notify({ kind: "warning", message }), [notify]);
  const info = useCallback((message: string) => notify({ kind: "info", message }), [notify]);

  const confirm = useCallback(
    (options: ConfirmOptions) =>
      new Promise<boolean>((resolve) => {
        setConfirmation({ ...options, resolve });
      }),
    []
  );

  const closeConfirmation = useCallback(
    (result: boolean) => {
      setConfirmation((current) => {
        current?.resolve(result);
        return null;
      });
    },
    []
  );

  const prompt = useCallback(
    (options: PromptOptions) =>
      new Promise<string | null>((resolve) => {
        setPromptValue(options.defaultValue || "");
        setPromptError(null);
        setPromptState({ ...options, resolve });
      }),
    []
  );

  const closePrompt = useCallback(
    (result: string | null) => {
      setPromptState((current) => {
        current?.resolve(result);
        return null;
      });
      setPromptError(null);
    },
    []
  );

  const submitPrompt = useCallback(() => {
    if (!promptState) return;
    if (!promptValue.trim()) {
      setPromptError(promptState.requiredMessage || "يرجى إدخال القيمة المطلوبة قبل المتابعة.");
      return;
    }
    closePrompt(promptValue.trim());
  }, [promptState, promptValue, closePrompt]);

  useEffect(() => {
    if (!confirmation && !promptState) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        if (promptState) closePrompt(null);
        else closeConfirmation(false);
      }
    };
    document.addEventListener("keydown", onKey);
    const focusTimer = setTimeout(() => confirmButtonRef.current?.focus(), 40);
    return () => {
      document.removeEventListener("keydown", onKey);
      clearTimeout(focusTimer);
    };
  }, [confirmation, promptState, closeConfirmation, closePrompt]);

  useEffect(() => {
    const map = timers.current;
    return () => {
      map.forEach((timer) => clearTimeout(timer));
      map.clear();
    };
  }, []);

  const value = useMemo<FeedbackContextValue>(
    () => ({ notify, success, error, warning, info, confirm, prompt, dismiss }),
    [notify, success, error, warning, info, confirm, prompt, dismiss]
  );

  return (
    <FeedbackContext.Provider value={value}>
      {children}

      <div className="ui-toast-region" dir="rtl" aria-live="polite" aria-atomic="false">
        {notices.map((notice) => {
          const style = KIND_STYLES[notice.kind];
          return (
            <div
              key={notice.id}
              className={`ui-toast ui-toast-${notice.kind}`}
              role={notice.kind === "error" ? "alert" : "status"}
              style={{ borderInlineStartColor: style.border }}
            >
              <i className={`fa-solid ${style.icon} ui-toast-icon`} aria-hidden="true" style={{ color: style.border }} />
              <div className="ui-toast-body">
                <strong className="ui-toast-title">{style.label}</strong>
                <p className="ui-toast-message">{notice.message}</p>
              </div>
              <button
                type="button"
                className="ui-toast-close"
                onClick={() => dismiss(notice.id)}
                aria-label="إغلاق التنبيه"
              >
                <i className="fa-solid fa-xmark" aria-hidden="true" />
              </button>
            </div>
          );
        })}
      </div>

      {confirmation && (
        <div className="ui-confirm-backdrop" dir="rtl" role="presentation" onMouseDown={(event) => {
          if (event.target === event.currentTarget) closeConfirmation(false);
        }}>
          <div className="ui-confirm-dialog" role="dialog" aria-modal="true" aria-labelledby="ui-confirm-title" aria-describedby="ui-confirm-message">
            <div className="ui-confirm-icon" style={{ color: confirmation.destructive ? "#dc3545" : "var(--brand-action)" }}>
              <i className={`fa-solid ${confirmation.destructive ? "fa-triangle-exclamation" : "fa-circle-question"}`} aria-hidden="true" />
            </div>
            <h2 id="ui-confirm-title" className="ui-confirm-title">{confirmation.title}</h2>
    <p id="ui-confirm-message" className="ui-confirm-message">{confirmation.message}</p>
            <div className="ui-confirm-actions">
              <button
                type="button"
                className="ui-btn ui-btn-secondary"
                onClick={() => closeConfirmation(false)}
              >
                {confirmation.cancelLabel || "إلغاء"}
              </button>
              <button
                ref={confirmButtonRef}
                type="button"
                className={confirmation.destructive ? "ui-btn ui-btn-danger" : "ui-btn ui-btn-primary"}
                onClick={() => closeConfirmation(true)}
              >
                {confirmation.confirmLabel || "تأكيد"}
              </button>
            </div>
          </div>
        </div>
      )}

      {promptState && (
        <div className="ui-confirm-backdrop" dir="rtl" role="presentation" onMouseDown={(event) => {
          if (event.target === event.currentTarget) closePrompt(null);
        }}>
          <div className="ui-confirm-dialog" role="dialog" aria-modal="true" aria-labelledby="ui-prompt-title" aria-describedby="ui-prompt-message">
            <div className="ui-confirm-icon" style={{ color: promptState.destructive ? "#dc3545" : "var(--brand-action)" }}>
              <i className={`fa-solid ${promptState.destructive ? "fa-triangle-exclamation" : "fa-pen-to-square"}`} aria-hidden="true" />
            </div>
            <h2 id="ui-prompt-title" className="ui-confirm-title">{promptState.title}</h2>
            <p id="ui-prompt-message" className="ui-confirm-message">{promptState.message}</p>
            <input
              className="form-control mt-3"
              value={promptValue}
              onChange={(event) => { setPromptValue(event.target.value); setPromptError(null); }}
              placeholder={promptState.inputPlaceholder}
              onKeyDown={(event) => { if (event.key === "Enter") submitPrompt(); }}
              autoFocus
            />
            {promptError && <div className="auth-field-error justify-content-center">{promptError}</div>}
            <div className="ui-confirm-actions">
              <button type="button" className="ui-btn ui-btn-secondary" onClick={() => closePrompt(null)}>
                {promptState.cancelLabel || "إلغاء"}
              </button>
              <button
                type="button"
                className={promptState.destructive ? "ui-btn ui-btn-danger" : "ui-btn ui-btn-primary"}
                onClick={submitPrompt}
              >
                {promptState.confirmLabel || "تأكيد"}
              </button>
            </div>
          </div>
        </div>
      )}
    </FeedbackContext.Provider>
  );
}

export function useFeedback(): FeedbackContextValue {
  const context = useContext(FeedbackContext);
  if (!context) {
    throw new Error("useFeedback must be used within FeedbackProvider");
  }
  return context;
}

