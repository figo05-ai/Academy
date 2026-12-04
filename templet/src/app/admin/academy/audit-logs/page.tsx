"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import AdminNavigation from "@/components/admin/AdminNavigation";
import { EmptyState, ErrorState, LoadingState, PageHeader, PageShell } from "@/components/ui/PagePrimitives";

interface AuditLogItem {
  uuid: string;
  action: string;
  entity_type: string;
  entity_id: string | number;
  old_values: Record<string, any> | null;
  new_values: Record<string, any> | null;
  ip_address: string | null;
  admin: {
    uuid: string;
    name: string;
    email: string;
  } | null;
  created_at: string;
  created_at_human: string;
}

interface Meta {
  current_page: number;
  last_page: number;
  per_page: number;
  total: number;
}

export default function AdminAuditLogsPage() {
  const [logs, setLogs] = useState<AuditLogItem[]>([]);
  const [meta, setMeta] = useState<Meta>({ current_page: 1, last_page: 1, per_page: 25, total: 0 });
  const [actionsList, setActionsList] = useState<string[]>([]);
  const [selectedAction, setSelectedAction] = useState<string>("");
  const [search, setSearch] = useState<string>("");
  const [loading, setLoading] = useState<boolean>(true);
  const [errorMsg, setErrorMsg] = useState<string>("");
  const [selectedLog, setSelectedLog] = useState<AuditLogItem | null>(null);

  const fetchLogs = async (page = 1) => {
    setLoading(true);
    setErrorMsg("");
    try {
      const params = new URLSearchParams();
      params.set("page", String(page));
      params.set("per_page", "10");
      if (selectedAction) params.set("action", selectedAction);
      if (search.trim()) params.set("search", search.trim());

      const res = await fetch(`/api/v1/admin/audit-logs?${params.toString()}`);
      if (!res.ok) {
        if (res.status === 403) {
          setErrorMsg("هذه الصفحة مقتصرة على المشرف العام. يرجى تسجيل الدخول بحساب لديه صلاحية مراجعة سجل التدقيق.");
        } else {
          setErrorMsg("فشل تحميل سجل التدقيق.");
        }
        setLoading(false);
        return;
      }

      const data = await res.json();
      setLogs(data.logs || []);
      if (data.meta) setMeta(data.meta);
      if (data.actions) setActionsList(data.actions);
    } catch {
      setErrorMsg("تعذر الاتصال بالخادم لتحميل سجل التدقيق.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLogs(1);
  }, [selectedAction]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    fetchLogs(1);
  };

  const getActionBadgeColor = (action: string) => {
    if (action.includes("created")) return "bg-success text-white";
    if (action.includes("updated") || action.includes("toggled")) return "bg-primary text-white";
    if (action.includes("deleted") || action.includes("rejected")) return "bg-danger text-white";
    if (action.includes("approved")) return "bg-info text-dark";
    return "bg-secondary text-white";
  };

  return (
    <PageShell className="admin-audit-logs-page">
        <AdminNavigation
          currentSection="audit-logs"
          breadcrumbs={[{ label: "سجل التدقيق والرقابة الإدارية" }]}
        />

        <PageHeader
          eyebrow="سجل الأمان الرقابي"
          eyebrowIcon="fa-solid fa-shield-halved"
          title="سجل تدقيق العمليات الإدارية"
          description="توثيق غير قابل للتعديل للعمليات الحساسة وإجراءات المشرفين، مع الطوابع الزمنية وعناوين الأجهزة."
          meta={<span className="badge bg-light text-dark border">إجمالي السجلات: {meta.total} عملية موثقة</span>}
          actions={
            <button
              onClick={() => fetchLogs(meta.current_page)}
              className="ui-btn ui-btn-secondary"
              disabled={loading}
            >
              <i className={`fa-solid fa-rotate ${loading ? "fa-spin" : ""}`} aria-hidden="true" />
              تحديث السجل
            </button>
          }
        />

        {errorMsg && (
          <div className="alert alert-danger rounded-4 shadow-sm mb-4">
            <i className="fa-solid fa-triangle-exclamation me-2"></i> {errorMsg}
          </div>
        )}

        {/* Filter & Search Bar */}
        <div className="auth-card p-3 admin-audit-toolbar">
          <form onSubmit={handleSearchSubmit} className="row g-2 align-items-center">
            <div className="col-12 col-md-5 admin-audit-field">
              <div className="input-group">
                <span className="input-group-text bg-light border-end-0 admin-audit-search-icon">
                  <i className="fa-solid fa-magnifying-glass text-muted"></i>
                </span>
                <input
                  type="text"
                  className="form-control border-start-0 admin-audit-control"
                  placeholder="ابحث بالعملية، نوع الكيان، المشرف، أو عنوان IP..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
              </div>
            </div>

            <div className="col-12 col-md-4 admin-audit-field">
              <select
                className="form-select admin-audit-control"
                value={selectedAction}
                onChange={(e) => setSelectedAction(e.target.value)}
              >
                <option value="">جميع أنواع العمليات الإدارية...</option>
                {actionsList.map((act) => (
                  <option key={act} value={act}>
                    {act}
                  </option>
                ))}
              </select>
            </div>

            <div className="col-12 col-md-3 admin-audit-actions">
              <button type="submit" className="btn btn-success rounded-pill px-4 fw-bold admin-audit-submit">
                تصفية
              </button>
              {(search || selectedAction) && (
                <button
                  type="button"
                  onClick={() => {
                    setSearch("");
                    setSelectedAction("");
                  }}
                  className="btn btn-light rounded-pill px-3 admin-audit-reset"
                  title="إلغاء التصفية"
                >
                  <i className="fa-solid fa-xmark"></i>
                </button>
              )}
            </div>
          </form>
        </div>

        {/* Table of Audit Logs */}
        <div className="auth-card p-0 overflow-hidden">
          <div className="table-responsive">
            <table className="table table-hover align-middle mb-0">
              <thead className="table-light text-muted small">
                <tr>
                  <th className="py-3 px-3">التوقيت</th>
                  <th className="py-3">المشرف المسؤول</th>
                  <th className="py-3">العملية</th>
                  <th className="py-3">الكيان المتأثر</th>
                  <th className="py-3">عنوان IP</th>
                  <th className="py-3 text-center">التفاصيل والتغييرات</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan={6} className="text-center py-5 text-muted">
                      <div className="spinner-border spinner-border-sm text-success me-2" role="status"></div>
                      جاري تحميل سجلات التدقيق...
                    </td>
                  </tr>
                ) : logs.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="text-center py-5 text-muted">
                      <i className="fa-solid fa-file-circle-check fs-2 mb-2 d-block text-secondary"></i>
                      لا توجد عمليات تدقيق مطابقة لمعايير البحث.
                    </td>
                  </tr>
                ) : (
                  logs.map((log) => (
                    <tr key={log.uuid} className="small">
                      <td className="px-3">
                        <div className="fw-bold text-dark">{log.created_at_human}</div>
                        <div className="text-muted" style={{ fontSize: "11px" }}>
                          {new Date(log.created_at).toLocaleString("ar-EG")}
                        </div>
                      </td>
                      <td>
                        {log.admin ? (
                          <div>
                            <div className="fw-bold text-dark">{log.admin.name}</div>
                            <div className="text-muted" style={{ fontSize: "11px" }}>
                          <span dir="ltr">{log.admin.email}</span>
                            </div>
                          </div>
                        ) : (
                          <span className="text-muted">النظام (System)</span>
                        )}
                      </td>
                      <td>
                        <span className={`badge px-2.5 py-1 rounded-pill ${getActionBadgeColor(log.action)}`}>
                          {log.action}
                        </span>
                      </td>
                      <td>
                        <span className="badge bg-light text-dark border px-2 py-1">
                          {log.entity_type ? log.entity_type.split("\\").pop() : "عام"}
                          {log.entity_id ? ` #${log.entity_id}` : ""}
                        </span>
                      </td>
                      <td className="text-muted font-monospace small">
                        {log.ip_address || "مجهول"}
                      </td>
                      <td className="text-center">
                        <button
                          onClick={() => setSelectedLog(log)}
                          className="btn btn-sm btn-outline-secondary rounded-pill px-3 py-1"
                        >
                          <i className="fa-solid fa-eye me-1"></i> فحص الفروقات
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {/* Pagination Controls */}
          {meta.last_page > 1 && (
            <div className="card-footer bg-white border-0 py-3 d-flex justify-content-between align-items-center">
              <span className="text-muted small">
                صفحة {meta.current_page} من {meta.last_page} (إجمالي {meta.total} عملية)
              </span>
              <div className="d-flex gap-1">
                <button
                  className="btn btn-sm btn-light border rounded-pill px-3"
                  disabled={meta.current_page <= 1}
                  onClick={() => fetchLogs(meta.current_page - 1)}
                >
                  السابق
                </button>
                <button
                  className="btn btn-sm btn-light border rounded-pill px-3"
                  disabled={meta.current_page >= meta.last_page}
                  onClick={() => fetchLogs(meta.current_page + 1)}
                >
                  التالي
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Modal: Diff & Details Inspector */}
        {selectedLog && (
          <div className="modal show d-block" tabIndex={-1} style={{ backgroundColor: "rgba(0,0,0,0.5)" }}>
            <div className="modal-dialog modal-lg modal-dialog-centered">
              <div className="modal-content rounded-4 border-0 shadow">
                <div className="modal-header border-0 pb-0">
                  <h5 className="modal-title fw-bold">
                    <i className="fa-solid fa-code-compare me-2 text-primary"></i>
                    فحص تفاصيل العملية: {selectedLog.action}
                  </h5>
                  <button
                    type="button"
                    className="btn-close ms-0 me-auto"
                    onClick={() => setSelectedLog(null)}
                  ></button>
                </div>
                <div className="modal-body">
                  <div className="d-flex flex-wrap gap-2 mb-3 small">
                    <span className="badge bg-light text-dark border">
                      المشرف: {selectedLog.admin?.name || "النظام"}
                    </span>
                    <span className="badge bg-light text-dark border">
                      التاريخ: {new Date(selectedLog.created_at).toLocaleString("ar-EG")}
                    </span>
                    <span className="badge bg-light text-dark border">عنوان IP: <span dir="ltr">{selectedLog.ip_address || "غير متاح"}</span></span>
                  </div>

                  <div className="row g-3">
                    <div className="col-12 col-md-6">
                      <div className="card border bg-light rounded-3 p-3 h-100">
                        <div className="fw-bold small text-danger mb-2">
                          <i className="fa-solid fa-minus-circle me-1"></i> القيم السابقة
                        </div>
                        <pre className="small mb-0 p-2 bg-white rounded border overflow-auto" style={{ maxHeight: "250px" }}>
                          {selectedLog.old_values ? JSON.stringify(selectedLog.old_values, null, 2) : "لا توجد قيم سابقة"}
                        </pre>
                      </div>
                    </div>

                    <div className="col-12 col-md-6">
                      <div className="card border bg-light rounded-3 p-3 h-100">
                        <div className="fw-bold small text-success mb-2">
                          <i className="fa-solid fa-plus-circle me-1"></i> القيم الجديدة
                        </div>
                        <pre className="small mb-0 p-2 bg-white rounded border overflow-auto" style={{ maxHeight: "250px" }}>
                          {selectedLog.new_values ? JSON.stringify(selectedLog.new_values, null, 2) : "لا توجد قيم جديدة"}
                        </pre>
                      </div>
                    </div>
                  </div>
                </div>
                <div className="modal-footer border-0 pt-0">
                  <button
                    type="button"
                    className="btn btn-secondary rounded-pill px-4"
                    onClick={() => setSelectedLog(null)}
                  >
                    إغلاق
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
    </PageShell>
  );
}
