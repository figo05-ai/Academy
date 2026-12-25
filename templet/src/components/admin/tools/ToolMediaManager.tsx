"use client";

import { useRef, useState } from "react";
import { apiRequest, apiUpload } from "@/lib/api";
import { useFeedback } from "@/components/ui/FeedbackProvider";
import { EmptyState, Field, SectionCard, Toggle } from "./ToolFormPrimitives";
import styles from "./ToolEditor.module.css";

export interface ToolMediaRow {
  uuid: string;
  type: "image" | "video" | "link" | string;
  title?: string | null;
  url?: string | null;
  path?: string | null;
  mime_type?: string | null;
  size?: number | null;
  display_order?: number;
  is_visible?: boolean;
}

type MediaType = "image" | "video" | "link";

function mediaTypeLabel(type: string) {
  if (type === "image") return "صورة";
  if (type === "video") return "فيديو";
  if (type === "link") return "رابط";
  return type;
}

function mediaTypeIcon(type: string) {
  if (type === "image") return "fa-image";
  if (type === "video") return "fa-video";
  return "fa-link";
}

function formatMediaSize(bytes?: number | null) {
  if (!bytes) return null;
  if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  if (bytes >= 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${bytes} B`;
}

export default function ToolMediaManager({
  toolUuid,
  media,
  onChange,
}: {
  toolUuid: string;
  media: ToolMediaRow[];
  onChange: () => Promise<void> | void;
}) {
  const feedback = useFeedback();
  const fileRef = useRef<HTMLInputElement>(null);
  const [showForm, setShowForm] = useState(media.length === 0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [progress, setProgress] = useState<number | null>(null);
  const [form, setForm] = useState<{
    type: MediaType;
    title: string;
    url: string;
    is_visible: boolean;
  }>({ type: "image", title: "", url: "", is_visible: true });

  const resetForm = () => {
    setForm({ type: "image", title: "", url: "", is_visible: true });
    if (fileRef.current) fileRef.current.value = "";
  };

  const changeType = (type: MediaType) => {
    setError(null);
    setForm((old) => ({ ...old, type, url: "" }));
    if (fileRef.current) fileRef.current.value = "";
  };

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (busy) return;
    const file = fileRef.current?.files?.[0] ?? null;

    if (form.type === "link" && !form.url.trim()) {
      setError("أدخل رابط الوسائط أولاً.");
      return;
    }
    if (form.type === "image" && !file) {
      setError("اختر صورة للوسائط أولاً.");
      return;
    }
    if (form.type === "video" && !file) {
      setError("اختر ملف فيديو أولاً.");
      return;
    }

    setBusy(true);
    setError(null);
    setProgress(0);
    try {
      const fd = new FormData();
      fd.append("type", form.type);
      if (form.title.trim()) fd.append("title", form.title.trim());
      fd.append("is_visible", form.is_visible ? "1" : "0");
      fd.append("display_order", String(media.length));
      if (form.type === "link") {
        fd.append("url", form.url.trim());
      } else if (file) {
        fd.append("file", file);
      }

      const res = await apiUpload<{ message?: string }>(`/v1/admin/tools/${toolUuid}/media`, {
        body: fd,
        onProgress: (state) => setProgress(state.percent),
      });

      if (!res.ok) {
        setError(res.message || "تعذر إضافة الوسائط. حاول مرة أخرى.");
        return;
      }

      feedback.success(res.data?.message || "تمت إضافة الوسائط بنجاح.");
      resetForm();
      setShowForm(false);
      await onChange();
    } finally {
      setBusy(false);
      setProgress(null);
    }
  };

  const removeMedia = async (item: ToolMediaRow) => {
    const accepted = await feedback.confirm({
      title: "حذف الوسائط",
      message: `هل تريد حذف «${item.title || mediaTypeLabel(item.type)}» من وسائط الأداة؟`,
      confirmLabel: "حذف",
      destructive: true,
    });
    if (!accepted) return;

    setBusy(true);
    setError(null);
    try {
      const res = await apiRequest(`/v1/admin/tools/${toolUuid}/media/${item.uuid}`, { method: "DELETE" });
      if (!res.ok) {
        setError(res.message || "تعذر حذف الوسائط.");
        return;
      }
      feedback.success("تم حذف الوسائط.");
      await onChange();
    } finally {
      setBusy(false);
    }
  };

  return (
    <SectionCard
      title="الوسائط"
      icon="fa-solid fa-photo-film"
      actions={
        <button type="button" className="btn btn-sm btn-success" onClick={() => setShowForm((value) => !value)}>
          <i className="fas fa-plus ms-1" />
          إضافة وسائط
        </button>
      }
    >
      <p className={styles.hintText}>
        أضف صوراً أو فيديوهات أو روابط خارجية تظهر في صفحة الأداة العامة وفي المعاينة الإدارية.
      </p>

      {error && (
        <div className="alert alert-danger small" role="alert">
          {error}
        </div>
      )}

      {showForm && (
        <form onSubmit={submit} className={styles.mediaForm}>
          <div className="row g-3">
            <div className="col-md-4">
              <Field label="نوع الوسائط">
                <select
                  className="form-select form-select-sm"
                  value={form.type}
                  onChange={(event) => changeType(event.target.value as MediaType)}
                  disabled={busy}
                >
                  <option value="image">صورة</option>
                  <option value="video">فيديو</option>
                  <option value="link">رابط خارجي</option>
                </select>
              </Field>
            </div>
            <div className="col-md-8">
              <Field label="عنوان الوسائط (اختياري)">
                <input
                  className="form-control form-control-sm"
                  value={form.title}
                  onChange={(event) => setForm({ ...form, title: event.target.value })}
                  placeholder="مثال: واجهة الأداة أو شرح التشغيل"
                  disabled={busy}
                />
              </Field>
            </div>
            {form.type === "link" ? (
              <div className="col-12">
                <Field label="رابط الوسائط">
                  <input
                    className="form-control form-control-sm"
                    dir="ltr"
                    type="url"
                    required
                    value={form.url}
                    onChange={(event) => setForm({ ...form, url: event.target.value })}
                    placeholder="https://..."
                    disabled={busy}
                  />
                </Field>
              </div>
            ) : (
              <div className="col-12">
                <Field
                  label={form.type === "image" ? "ملف الصورة" : "ملف الفيديو"}
                  hint={
                    form.type === "image"
                      ? "الصيغ المدعومة: JPG وPNG وWebP."
                      : "الصيغ المدعومة: MP4 وWebM وMOV وM4V."
                  }
                >
                  <input
                    ref={fileRef}
                    className="form-control form-control-sm"
                    dir="ltr"
                    type="file"
                    required
                    accept={form.type === "image" ? "image/jpeg,image/png,image/webp" : "video/mp4,video/webm,video/quicktime,video/x-m4v"}
                    disabled={busy}
                  />
                </Field>
              </div>
            )}
            <div className="col-12">
              <Toggle
                checked={form.is_visible}
                onChange={(value) => setForm({ ...form, is_visible: value })}
                label="ظاهرة في صفحة الأداة"
              />
            </div>
          </div>

          {busy && progress !== null && progress > 0 && (
            <div className="mb-3" aria-live="polite">
              <div className="progress" style={{ height: 8 }}>
                <div className="progress-bar bg-success" style={{ width: `${progress}%` }} />
              </div>
              <small className="text-muted d-block mt-1">جارٍ رفع الوسائط… {progress}%</small>
            </div>
          )}

          <div className="d-flex gap-2">
            <button type="submit" className="btn btn-success btn-sm" disabled={busy}>
              {busy ? "جارٍ الحفظ…" : "إضافة الوسائط"}
            </button>
            <button
              type="button"
              className="btn btn-light btn-sm border"
              onClick={() => {
                setShowForm(false);
                setError(null);
              }}
              disabled={busy}
            >
              إلغاء
            </button>
          </div>
        </form>
      )}

      {media.length === 0 ? (
        <EmptyState text="لا توجد وسائط مضافة لهذه الأداة بعد." icon="fa-photo-film" />
      ) : (
        <div className={styles.mediaGrid}>
          {media.map((item) => {
            const href = item.url || null;
            return (
              <article className={styles.mediaCard} key={item.uuid}>
                <div className={styles.mediaThumb}>
                  {item.type === "image" && href ? (
                    <img src={href} alt={item.title || "صورة الأداة"} loading="lazy" />
                  ) : item.type === "video" && href ? (
                    <video src={href} controls preload="metadata" />
                  ) : (
                    <i className={`fas ${mediaTypeIcon(item.type)}`} aria-hidden="true" />
                  )}
                </div>
                <div className={styles.mediaInfo}>
                  <span className={styles.mediaType}>
                    <i className={`fas ${mediaTypeIcon(item.type)}`} aria-hidden="true" />
                    {mediaTypeLabel(item.type)}
                  </span>
                  <strong>{item.title || mediaTypeLabel(item.type)}</strong>
                  {href && item.type === "link" && (
                    <span className={styles.mediaUrl} dir="ltr">
                      {href}
                    </span>
                  )}
                  <div className={styles.mediaMeta}>
                    {item.is_visible === false ? (
                      <span className="badge bg-secondary-subtle text-secondary">مخفية</span>
                    ) : (
                      <span className="badge bg-success-subtle text-success">ظاهرة</span>
                    )}
                    {item.display_order != null && <span>الترتيب: {item.display_order}</span>}
                    {formatMediaSize(item.size) && <span dir="ltr">{formatMediaSize(item.size)}</span>}
                  </div>
                </div>
                <div className={styles.mediaActions}>
                  {href && (
                    <a href={href} target="_blank" rel="noopener noreferrer" className="btn btn-sm btn-light border">
                      <i className="fas fa-arrow-up-right-from-square" aria-hidden="true" />
                      <span>فتح</span>
                    </a>
                  )}
                  <button
                    type="button"
                    className="btn btn-sm btn-outline-danger"
                    onClick={() => void removeMedia(item)}
                    disabled={busy}
                    aria-label={`حذف ${item.title || mediaTypeLabel(item.type)}`}
                  >
                    <i className="fas fa-trash-can" aria-hidden="true" />
                    <span>حذف</span>
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </SectionCard>
  );
}
