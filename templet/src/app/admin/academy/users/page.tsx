"use client";

import { useEffect, useState } from "react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { apiRequest } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import AdminNavigation from "@/components/admin/AdminNavigation";
import { PageHeader, PageShell } from "@/components/ui/PagePrimitives";

interface LicenseSummary {
  is_active: boolean;
  expires_at?: string | null;
  notes?: string | null;
}

interface AdminUserRow {
  uuid: string;
  name: string;
  official_english_name?: string | null;
  email: string;
  is_admin: boolean;
  is_supervisor: boolean;
  can_manage_tools?: boolean;
  is_active: boolean;
  created_at?: string | null;
  assigned_courses: { uuid: string; title: string }[];
  legacy_courses_count: number;
  round_enrollments_count: number;
  licenses: {
    autocad: LicenseSummary | null;
    sketchup: LicenseSummary | null;
    maxtree: LicenseSummary | null;
  };
}

interface UserDetail extends AdminUserRow {
  is_english_name_locked: boolean;
  legacy_courses: { uuid: string; title: string; status: string }[];
  round_enrollments: {
    uuid: string;
    status: string;
    enrolled_at?: string;
    round_uuid?: string;
    round_title?: string;
    course_title?: string;
  }[];
}

interface UsersResponse {
  users: AdminUserRow[];
  meta: {
    current_page: number;
    last_page: number;
    per_page: number;
    total: number;
  };
  stats: {
    total: number;
    students: number;
    course_admins: number;
    supervisors: number;
    active: number;
    inactive: number;
  };
  courses: { uuid: string; title: string }[];
}

export default function AdminUsersAndCadPage() {
  const router = useRouter();
  const { user, loading: authLoading } = useAuth();

  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<UsersResponse | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // Filters & pagination
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [cadFilter, setCadFilter] = useState("all");
  const [page, setPage] = useState(1);

  // Edit user & courses modal
  const [selectedUser, setSelectedUser] = useState<UserDetail | null>(null);
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [editForm, setEditForm] = useState({
    name: "",
    email: "",
    official_english_name: "",
    is_admin: false,
    can_manage_tools: false,
    is_active: true,
  });
  const [legacyCourseUuids, setLegacyCourseUuids] = useState<string[]>([]);
  const [assignedCourseUuids, setAssignedCourseUuids] = useState<string[]>([]);
  const [savingUser, setSavingUser] = useState(false);

  // CAD license modal
  const [cadModalUser, setCadModalUser] = useState<AdminUserRow | null>(null);
  const [cadTab, setCadTab] = useState<"autocad" | "sketchup" | "maxtree">("autocad");
  const [cadForm, setCadForm] = useState<{ is_active: boolean; expires_at: string; notes: string }>({
    is_active: true,
    expires_at: "",
    notes: "",
  });
  const [savingCad, setSavingCad] = useState(false);

  const loadUsers = async (targetPage = page) => {
    setLoading(true);
    setErrorMsg(null);
    const params = new URLSearchParams();
    if (search.trim()) params.set("search", search.trim());
    if (roleFilter !== "all") params.set("role", roleFilter);
    if (statusFilter !== "all") params.set("status", statusFilter);
    if (cadFilter !== "all") params.set("cad", cadFilter);
    params.set("page", String(targetPage));
    params.set("per_page", "10");

    const res = await apiRequest<UsersResponse>(`/v1/admin/users?${params.toString()}`);
    if (res.ok && res.data) {
      setData(res.data);
    } else if (res.status === 401) {
      router.push("/signin?redirect=/admin/academy/users");
      return;
    } else if (res.status === 403) {
      setErrorMsg("هذه الصفحة مخصصة للمشرف العام فقط. يرجى تسجيل الدخول بحساب لديه صلاحية إدارة المستخدمين.");
    } else {
      setErrorMsg(res.message || "تعذر تحميل دليل المستخدمين.");
    }
    setLoading(false);
  };

  useEffect(() => {
    if (!authLoading) {
      if (!user) {
        router.push("/signin?redirect=/admin/academy/users");
      } else if (!user.is_admin || user.is_supervisor === false) {
        setLoading(false);
        setErrorMsg("هذه الصفحة مخصصة للمشرف العام فقط. يرجى تسجيل الدخول بحساب لديه صلاحية إدارة المستخدمين.");
      } else {
        loadUsers(1);
      }
    }
  }, [user, authLoading]);

  const handleFilterSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setPage(1);
    loadUsers(1);
  };

  const handleToggleStatus = async (row: AdminUserRow) => {
    setErrorMsg(null);
    setSuccessMsg(null);
    const res = await apiRequest<{ message: string; is_active: boolean }>(`/v1/admin/users/${row.uuid}/toggle-status`, {
      method: "POST",
    });
    if (res.ok) {
      setSuccessMsg(res.data?.message || "تم تحديث حالة الحساب.");
      loadUsers(page);
    } else {
      setErrorMsg(res.message || "تعذر تغيير حالة الحساب.");
    }
  };

  const openEditModal = async (row: AdminUserRow) => {
    setErrorMsg(null);
    setSuccessMsg(null);
    const res = await apiRequest<{ user: UserDetail }>(`/v1/admin/users/${row.uuid}`);
    if (res.ok && res.data?.user) {
      const u = res.data.user;
      setSelectedUser(u);
      setEditForm({
        name: u.name,
        email: u.email,
        official_english_name: u.official_english_name || "",
        is_admin: u.is_admin,
        can_manage_tools: u.can_manage_tools ?? false,
        is_active: u.is_active,
      });
      setLegacyCourseUuids(u.legacy_courses.map((c) => c.uuid));
      setAssignedCourseUuids(u.assigned_courses.map((c) => c.uuid));
      setEditModalOpen(true);
    } else {
      setErrorMsg(res.message || "تعذر تحميل تفاصيل المستخدم.");
    }
  };

  const handleSaveUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedUser) return;
    setSavingUser(true);
    setErrorMsg(null);

    const updateRes = await apiRequest(`/v1/admin/users/${selectedUser.uuid}`, {
      method: "PUT",
      body: JSON.stringify(editForm),
    });

    if (!updateRes.ok) {
      setErrorMsg(updateRes.message || "فشل تحديث بيانات المستخدم.");
      setSavingUser(false);
      return;
    }

    const legacyRes = await apiRequest(`/v1/admin/users/${selectedUser.uuid}/courses`, {
      method: "PUT",
      body: JSON.stringify({ course_uuids: legacyCourseUuids }),
    });

    if (!legacyRes.ok) {
      setErrorMsg(legacyRes.message || "تم حفظ البيانات لكن تعذر تحديث الدورات المباشرة.");
      setSavingUser(false);
      return;
    }

    if (editForm.is_admin) {
      const assignRes = await apiRequest(`/v1/admin/users/${selectedUser.uuid}/assigned-courses`, {
        method: "PUT",
        body: JSON.stringify({ course_uuids: assignedCourseUuids }),
      });
      if (!assignRes.ok && assignRes.status !== 422) {
        setErrorMsg(assignRes.message || "تعذر تحديث إسناد الكورسات.");
        setSavingUser(false);
        return;
      }
    }

    setSavingUser(false);
    setEditModalOpen(false);
    setSuccessMsg("تم حفظ بيانات المستخدم وصلاحياته بنجاح.");
    loadUsers(page);
  };

  const openCadModal = (row: AdminUserRow, tab: "autocad" | "sketchup" | "maxtree") => {
    setCadModalUser(row);
    setCadTab(tab);
    const lic = row.licenses[tab];
    setCadForm({
      is_active: lic?.is_active ?? false,
      expires_at: lic?.expires_at ? lic.expires_at.slice(0, 16) : "",
      notes: lic?.notes || "",
    });
  };

  const switchCadTab = (tab: "autocad" | "sketchup" | "maxtree") => {
    setCadTab(tab);
    if (!cadModalUser) return;
    const lic = cadModalUser.licenses[tab];
    setCadForm({
      is_active: lic?.is_active ?? false,
      expires_at: lic?.expires_at ? lic.expires_at.slice(0, 16) : "",
      notes: lic?.notes || "",
    });
  };

  const handleSaveCad = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!cadModalUser) return;
    setSavingCad(true);
    setErrorMsg(null);
    const endpointMap = {
      autocad: `/v1/admin/users/${cadModalUser.uuid}/autocad-license`,
      sketchup: `/v1/admin/users/${cadModalUser.uuid}/sketchup-license`,
      maxtree: `/v1/admin/users/${cadModalUser.uuid}/maxtree-license`,
    };
    const res = await apiRequest(endpointMap[cadTab], {
      method: "PUT",
      body: JSON.stringify({
        is_active: cadForm.is_active,
        expires_at: cadForm.expires_at || null,
        notes: cadForm.notes || null,
      }),
    });
    setSavingCad(false);
    if (res.ok) {
      setSuccessMsg(`تم تحديث ترخيص ${cadTab.toUpperCase()} بنجاح.`);
      setCadModalUser(null);
      loadUsers(page);
    } else {
      setErrorMsg(res.message || "فشل تحديث الترخيص.");
    }
  };

  const toggleCourseInList = (list: string[], setList: (v: string[]) => void, uuid: string) => {
    setList(list.includes(uuid) ? list.filter((id) => id !== uuid) : [...list, uuid]);
  };

  return (
    <main className="main-wrapper" dir="rtl">
      <Header />

      <PageShell className="admin-users-page">
          <AdminNavigation
            currentSection="users"
            breadcrumbs={[{ label: "المستخدمون وتراخيص CAD" }]}
          />

          <PageHeader
            eyebrow="إدارة الهوية والتراخيص الهندسية"
            eyebrowIcon="fa-solid fa-users-gear"
            title="دليل المستخدمين وتراخيص CAD / BIM"
            description="إدارة حسابات المتدربين والمديرين، إسناد الدورات، وتراخيص AutoCAD وSketchUp وMaxtree من مكان واحد."
            meta={<span className="badge bg-light text-dark border">إجمالي المستخدمين: {data?.stats.total ?? 0}</span>}
          />

          {errorMsg && (
            <div className="alert alert-danger rounded-3 mb-4 d-flex align-items-center gap-2" role="alert">
              <i className="fa-solid fa-triangle-exclamation" aria-hidden="true"></i>
              <span>{errorMsg}</span>
            </div>
          )}

          {successMsg && (
            <div className="alert alert-success rounded-3 mb-4 d-flex align-items-center gap-2" role="status">
              <i className="fa-solid fa-circle-check" aria-hidden="true"></i>
              <span>{successMsg}</span>
            </div>
          )}

          {loading ? (
            <div className="auth-state">
              <span className="auth-spinner" aria-hidden="true" />
              <p>جارٍ تحميل دليل المستخدمين وتراخيص الأدوات...</p>
            </div>
          ) : data ? (
            <div>

              {/* Stats */}
              <div className="row g-3 mb-4 admin-users-stats-grid">
                {[
                  { label: "إجمالي المستخدمين", value: data.stats.total, icon: "fa-users", color: "var(--brand-primary)" },
                  { label: "الطلاب المتدربون", value: data.stats.students, icon: "fa-user-graduate", color: "var(--brand-action)" },
                  { label: "مديرو الكورسات", value: data.stats.course_admins, icon: "fa-user-gear", color: "#0369a1" },
                  { label: "المشرفون العامون", value: data.stats.supervisors, icon: "fa-crown", color: "#6d28d9" },
                ].map((s, idx) => (
                  <div className="col-6 col-lg-3" key={idx}>
                    <div className="card border-0 shadow-sm p-3 rounded-4 h-100" style={{ backgroundColor: "#ffffff", border: "1px solid var(--border-color)" }}>
                      <div className="d-flex justify-content-between align-items-center mb-1">
                        <span className="text-muted small fw-bold">{s.label}</span>
                        <i className={`fa-solid ${s.icon}`} style={{ color: s.color }}></i>
                      </div>
                      <div className="fs-3 fw-black" style={{ color: s.color }}>{s.value}</div>
                    </div>
                  </div>
                ))}
              </div>

              {/* Filters */}
              <form onSubmit={handleFilterSubmit} className="card border-0 shadow-sm p-3 rounded-4 mb-4 admin-users-toolbar" style={{ backgroundColor: "#ffffff", border: "1px solid var(--border-color)" }}>
                <div className="admin-users-filters">
                  <div className="admin-users-filter-field admin-users-filter-search">
                    <input
                      type="text"
                      className="form-control"
                      placeholder="ابحث بالاسم أو البريد أو الاسم الإنجليزي..."
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                    />
                  </div>
                  <div className="admin-users-filter-field">
                    <select className="form-select" value={roleFilter} onChange={(e) => setRoleFilter(e.target.value)}>
                      <option value="all">كل الأدوار</option>
                      <option value="student">طالب</option>
                      <option value="course_admin">مدير كورس</option>
                      <option value="supervisor">مشرف عام</option>
                    </select>
                  </div>
                  <div className="admin-users-filter-field">
                    <select className="form-select" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
                      <option value="all">كل الحالات</option>
                      <option value="active">نشط</option>
                      <option value="inactive">معطل</option>
                    </select>
                  </div>
                  <div className="admin-users-filter-field">
                    <select className="form-select" value={cadFilter} onChange={(e) => setCadFilter(e.target.value)}>
                      <option value="all">كل التراخيص</option>
                      <option value="autocad">AutoCAD مفعل</option>
                      <option value="sketchup">SketchUp مفعل</option>
                      <option value="maxtree">Maxtree مفعل</option>
                    </select>
                  </div>
                  <div className="admin-users-filter-field admin-users-filter-actions">
                    <button type="submit" className="btn btn-success fw-bold admin-users-filter-submit" style={{ backgroundColor: "var(--brand-action)" }}>
                      <i className="fa-solid fa-magnifying-glass me-1"></i> تصفية
                    </button>
                  </div>
                </div>
              </form>

              {/* Users Table */}
              <div className="card border-0 shadow-sm p-3 p-md-4 rounded-4 admin-users-table-card" style={{ backgroundColor: "#ffffff", border: "1px solid var(--border-color)" }}>
                <div className="table-responsive">
                  <table className="table table-hover align-middle mb-0" style={{ fontSize: "13.5px" }}>
                    <thead className="table-light">
                      <tr>
                        <th>المستخدم</th>
                        <th>الدور</th>
                        <th>الحالة</th>
                        <th>الاشتراكات / الإسناد</th>
                        <th>تراخيص CAD / BIM</th>
                        <th className="text-center">الإجراءات</th>
                      </tr>
                    </thead>
                    <tbody>
                      {data.users.length === 0 ? (
                        <tr>
                          <td colSpan={6} className="text-center py-5 text-muted">
                            لا توجد نتائج مطابقة لمعايير البحث.
                          </td>
                        </tr>
                      ) : (
                        data.users.map((row) => (
                          <tr key={row.uuid}>
                            <td>
                              <div className="fw-bold" style={{ color: "var(--brand-primary)" }}>{row.name}</div>
                              <div className="text-muted small">{row.email}</div>
                              {row.official_english_name && (
                                <div className="text-muted" style={{ fontSize: "11px" }} dir="ltr">{row.official_english_name}</div>
                              )}
                            </td>
                            <td>
                              {row.is_supervisor ? (
                                <span className="badge rounded-pill px-2.5 py-1" style={{ backgroundColor: "#ede9fe", color: "#6d28d9" }}>
                                  مشرف عام
                                </span>
                              ) : row.is_admin ? (
                                <span className="badge rounded-pill px-2.5 py-1" style={{ backgroundColor: "#e0f2fe", color: "#0369a1" }}>
                                  مدير كورس ({row.assigned_courses.length})
                                </span>
                              ) : (
                                <span className="badge bg-light text-dark border rounded-pill px-2.5 py-1">طالب</span>
                              )}
                            </td>
                            <td>
                              <button
                                type="button"
                                onClick={() => handleToggleStatus(row)}
                                className={`btn btn-sm rounded-pill px-3 fw-bold admin-users-status-btn ${row.is_active ? "btn-success-subtle text-success border border-success-subtle" : "btn-danger-subtle text-danger border border-danger-subtle"}`}
                              >
                                {row.is_active ? "نشط" : "معطل"}
                              </button>
                            </td>
                            <td className="small text-muted">
                              <div>دفعات: <strong>{row.round_enrollments_count}</strong> | مباشر: <strong>{row.legacy_courses_count}</strong></div>
                            </td>
                            <td>
                              <div className="d-flex flex-wrap gap-1">
                                {(["autocad", "sketchup", "maxtree"] as const).map((tool) => {
                                  const active = row.licenses[tool]?.is_active;
                                  return (
                                    <button
                                      key={tool}
                                      type="button"
                                      onClick={() => openCadModal(row, tool)}
                                      className={`btn btn-sm px-2 py-0.5 rounded-pill admin-users-license-btn ${active ? "btn-success text-white" : "btn-outline-secondary"}`}
                                      style={{ fontSize: "11px" }}
                                    >
                                      {tool === "autocad" ? "AutoCAD" : tool === "sketchup" ? "SketchUp" : "Maxtree"}
                                    </button>
                                  );
                                })}
                              </div>
                            </td>
                            <td className="text-center">
                              <button
                                type="button"
                                onClick={() => openEditModal(row)}
                                className="btn btn-sm btn-outline-primary rounded-pill px-3 fw-bold admin-users-action-btn"
                              >
                                <i className="fa-solid fa-pen-to-square me-1"></i> تفاصيل وتعديل
                              </button>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>

                {/* Pagination */}
                {data.meta.last_page > 1 && (
                  <div className="d-flex justify-content-between align-items-center mt-4 pt-3 border-top admin-users-pagination">
                    <span className="text-muted small">
                      صفحة {data.meta.current_page} من {data.meta.last_page} (إجمالي {data.meta.total})
                    </span>
                    <div className="d-flex gap-2">
                      <button
                        type="button"
                        disabled={data.meta.current_page <= 1}
                        onClick={() => {
                          const prev = data.meta.current_page - 1;
                          setPage(prev);
                          loadUsers(prev);
                        }}
                        className="btn btn-sm btn-outline-secondary rounded-pill px-3"
                      >
                        السابق
                      </button>
                      <button
                        type="button"
                        disabled={data.meta.current_page >= data.meta.last_page}
                        onClick={() => {
                          const next = data.meta.current_page + 1;
                          setPage(next);
                          loadUsers(next);
                        }}
                        className="btn btn-sm btn-outline-secondary rounded-pill px-3"
                      >
                        التالي
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="card border-0 shadow-sm p-4 text-center rounded-4">
              <Link href="/admin/academy" className="btn btn-outline-success rounded-pill px-4 mx-auto">
                العودة للوحة الإدارة
              </Link>
            </div>
          )}
      </PageShell>

      {/* Edit User & Role/Courses Modal */}
      {editModalOpen && selectedUser && (
        <div className="modal d-block" style={{ backgroundColor: "rgba(0,0,0,0.55)" }} dir="rtl">
          <div className="modal-dialog modal-lg modal-dialog-scrollable">
            <form onSubmit={handleSaveUser} className="modal-content rounded-4 border-0 shadow">
              <div className="modal-header">
                <h5 className="modal-title fw-bold">إدارة المستخدم: {selectedUser.name}</h5>
                <button type="button" className="btn-close m-0" onClick={() => setEditModalOpen(false)}></button>
              </div>
              <div className="modal-body">
                <div className="row g-3 mb-3">
                  <div className="col-md-6">
                    <label className="form-label small fw-bold">الاسم الكامل *</label>
                    <input type="text" required className="form-control" value={editForm.name} onChange={(e) => setEditForm({ ...editForm, name: e.target.value })} />
                  </div>
                  <div className="col-md-6">
                    <label className="form-label small fw-bold">البريد الإلكتروني *</label>
                    <input type="email" required className="form-control" value={editForm.email} onChange={(e) => setEditForm({ ...editForm, email: e.target.value })} />
                  </div>
                  <div className="col-md-6">
                    <label className="form-label small fw-bold">الاسم الإنجليزي الرسمي</label>
                    <input type="text" dir="ltr" className="form-control" value={editForm.official_english_name} onChange={(e) => setEditForm({ ...editForm, official_english_name: e.target.value })} />
                  </div>
                  <div className="col-md-6 d-flex align-items-end gap-4">
                    <div className="form-check form-switch">
                      <input className="form-check-input" type="checkbox" id="userActiveSwitch" checked={editForm.is_active} onChange={(e) => setEditForm({ ...editForm, is_active: e.target.checked })} />
                      <label className="form-check-label small fw-bold" htmlFor="userActiveSwitch">حساب نشط</label>
                    </div>
                    <div className="form-check form-switch">
                      <input className="form-check-input" type="checkbox" id="userAdminSwitch" checked={editForm.is_admin} onChange={(e) => setEditForm({ ...editForm, is_admin: e.target.checked })} />
                    </div>
                    <div className="form-check form-switch mb-2">
                      <input className="form-check-input" type="checkbox" id="userToolsSwitch" disabled={!editForm.is_admin} checked={editForm.can_manage_tools} onChange={(e) => setEditForm({ ...editForm, can_manage_tools: e.target.checked })} />
                      <label className="form-check-label small fw-bold" htmlFor="userToolsSwitch">صلاحية إدارة الأدوات الهندسية</label>
                      <label className="form-check-label small fw-bold" htmlFor="userAdminSwitch">صلاحية إدارية (Admin)</label>
                    </div>
                  </div>
                </div>

                {/* Legacy Course Enrollments */}
                <div className="mb-3 p-3 rounded-3 bg-light border">
                  <div className="fw-bold small mb-2">الاشتراكات المباشرة في الكورسات (course_user)</div>
                  <div className="row g-2">
                    {data?.courses.map((c) => (
                      <div className="col-md-6" key={c.uuid}>
                        <label className="d-flex align-items-center gap-2 small">
                          <input
                            type="checkbox"
                            checked={legacyCourseUuids.includes(c.uuid)}
                            onChange={() => toggleCourseInList(legacyCourseUuids, setLegacyCourseUuids, c.uuid)}
                          />
                          <span>{c.title}</span>
                        </label>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Course Admin Assignments */}
                {editForm.is_admin && (
                  <div className="p-3 rounded-3 border" style={{ backgroundColor: "#f0f9ff" }}>
                    <div className="fw-bold small mb-1 text-primary">إسناد إدارة الكورسات</div>
                    <p className="text-muted mb-2" style={{ fontSize: "12px" }}>
                      اترك الكل غير محدد إذا كان المستخدم مشرفاً عاماً، أو حدد كورسات معينة لتقييد صلاحيته بمدير كورس.
                    </p>
                    <div className="row g-2">
                      {data?.courses.map((c) => (
                        <div className="col-md-6" key={c.uuid}>
                          <label className="d-flex align-items-center gap-2 small">
                            <input
                              type="checkbox"
                              checked={assignedCourseUuids.includes(c.uuid)}
                              onChange={() => toggleCourseInList(assignedCourseUuids, setAssignedCourseUuids, c.uuid)}
                            />
                            <span>{c.title}</span>
                          </label>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-light rounded-pill px-4" onClick={() => setEditModalOpen(false)}>إلغاء</button>
                <button type="submit" disabled={savingUser} className="btn btn-success rounded-pill px-4 fw-bold" style={{ backgroundColor: "var(--brand-action)" }}>
                  {savingUser ? "جاري الحفظ..." : "حفظ التغييرات"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* CAD / BIM License Modal */}
      {cadModalUser && (
        <div className="modal d-block" style={{ backgroundColor: "rgba(0,0,0,0.55)" }} dir="rtl">
          <div className="modal-dialog">
            <form onSubmit={handleSaveCad} className="modal-content rounded-4 border-0 shadow">
              <div className="modal-header">
                <h5 className="modal-title fw-bold">تراخيص CAD / BIM — {cadModalUser.name}</h5>
                <button type="button" className="btn-close m-0" onClick={() => setCadModalUser(null)}></button>
              </div>
              <div className="modal-body">
                <div className="btn-group w-100 mb-3" dir="ltr">
                  {(["autocad", "sketchup", "maxtree"] as const).map((t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => switchCadTab(t)}
                      className={`btn btn-sm fw-bold ${cadTab === t ? "btn-success" : "btn-outline-secondary"}`}
                    >
                      {t === "autocad" ? "AutoCAD" : t === "sketchup" ? "SketchUp" : "Maxtree"}
                    </button>
                  ))}
                </div>

                <div className="form-check form-switch mb-3">
                  <input className="form-check-input" type="checkbox" id="cadActiveSwitch" checked={cadForm.is_active} onChange={(e) => setCadForm({ ...cadForm, is_active: e.target.checked })} />
                  <label className="form-check-label fw-bold small" htmlFor="cadActiveSwitch">تفعيل الترخيص</label>
                </div>

                <div className="mb-3">
                  <label className="form-label small fw-bold">تاريخ الانتهاء (اختياري)</label>
                  <input type="datetime-local" dir="ltr" className="form-control" value={cadForm.expires_at} onChange={(e) => setCadForm({ ...cadForm, expires_at: e.target.value })} />
                </div>

                <div className="mb-2">
                  <label className="form-label small fw-bold">ملاحظات إدارية</label>
                  <textarea className="form-control" rows={3} value={cadForm.notes} onChange={(e) => setCadForm({ ...cadForm, notes: e.target.value })} />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-light rounded-pill px-4" onClick={() => setCadModalUser(null)}>إلغاء</button>
                <button type="submit" disabled={savingCad} className="btn btn-success rounded-pill px-4 fw-bold" style={{ backgroundColor: "var(--brand-action)" }}>
                  {savingCad ? "جاري الحفظ..." : "حفظ الترخيص"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <Footer />
    </main>
  );
}
