"use client";

import Link from "next/link";

export interface AdminToolRow {
  uuid: string;
  slug: string;
  name_ar: string;
  name_en: string;
  category?: string | null;
  status: string;
  is_visible: boolean;
  display_order: number;
  versions_count: number;
  current_version?: string | null;
  activation_provider: string;
  activation_enabled: boolean;
  logo_url?: string | null;
}

const statusLabels: Record<string, { label: string; cls: string }> = {
  draft: { label: "مسودة", cls: "bg-secondary-subtle text-secondary" },
  published: { label: "منشورة", cls: "bg-success-subtle text-success" },
  archived: { label: "مؤرشفة", cls: "bg-warning-subtle text-warning-emphasis" },
};

export default function ToolListTable({ tools, onAction }: { tools: AdminToolRow[]; onAction: (tool: AdminToolRow, action: "publish" | "unpublish" | "archive" | "restore") => void }) {
  return (
    <div className="table-responsive">
      <table className="table align-middle mb-0">
        <thead className="table-light">
          <tr>
            <th>الأداة</th>
            <th>الحالة</th>
            <th>الإصدار</th>
            <th>التفعيل</th>
            <th>الترتيب</th>
            <th className="text-end">الإجراءات</th>
          </tr>
        </thead>
        <tbody>
          {tools.map((tool) => {
            const status = statusLabels[tool.status] ?? statusLabels.draft;
            return (
              <tr key={tool.uuid}>
                <td>
                  <div className="d-flex align-items-center gap-2">
                    <div className="tool-icon-wrapper" style={{ width: 42, height: 42, background: "var(--bg-alt)", color: "var(--brand-action)" }}>
                      {tool.logo_url ? <img src={tool.logo_url} alt="" width={26} height={26} style={{ objectFit: "contain" }} /> : <i className="fas fa-cube" />}
                    </div>
                    <div>
                      <strong className="d-block small">{tool.name_ar}</strong>
                      <span className="text-muted" style={{ fontSize: 12 }} dir="ltr">{tool.name_en} · /{tool.slug}</span>
                    </div>
                  </div>
                </td>
                <td><span className={`badge rounded-pill ${status.cls}`}>{status.label}</span></td>
                <td className="small" dir="ltr">{tool.current_version || "—"} <span className="text-muted">({tool.versions_count})</span></td>
                <td><span className="badge bg-light text-dark border">{tool.activation_enabled ? tool.activation_provider : "بدون تفعيل"}</span></td>
                <td className="small">{tool.display_order}</td>
                <td>
                  <div className="d-flex justify-content-end gap-1 flex-wrap">
                    <Link href={`/admin/academy/tools/${tool.uuid}`} className="btn btn-sm btn-light border"><i className="fas fa-pen ms-1" />تحرير</Link>
                    <Link href={`/admin/academy/tools/${tool.uuid}/activation`} className="btn btn-sm btn-light border"><i className="fas fa-key ms-1" />التراخيص</Link>
                    {tool.status === "published" ? (
                      <button className="btn btn-sm btn-outline-secondary" onClick={() => onAction(tool, "unpublish")}>إلغاء النشر</button>
                    ) : tool.status === "archived" ? (
                      <button className="btn btn-sm btn-outline-success" onClick={() => onAction(tool, "restore")}>استعادة</button>
                    ) : (
                      <button className="btn btn-sm btn-outline-success" onClick={() => onAction(tool, "publish")}>نشر</button>
                    )}
                    {tool.status !== "archived" && <button className="btn btn-sm btn-outline-warning" onClick={() => onAction(tool, "archive")}>أرشفة</button>}
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
