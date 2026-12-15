"use client";

import { useRef, useState } from "react";
import { apiRequest } from "@/lib/api";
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

export default function ToolVersionManager({ toolUuid, versions, onChange }: { toolUuid: string; versions: VersionRow[]; onChange: () => Promise<void> | void }) {
  const feedback = useFeedback();
  const [showForm, setShowForm] = useState(false);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const [form, setForm] = useState({ version_number: "", release_date: "", release_notes: "", supported_os: "", compatible_versions: "", architecture: "64-bit", installer_filename: "", status: "draft", is_current: false, is_download_available: true });
  const visibleVersions = versions.filter((version) => version.status !== "archived");

  const upload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fileRef.current?.files?.[0]) { setError("اختر ملف التثبيت أولاً."); return; }
    setBusy(true); setError(null); setProgress(10);
    const fd = new FormData();
    Object.entries(form).forEach(([key, value]) => fd.append(key, typeof value === "boolean" ? (value ? "1" : "0") : value));
    if (!form.installer_filename) fd.set("installer_filename", fileRef.current.files[0].name);
    fd.append("installer", fileRef.current.files[0]);
    const timer = setInterval(() => setProgress((p) => Math.min(90, p + 10)), 300);
    const res = await apiRequest<{ message?: string }>(`/v1/admin/tools/${toolUuid}/versions`, { method: "POST", body: fd, directUpload: true });
    clearInterval(timer); setProgress(100); setBusy(false);
    if (!res.ok) { setError(res.message || "تعذر رفع الإصدار."); return; }
    feedback.success("تم رفع الإصدار بنجاح.");
    setShowForm(false);
    setForm({ version_number: "", release_date: "", release_notes: "", supported_os: "", compatible_versions: "", architecture: "64-bit", installer_filename: "", status: "draft", is_current: false, is_download_available: true });
    await onChange();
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
          {busy && <div className="progress mb-2" style={{ height: 8 }}><div className="progress-bar bg-success" style={{ width: `${progress}%` }} /></div>}
          <div className="d-flex gap-2"><button className="btn btn-success btn-sm" disabled={busy}>{busy ? "جارٍ الرفع…" : "رفع الإصدار"}</button><button type="button" className="btn btn-light btn-sm border" onClick={() => setShowForm(false)} disabled={busy}>إلغاء</button></div>
        </form>
      )}
      {visibleVersions.length === 0 ? <EmptyState text="لا توجد إصدارات بعد." icon="fa-code-branch" /> : (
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
              {visibleVersions.map((v) => (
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
