"use client";

import { useRef, useState } from "react";
import { apiRequest, apiUpload } from "@/lib/api";
import { useFeedback } from "@/components/ui/FeedbackProvider";
import { EmptyState, Field, SectionCard, Toggle } from "./ToolFormPrimitives";

interface VersionRow {
  uuid: string;
  version_number: string;
  release_date?: string | null;
  release_notes?: string | null;
  supported_os?: string | null;
  compatible_versions?: string | null;
  architecture?: string | null;
  installer_filename: string;
  file_size: number;
  checksum_sha256?: string | null;
  is_download_available: boolean;
  status: string;
  is_current: boolean;
}

function versionStatusLabel(status: string) {
  switch (status) {
    case "published":
      return "منشور";
    case "draft":
      return "مسودة";
    case "archived":
      return "مؤرشف";
    default:
      return status;
  }
}

function versionStatusClass(status: string) {
  if (status === "published") return "bg-success-subtle text-success";
  if (status === "draft") return "bg-warning-subtle text-warning";
  return "bg-secondary-subtle text-secondary";
}

function formatFileSize(bytes: number) {
  if (!bytes) return "0 MB";
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

function formatDuration(totalSeconds: number) {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const minutes = Math.floor(safe / 60);
  const seconds = safe % 60;
  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

export default function ToolVersionManager({ toolUuid, versions, onChange }: { toolUuid: string; versions: VersionRow[]; onChange: () => Promise<void> | void }) {
  const feedback = useFeedback();
  const activeVersions = versions.filter((version) => version.status !== "archived");
  const [showForm, setShowForm] = useState(activeVersions.length === 0);
  const [busy, setBusy] = useState(false);
  const [uploadPhase, setUploadPhase] = useState<"idle" | "uploading" | "processing">("idle");
  const [uploadProgress, setUploadProgress] = useState({ loaded: 0, total: 0, percent: 0 });
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const [form, setForm] = useState({ version_number: "", release_date: "", release_notes: "", supported_os: "", compatible_versions: "", architecture: "64-bit", installer_filename: "", status: "draft", is_current: false, is_download_available: true });

  const upload = async (e: React.FormEvent) => {
    e.preventDefault();
    const file = fileRef.current?.files?.[0];
    if (!file) { setError("اختر ملف التثبيت أولاً."); return; }
    setBusy(true); setError(null);
    setUploadPhase("uploading");
    setUploadProgress({ loaded: 0, total: file.size, percent: 0 });
    setElapsedSeconds(0);
    const startedAt = Date.now();
    const timer = setInterval(() => {
      setElapsedSeconds(Math.floor((Date.now() - startedAt) / 1000));
    }, 250);

    try {
      const fd = new FormData();
      Object.entries(form).forEach(([key, value]) => fd.append(key, typeof value === "boolean" ? (value ? "1" : "0") : value));
      if (!form.installer_filename) fd.set("installer_filename", file.name);
      fd.append("installer", file);

      const res = await apiUpload<{ message?: string }>(`/v1/admin/tools/${toolUuid}/versions`, {
        body: fd,
        directUpload: true,
        onProgress: (progress) => {
          setUploadProgress(progress);
          if (progress.percent >= 100) setUploadPhase("processing");
        },
      });
      if (!res.ok) { setError(res.message || "تعذر رفع الإصدار."); return; }
      feedback.success("تم رفع الإصدار بنجاح.");
      setShowForm(false);
      setForm({ version_number: "", release_date: "", release_notes: "", supported_os: "", compatible_versions: "", architecture: "64-bit", installer_filename: "", status: "draft", is_current: false, is_download_available: true });
      await onChange();
    } finally {
      clearInterval(timer);
      setBusy(false);
      setUploadPhase("idle");
      setUploadProgress({ loaded: 0, total: 0, percent: 0 });
      setElapsedSeconds(0);
    }
  };

  const setCurrent = async (version: VersionRow) => {
    setBusy(true); setError(null);
    const fd = new FormData();
    fd.append("version_number", version.version_number);
    fd.append("installer_filename", version.installer_filename);
    fd.append("status", "published");
    fd.append("is_current", "1");
    fd.append("is_download_available", "1");
    const res = await apiRequest(`/v1/admin/tools/${toolUuid}/versions/${version.uuid}`, { method: "PUT", body: fd });
    if (!res.ok) setError(res.message || "تعذر تعيين الإصدار.");
    else feedback.success("تم تعيين الإصدار كإصدار حالي.");
    await onChange();
    setBusy(false);
  };

  const removeVersion = async (version: VersionRow) => {
    const accepted = await feedback.confirm({
      title: "تأكيد حذف الإصدار",
      message: `سيتم حذف الإصدار ${version.version_number} وملف التثبيت الخاص به نهائيًا. هل تريد المتابعة؟`,
      confirmLabel: "حذف الإصدار",
      destructive: true,
    });
    if (!accepted) return;

    setBusy(true); setError(null);
    const res = await apiRequest<{ message?: string }>(`/v1/admin/tools/${toolUuid}/versions/${version.uuid}`, { method: "DELETE" });
    if (!res.ok) {
      setError(res.message || "تعذر حذف الإصدار.");
    } else {
      feedback.success(res.data?.message || "تم حذف الإصدار بنجاح.");
      await onChange();
    }
    setBusy(false);
  };

  const uploadSpeed = uploadPhase === "uploading" && elapsedSeconds > 0 && uploadProgress.loaded > 0
    ? uploadProgress.loaded / elapsedSeconds
    : 0;
  const remainingBytes = Math.max(0, uploadProgress.total - uploadProgress.loaded);
  const etaSeconds = uploadSpeed > 0 && remainingBytes > 0
    ? Math.ceil(remainingBytes / uploadSpeed)
    : null;

  return (
    <SectionCard title="إدارة الإصدارات" icon="fa-solid fa-code-branch" actions={<button type="button" className="btn btn-sm btn-success" onClick={() => setShowForm((v) => !v)}><i className="fas fa-plus ms-1" />إصدار جديد</button>}>
      {error && <div className="alert alert-danger small" role="alert">{error}</div>}
      {showForm && (
        <form onSubmit={upload} className="p-3 rounded-3 mb-4" style={{ background: "var(--bg-alt)" }}>
          <div className="row g-2">
            <div className="col-md-4"><Field label="رقم الإصدار"><input className="form-control form-control-sm" required value={form.version_number} onChange={(e) => setForm({ ...form, version_number: e.target.value })} placeholder="v3.2.2" /></Field></div>
            <div className="col-md-4"><Field label="تاريخ الإصدار"><input type="date" className="form-control form-control-sm" value={form.release_date} onChange={(e) => setForm({ ...form, release_date: e.target.value })} /></Field></div>
            <div className="col-md-4"><Field label="الحالة"><select className="form-select form-select-sm" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}><option value="draft">مسودة</option><option value="published">منشور</option></select></Field></div>
            <div className="col-md-4"><Field label="نظام التشغيل"><input className="form-control form-control-sm" value={form.supported_os} onChange={(e) => setForm({ ...form, supported_os: e.target.value })} /></Field></div>
            <div className="col-md-4"><Field label="التوافق"><input className="form-control form-control-sm" value={form.compatible_versions} onChange={(e) => setForm({ ...form, compatible_versions: e.target.value })} /></Field></div>
            <div className="col-md-4"><Field label="المعمارية"><input className="form-control form-control-sm" value={form.architecture} onChange={(e) => setForm({ ...form, architecture: e.target.value })} /></Field></div>
            <div className="col-md-6"><Field label="اسم ملف التثبيت المعروض"><input className="form-control form-control-sm" dir="ltr" value={form.installer_filename} onChange={(e) => setForm({ ...form, installer_filename: e.target.value })} placeholder="يُستخرج من اسم الملف إذا تُرك فارغاً" /></Field></div>
            <div className="col-md-6"><Field label="ملف التثبيت"><input ref={fileRef} type="file" dir="ltr" className="form-control form-control-sm" required accept=".exe,.msi,.zip,.rbz,.dmg,.pkg,.appx,.msix" /></Field></div>
            <div className="col-12"><Field label="ملاحظات الإصدار"><textarea className="form-control form-control-sm" rows={3} value={form.release_notes} onChange={(e) => setForm({ ...form, release_notes: e.target.value })} /></Field></div>
          </div>
          <div className="mb-2"><Toggle checked={form.is_current} onChange={(v) => setForm({ ...form, is_current: v })} label="تعيينه كإصدار حالي" /></div>
          {busy && (
            <div className="mb-3" aria-live="polite">
              <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-1 small">
                <span className="fw-semibold">
                  {uploadPhase === "processing" ? (
                    <><i className="fas fa-gear fa-spin me-1" aria-hidden="true" /> جارٍ معالجة الملف على السيرفر…</>
                  ) : (
                    <><i className="fas fa-cloud-arrow-up me-1" aria-hidden="true" /> جارٍ رفع الإصدار… {uploadProgress.percent > 0 ? `${uploadProgress.percent}%` : ""}</>
                  )}
                </span>
                {uploadPhase === "uploading" && uploadProgress.total > 0 && (
                  <span className="text-muted" dir="ltr">
                    {formatFileSize(uploadProgress.loaded)} / {formatFileSize(uploadProgress.total)}
                  </span>
                )}
              </div>
              <div className="progress mb-1" role="progressbar" aria-label="تقدم رفع الإصدار" aria-valuemin={0} aria-valuemax={100} aria-valuenow={uploadPhase === "processing" ? 100 : uploadProgress.percent} style={{ height: 10 }}>
                <div
                  className={`progress-bar bg-success ${uploadPhase === "processing" || uploadProgress.percent === 0 ? "progress-bar-striped progress-bar-animated" : ""}`}
                  style={{ width: `${uploadPhase === "processing" ? 100 : uploadProgress.percent}%`, transition: "width 0.25s ease" }}
                />
              </div>
              <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 small text-muted">
                <span>
                  <i className="far fa-clock me-1" aria-hidden="true" />
                  مضى: <span dir="ltr">{formatDuration(elapsedSeconds)}</span>
                  {uploadPhase === "uploading" && uploadSpeed > 0 && (
                    <> · السرعة: <span dir="ltr">{formatFileSize(uploadSpeed)}/ث</span></>
                  )}
                </span>
                <span>
                  {uploadPhase === "processing" ? (
                    <>لحظات قليلة للتحقق من الملف وحفظه…</>
                  ) : etaSeconds !== null ? (
                    <><i className="fas fa-hourglass-half me-1" aria-hidden="true" /> الوقت المتبقي تقريبًا: <span dir="ltr">{formatDuration(etaSeconds)}</span></>
                  ) : (
                    <>جارٍ بدء الرفع…</>
                  )}
                </span>
              </div>
            </div>
          )}
          <div className="d-flex gap-2"><button className="btn btn-success btn-sm" disabled={busy}>{busy ? (uploadPhase === "processing" ? "جارٍ المعالجة…" : "جارٍ الرفع…") : "رفع الإصدار"}</button><button type="button" className="btn btn-light btn-sm border" onClick={() => setShowForm(false)} disabled={busy}>إلغاء</button></div>
        </form>
      )}
      {activeVersions.length === 0 ? <EmptyState text="لا توجد إصدارات بعد." icon="fa-code-branch" /> : (
        <div className="table-responsive">
          <table className="table table-sm align-middle mb-0">
            <thead>
              <tr>
                <th>الإصدار</th>
                <th>الملف</th>
                <th>الحجم</th>
                <th>الحالة</th>
                <th>SHA-256</th>
                <th className="text-end">الإجراءات</th>
              </tr>
            </thead>
            <tbody>
              {activeVersions.map((v) => (
                <tr key={v.uuid}>
                  <td className="small fw-bold text-nowrap" dir="ltr">
                    {v.version_number}
                    {v.is_current && <span className="badge bg-success ms-2">الحالي</span>}
                  </td>
                  <td className="small" dir="ltr" style={{ wordBreak: "break-word" }}>{v.installer_filename}</td>
                  <td className="small text-nowrap" dir="ltr">{formatFileSize(v.file_size)}</td>
                  <td className="small text-nowrap"><span className={`badge ${versionStatusClass(v.status)}`}>{versionStatusLabel(v.status)}</span></td>
                  <td><code className="small" dir="ltr" title={v.checksum_sha256 || ""}>{v.checksum_sha256 ? `${v.checksum_sha256.slice(0, 12)}…` : "—"}</code></td>
                  <td className="text-end">
                    {v.is_current ? (
                      <span className="text-muted small">الإصدار الحالي</span>
                    ) : (
                      <div className="d-inline-flex flex-wrap justify-content-end align-items-center gap-1">
                        <button type="button" className="btn btn-sm btn-outline-success" disabled={busy} onClick={() => void setCurrent(v)}>
                          تعيين كحالي
                        </button>
                        <button type="button" className="btn btn-sm btn-outline-danger d-inline-flex align-items-center gap-1" disabled={busy} onClick={() => void removeVersion(v)} aria-label={`حذف الإصدار ${v.version_number}`}>
                          <i className="fas fa-trash-can" aria-hidden="true" />
                          <span>حذف</span>
                        </button>
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </SectionCard>
  );
}
