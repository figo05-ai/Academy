"use client";

import { useCallback, useEffect, useState } from "react";
import { apiRequest } from "@/lib/api";
import { EmptyState, Field, SectionCard } from "./ToolFormPrimitives";
import { useFeedback } from "@/components/ui/FeedbackProvider";

interface DeviceRow { id: number; user_id?: number | null; user_name?: string | null; user_email?: string | null; device_hash: string; remember: number | boolean; expires_at: string; consumed_at?: string | null; created_at: string; }
interface LicenseRow { uuid: string; name: string; email: string; license: { is_active: boolean; expires_at?: string | null; notes?: string | null; status: string } | null; }
interface ActivationData {
  tool: { uuid: string; slug: string; name_ar: string; name_en: string };
  config: { provider: string; activation_enabled: boolean } | null;
  provider: { key: string; label: string; capabilities: string[] };
  devices: DeviceRow[];
  licenses: LicenseRow[];
  history: any[];
  stats: { devices: number; pending_requests: number; active_licenses: number };
}

export default function ToolActivationDashboard({ toolUuid }: { toolUuid: string }) {
  const feedback = useFeedback();
  const [data, setData] = useState<ActivationData | null>(null);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [editing, setEditing] = useState<LicenseRow | null>(null);
  const [licenseForm, setLicenseForm] = useState({ is_active: true, expires_at: "", notes: "" });

  const load = useCallback(async () => {
    setLoading(true); setError(null);
    const params = new URLSearchParams();
    if (search.trim()) params.set("search", search.trim());
    if (status !== "all") params.set("status", status);
    const res = await apiRequest<ActivationData>(`/v1/admin/tools/${toolUuid}/activation?${params}`);
    if (res.ok && res.data) setData(res.data);
    else setError(res.message || "تعذر تحميل بيانات التفعيل.");
    setLoading(false);
  }, [toolUuid, search, status]);

  useEffect(() => { load(); }, [load]);

  const post = async (path: string, body?: any, success = "تم تنفيذ الإجراء.") => {
    setError(null); setNotice(null);
    const res = await apiRequest(path, { method: "POST", body: body ? JSON.stringify(body) : undefined });
    if (!res.ok) { setError(res.message || "تعذر تنفيذ الإجراء."); return; }
    setNotice(success); await load();
  };

  const saveLicense = async () => {
    if (!editing) return;
    setError(null);
    const res = await apiRequest(`/v1/admin/tools/${toolUuid}/activation/users/${editing.uuid}/license`, {
      method: "PUT",
      body: JSON.stringify({ is_active: licenseForm.is_active, expires_at: licenseForm.expires_at || null, notes: licenseForm.notes }),
    });
    if (!res.ok) { setError(res.message || "تعذر تحديث الترخيص."); return; }
    setNotice("تم تحديث الترخيص."); setEditing(null); await load();
  };

  const confirmAction = async (title: string, message: string, onConfirm: () => Promise<void>) => {
    const accepted = await feedback.confirm({
      title,
      message,
      confirmLabel: "تأكيد الإجراء",
      destructive: true,
    });
    if (accepted) await onConfirm();
  };

  const openEdit = (row: LicenseRow) => {
    setEditing(row);
    setLicenseForm({ is_active: row.license?.is_active ?? true, expires_at: row.license?.expires_at?.slice(0, 16) ?? "", notes: row.license?.notes ?? "" });
  };

  if (loading && !data) return <div className="p-5 text-center text-muted">جارٍ تحميل بيانات التفعيل…</div>;

  return (
    <div>
      {error && <div className="alert alert-danger small">{error}</div>}
      {notice && <div className="alert alert-success small">{notice}</div>}
      {data && (
        <>
          <div className="row g-2 mb-3">
            {[["مزوّد التفعيل", data.provider.label], ["أجهزة مسجلة", data.stats.devices], ["طلبات معلقة", data.stats.pending_requests], ["تراخيص فعالة", data.stats.active_licenses]].map(([label, value]) => (
              <div className="col-6 col-md-3" key={String(label)}><div className="card border-0 shadow-sm rounded-4 p-3"><span className="text-muted small">{label}</span><strong className="fs-5" style={{ color: "var(--brand-primary)" }}>{value}</strong></div></div>
            ))}
          </div>
          <SectionCard title="البحث والتصفية" icon="fa-solid fa-filter">
            <form className="d-flex flex-wrap gap-2" onSubmit={(e) => { e.preventDefault(); load(); }}>
              <input className="form-control" style={{ maxWidth: 360 }} placeholder="بحث بالاسم أو البريد أو الجهاز" value={search} onChange={(e) => setSearch(e.target.value)} />
              <select className="form-select" style={{ maxWidth: 180 }} value={status} onChange={(e) => setStatus(e.target.value)}><option value="all">كل الحالات</option><option value="pending">معلقة</option><option value="active">نشطة</option><option value="revoked">ملغاة</option></select>
              <button className="btn btn-outline-success">تطبيق</button>
            </form>
          </SectionCard>

          <SectionCard title="الأجهزة وطلبات التفعيل" icon="fa-solid fa-laptop">
            {data.devices.length === 0 ? <EmptyState text="لا توجد أجهزة مسجلة لهذا المزوّد." icon="fa-laptop" /> : (
              <div className="table-responsive"><table className="table table-sm align-middle"><thead><tr><th>المستخدم</th><th>الجهاز</th><th>الحالة</th><th>ينتهي</th><th>إجراءات</th></tr></thead><tbody>{data.devices.map((d) => {
                const pending = !d.user_id && !d.consumed_at;
                const revoked = Boolean(d.consumed_at);
                return <tr key={d.id}>
                  <td className="small">{d.user_name ? <><strong>{d.user_name}</strong><br /><span className="text-muted">{d.user_email}</span></> : "بانتظار الموافقة"}</td>
                  <td><code className="small">{d.device_hash.slice(0, 16)}…</code></td>
                  <td><span className={`badge ${pending ? "bg-warning-subtle text-warning-emphasis" : revoked ? "bg-secondary-subtle text-secondary" : "bg-success-subtle text-success"}`}>{pending ? "طلب معلق" : revoked ? "ملغى" : "نشط"}</span></td>
                  <td className="small text-muted">{new Date(d.expires_at).toLocaleString("ar-EG")}</td>
                  <td className="text-end">
                    {pending && <><button className="btn btn-sm btn-outline-success ms-1" onClick={() => post(`/v1/admin/tools/${toolUuid}/activation/requests/${d.id}/approve`, undefined, "تمت الموافقة.")}>موافقة</button><button className="btn btn-sm btn-outline-danger" onClick={() => post(`/v1/admin/tools/${toolUuid}/activation/requests/${d.id}/reject`, undefined, "تم الرفض.")}>رفض</button></>}
                    {!pending && !revoked && <button className="btn btn-sm btn-outline-danger" onClick={() => confirmAction("إلغاء ربط الجهاز", "سيتم منع هذا الجهاز من استخدام الترخيص حتى يتم الربط من جديد. هل تريد المتابعة؟", () => post(`/v1/admin/tools/${toolUuid}/activation/devices/${d.id}/revoke`, undefined, "تم إلغاء ربط الجهاز بنجاح."))}>إلغاء الربط</button>}
                  </td>
                </tr>;
              })}</tbody></table></div>
            )}
          </SectionCard>

          <SectionCard title="تراخيص المستخدمين" icon="fa-solid fa-id-card">
            {data.licenses.length === 0 ? <EmptyState text="لا توجد تراخيص مطابقة." icon="fa-id-card" /> : (
              <div className="table-responsive"><table className="table table-sm align-middle"><thead><tr><th>المستخدم</th><th>الحالة</th><th>الانتهاء</th><th>إجراءات</th></tr></thead><tbody>{data.licenses.map((row) => (
                <tr key={row.uuid}><td className="small"><strong>{row.name}</strong><br /><span className="text-muted" dir="ltr">{row.email}</span></td><td><span className={`badge ${row.license?.status === "active" ? "bg-success-subtle text-success" : "bg-secondary-subtle text-secondary"}`}>{row.license?.status === "active" ? "فعال" : row.license?.status === "expired" ? "منتهي" : row.license ? "معطل" : "لا يوجد"}</span></td><td className="small text-muted">{row.license?.expires_at ? new Date(row.license.expires_at).toLocaleDateString("ar-EG") : "—"}</td><td className="text-end"><button className="btn btn-sm btn-outline-success ms-1" onClick={() => openEdit(row)}>تعديل الترخيص</button>{row.license?.is_active ? <button className="btn btn-sm btn-outline-danger" onClick={() => confirmAction("تعطيل ترخيص المستخدم", `سيتم إيقاف ترخيص ${row.name} مؤقتاً ولن يتمكن من استخدام الأداة. هل تريد المتابعة؟`, () => post(`/v1/admin/tools/${toolUuid}/activation/deactivate`, { user_uuid: row.uuid }, "تم تعطيل الترخيص."))}>تعطيل</button> : <button className="btn btn-sm btn-outline-success" onClick={() => post(`/v1/admin/tools/${toolUuid}/activation/reactivate`, { user_uuid: row.uuid }, "تم تفعيل الترخيص.")}>إعادة تفعيل</button>}</td></tr>
              ))}</tbody></table></div>
            )}
          </SectionCard>

          {editing && (
            <div className="card border-0 shadow-sm rounded-4 p-3 p-md-4 mb-3">
              <h3 className="h6 fw-bold">تعديل ترخيص {editing.name}</h3>
              <div className="row g-2">
                <div className="col-md-3"><Field label="الحالة"><select className="form-select" value={licenseForm.is_active ? "1" : "0"} onChange={(e) => setLicenseForm({ ...licenseForm, is_active: e.target.value === "1" })}><option value="1">فعال</option><option value="0">معطل</option></select></Field></div>
                <div className="col-md-4"><Field label="تاريخ الانتهاء"><input type="datetime-local" className="form-control" value={licenseForm.expires_at} onChange={(e) => setLicenseForm({ ...licenseForm, expires_at: e.target.value })} /></Field></div>
                <div className="col-md-5"><Field label="ملاحظات"><input className="form-control" value={licenseForm.notes} onChange={(e) => setLicenseForm({ ...licenseForm, notes: e.target.value })} /></Field></div>
              </div>
              <div className="d-flex gap-2"><button className="btn btn-success" onClick={saveLicense}>حفظ</button><button className="btn btn-light border" onClick={() => setEditing(null)}>إلغاء</button></div>
            </div>
          )}

          <SectionCard title="سجل التفعيل" icon="fa-solid fa-clock-rotate-left">
            {data.history.length === 0 ? <EmptyState text="لا توجد أحداث تفعيل بعد." icon="fa-clock-rotate-left" /> : (
              <div className="table-responsive"><table className="table table-sm"><thead><tr><th>الإجراء</th><th>الحالة</th><th>المستخدم</th><th>التاريخ</th></tr></thead><tbody>{data.history.map((h) => <tr key={h.uuid}><td className="small">{h.action}</td><td className="small">{h.status || "—"}</td><td className="small">{h.user?.name || "—"}</td><td className="small text-muted">{new Date(h.created_at).toLocaleString("ar-EG")}</td></tr>)}</tbody></table></div>
            )}
          </SectionCard>
        </>
      )}
    </div>
  );
}
