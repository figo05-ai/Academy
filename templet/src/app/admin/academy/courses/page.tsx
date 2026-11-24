"use client";

import { useEffect, useState, useMemo } from "react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { apiRequest } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import AdminNavigation from "@/components/admin/AdminNavigation";

interface CourseItem {
  uuid: string;
  title: string;
  description?: string;
  price: number;
  image_url?: string | null;
  certificate_template?: string;
  rounds_count: number;
  active_rounds_count: number;
  draft_rounds_count: number;
  closed_rounds_count: number;
  archived_rounds_count: number;
  legacy_students_count: number;
  round_students_count: number;
  total_students_count: number;
  sessions_count: number;
  assigned_admins: { uuid: string; name: string; email: string }[];
  can_delete: boolean;
  delete_block_reasons: string[];
  created_at: string;
}

interface CatalogComparisonItem {
  id: string;
  title: string;
  title_en: string;
  category: string;
  catalog_source: string;
  description: string;
  image_path: string;
  suggested_price: number;
  exists_in_database: boolean;
  existing_course_uuid?: string;
}

interface CourseSession {
  id: number;
  order_number: number;
  category_name?: string;
  title: string;
  description?: string;
  drive_link?: string;
  facebook_group_link?: string;
}

export default function AdminCoursesPage() {
  const router = useRouter();
  const { user, loading: authLoading } = useAuth();
  const [courses, setCourses] = useState<CourseItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // Search, filter, and sort state
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [sortBy, setSortBy] = useState("latest");

  // Catalog comparison state
  const [catalogItems, setCatalogItems] = useState<CatalogComparisonItem[]>([]);
  const [loadingCatalog, setLoadingCatalog] = useState(false);
  const [showCatalogDrawer, setShowCatalogDrawer] = useState(false);
  const [importingId, setImportingId] = useState<string | null>(null);

  // Modals state
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [showSessionsModal, setShowSessionsModal] = useState(false);
  const [showAdminsModal, setShowAdminsModal] = useState(false);

  // Current selected course for editing / deleting / sessions
  const [selectedCourse, setSelectedCourse] = useState<CourseItem | null>(null);
  const [sessions, setSessions] = useState<CourseSession[]>([]);
  const [loadingSessions, setLoadingSessions] = useState(false);

  // Create form state
  const [createForm, setCreateForm] = useState({
    title: "",
    description: "",
    price: "",
    certificate_template: "default",
  });
  const [createImageFile, setCreateImageFile] = useState<File | null>(null);
  const [submittingCreate, setSubmittingCreate] = useState(false);

  // Edit form state
  const [editForm, setEditForm] = useState({
    title: "",
    description: "",
    price: "",
    certificate_template: "default",
  });
  const [editImageFile, setEditImageFile] = useState<File | null>(null);
  const [submittingEdit, setSubmittingEdit] = useState(false);

  // New Session form state
  const [newSessionForm, setNewSessionForm] = useState({
    title: "",
    category_name: "المحاضرات",
    description: "",
    drive_link: "",
    facebook_group_link: "",
  });
  const [submittingSession, setSubmittingSession] = useState(false);

  // Course Admins management state
  const [candidateAdmins, setCandidateAdmins] = useState<{ uuid: string; name: string; email: string }[]>([]);
  const [selectedAdminUuid, setSelectedAdminUuid] = useState("");
  const [submittingAdminAssign, setSubmittingAdminAssign] = useState(false);

  const isSupervisor = Boolean(user?.is_supervisor ?? true);

  // Load courses from backend
  const loadCourses = async () => {
    setLoading(true);
    setErrorMsg(null);
    const queryParams = new URLSearchParams();
    if (searchQuery) queryParams.set("search", searchQuery);
    if (statusFilter !== "all") queryParams.set("round_status", statusFilter);
    if (sortBy) queryParams.set("sort_by", sortBy);

    const res = await apiRequest<{ data: CourseItem[] }>(`/v1/admin/courses?${queryParams.toString()}`);
    if (res.ok && res.data) {
      setCourses(res.data.data || (res.data as any) || []);
    } else {
      if (res.status === 401) {
        router.push("/signin?redirect=/admin/academy/courses");
        return;
      }
      setErrorMsg(res.message || "تعذر تحميل قائمة الكورسات.");
    }
    setLoading(false);
  };

  // Load catalog comparison data
  const loadCatalogComparison = async () => {
    setLoadingCatalog(true);
    const res = await apiRequest<{ comparison: CatalogComparisonItem[] }>("/v1/admin/courses/catalog-compare");
    if (res.ok && res.data?.comparison) {
      setCatalogItems(res.data.comparison);
    }
    setLoadingCatalog(false);
  };

  useEffect(() => {
    if (!authLoading) {
      if (!user) {
        router.push("/signin?redirect=/admin/academy/courses");
      } else if (!user.is_admin) {
        setErrorMsg("عفواً، لا تملك صلاحية المشرف للوصول إلى إدارة الكورسات (403 Forbidden).");
        setLoading(false);
      } else {
        loadCourses();
        loadCatalogComparison();
      }
    }
  }, [user, authLoading, statusFilter, sortBy]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    loadCourses();
  };

  // Handle Course Creation
  const handleCreateCourse = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!createForm.title.trim() || !createForm.description.trim() || !createForm.price) {
      alert("يرجى إكمال جميع الحقول الإلزامية.");
      return;
    }

    setSubmittingCreate(true);
    const formData = new FormData();
    formData.append("title", createForm.title.trim());
    formData.append("description", createForm.description.trim());
    formData.append("price", createForm.price);
    formData.append("certificate_template", createForm.certificate_template || "default");
    if (createImageFile) {
      formData.append("image", createImageFile);
    }

    const res = await apiRequest("/v1/admin/courses", {
      method: "POST",
      body: formData,
    });

    if (res.ok) {
      setSuccessMsg("تم إنشاء الدورة التدريبية بنجاح وحفظها في قاعدة البيانات.");
      setShowCreateModal(false);
      setCreateForm({ title: "", description: "", price: "", certificate_template: "default" });
      setCreateImageFile(null);
      loadCourses();
      loadCatalogComparison();
    } else {
      alert(res.message || "فشل إنشاء الدورة التدريبية.");
    }
    setSubmittingCreate(false);
  };

  // Handle Quick Import from Official Catalog
  const handleImportCatalogCourse = async (item: CatalogComparisonItem) => {
    if (!confirm(`هل أنت متأكد من استيراد كورس "${item.title}" إلى قاعدة بيانات الأكاديمية؟`)) {
      return;
    }

    setImportingId(item.id);
    const formData = new FormData();
    formData.append("title", item.title);
    formData.append("description", item.description);
    formData.append("price", item.suggested_price.toString());
    formData.append("certificate_template", "default");

    const res = await apiRequest("/v1/admin/courses", {
      method: "POST",
      body: formData,
    });

    if (res.ok) {
      setSuccessMsg(`تم استيراد كورس "${item.title}" بنجاح إلى قاعدة البيانات.`);
      loadCourses();
      loadCatalogComparison();
    } else {
      alert(res.message || "فشل استيراد الكورس.");
    }
    setImportingId(null);
  };

  // Open Edit Modal
  const openEditModal = (course: CourseItem) => {
    setSelectedCourse(course);
    setEditForm({
      title: course.title,
      description: course.description || "",
      price: course.price.toString(),
      certificate_template: course.certificate_template || "default",
    });
    setEditImageFile(null);
    setShowEditModal(true);
  };

  // Handle Edit Submit
  const handleEditCourse = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCourse) return;

    setSubmittingEdit(true);
    const formData = new FormData();
    formData.append("_method", "PUT");
    formData.append("title", editForm.title.trim());
    formData.append("description", editForm.description.trim());
    formData.append("price", editForm.price);
    formData.append("certificate_template", editForm.certificate_template || "default");
    if (editImageFile) {
      formData.append("image", editImageFile);
    }

    const res = await apiRequest(`/v1/admin/courses/${selectedCourse.uuid}`, {
      method: "POST", // using POST with _method PUT for multipart compatibility
      body: formData,
    });

    if (res.ok) {
      setSuccessMsg("تم تحديث بيانات الدورة التدريبية بنجاح.");
      setShowEditModal(false);
      loadCourses();
    } else {
      alert(res.message || "فشل تحديث الدورة.");
    }
    setSubmittingEdit(false);
  };

  // Handle Course Deletion
  const handleDeleteCourse = async () => {
    if (!selectedCourse) return;
    if (!selectedCourse.can_delete) {
      alert("لا يمكن حذف هذه الدورة لوجود ارتباطات تشغيلية مسجلة.");
      return;
    }

    const res = await apiRequest(`/v1/admin/courses/${selectedCourse.uuid}`, {
      method: "DELETE",
    });

    if (res.ok) {
      setSuccessMsg("تم حذف الدورة التدريبية بنجاح.");
      setShowDeleteModal(false);
      setSelectedCourse(null);
      loadCourses();
      loadCatalogComparison();
    } else {
      alert(res.message || "فشل حذف الدورة.");
    }
  };

  // Open Sessions Modal
  const openSessionsModal = async (course: CourseItem) => {
    setSelectedCourse(course);
    setShowSessionsModal(true);
    setLoadingSessions(true);
    const res = await apiRequest<{ sessions: CourseSession[] }>(`/v1/admin/courses/${course.uuid}/sessions`);
    if (res.ok && res.data?.sessions) {
      setSessions(res.data.sessions);
    } else {
      setSessions([]);
    }
    setLoadingSessions(false);
  };

  // Handle Add Session
  const handleAddSession = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCourse || !newSessionForm.title.trim()) return;

    setSubmittingSession(true);
    const res = await apiRequest<{ session: CourseSession }>(`/v1/admin/courses/${selectedCourse.uuid}/sessions`, {
      method: "POST",
      body: JSON.stringify(newSessionForm),
    });

    if (res.ok && res.data?.session) {
      setSessions((prev) => [...prev, res.data!.session]);
      setNewSessionForm({ title: "", category_name: "المحاضرات", description: "", drive_link: "", facebook_group_link: "" });
      loadCourses();
    } else {
      alert(res.message || "فشل إضافة المحاضرة.");
    }
    setSubmittingSession(false);
  };

  // Handle Delete Session
  const handleDeleteSession = async (sessionId: number) => {
    if (!selectedCourse || !confirm("هل أنت متأكد من حذف هذه المحاضرة؟")) return;

    const res = await apiRequest(`/v1/admin/courses/${selectedCourse.uuid}/sessions/${sessionId}`, {
      method: "DELETE",
    });

    if (res.ok) {
      setSessions((prev) => prev.filter((s) => s.id !== sessionId));
      loadCourses();
    } else {
      alert(res.message || "فشل حذف المحاضرة.");
    }
  };

  // Open Admins Modal
  const openAdminsModal = async (course: CourseItem) => {
    setSelectedCourse(course);
    setShowAdminsModal(true);
    const res = await apiRequest<{ candidate_admins: any[] }>(`/v1/admin/courses/${course.uuid}/details`);
    if (res.ok && res.data?.candidate_admins) {
      setCandidateAdmins(res.data.candidate_admins);
    }
  };

  // Handle Assign Admin
  const handleAssignAdmin = async () => {
    if (!selectedCourse || !selectedAdminUuid) return;
    setSubmittingAdminAssign(true);

    const res = await apiRequest(`/v1/admin/courses/${selectedCourse.uuid}/admins`, {
      method: "POST",
      body: JSON.stringify({ user_uuid: selectedAdminUuid }),
    });

    if (res.ok) {
      setSuccessMsg("تم تعيين مدير الدورة التدريبية بنجاح.");
      setSelectedAdminUuid("");
      loadCourses();
      setShowAdminsModal(false);
    } else {
      alert(res.message || "فشل تعيين مدير الكورس.");
    }
    setSubmittingAdminAssign(false);
  };

  // Handle Remove Admin
  const handleRemoveAdmin = async (adminUuid: string) => {
    if (!selectedCourse || !confirm("هل أنت متأكد من إلغاء تعيين هذا المشرف من الكورس؟")) return;

    const res = await apiRequest(`/v1/admin/courses/${selectedCourse.uuid}/admins/${adminUuid}`, {
      method: "DELETE",
    });

    if (res.ok) {
      setSuccessMsg("تم إلغاء تعيين المشرف بنجاح.");
      loadCourses();
      setShowAdminsModal(false);
    } else {
      alert(res.message || "فشل إلغاء تعيين المشرف.");
    }
  };

  return (
    <main className="main-wrapper" dir="rtl">
      <Header />

      <section className="section_padding" style={{ backgroundColor: "var(--bg-page)", minHeight: "85vh" }}>
        <div className="container">
          {/* Navigation Bar */}
          <AdminNavigation
            currentSection="courses"
            breadcrumbs={[{ label: "إدارة الكورسات والمحتوى" }]}
          />

          {/* Alert Messages */}
          {successMsg && (
            <div className="alert alert-success alert-dismissible fade show rounded-4 p-3 mb-4 shadow-sm" role="alert">
              <i className="fa-solid fa-circle-check me-2"></i>
              {successMsg}
              <button type="button" className="btn-close" onClick={() => setSuccessMsg(null)} aria-label="Close"></button>
            </div>
          )}

          {errorMsg && (
            <div className="alert alert-danger alert-dismissible fade show rounded-4 p-3 mb-4 shadow-sm" role="alert">
              <i className="fa-solid fa-triangle-exclamation me-2"></i>
              {errorMsg}
              <button type="button" className="btn-close" onClick={() => setErrorMsg(null)} aria-label="Close"></button>
            </div>
          )}

          {/* Action Header Banner */}
          <div
            className="card border-0 shadow-sm p-4 p-md-5 rounded-4 mb-4"
            style={{
              backgroundColor: "#ffffff",
              border: "1px solid var(--border-color)",
              borderRadius: "24px",
            }}
          >
            <div className="d-flex flex-column flex-md-row justify-content-between align-items-md-center gap-3">
              <div>
                <span
                  className="d-inline-flex align-items-center gap-2 px-3 py-1 rounded-pill fw-bold mb-2"
                  style={{
                    backgroundColor: "var(--bg-alt)",
                    color: "var(--brand-action)",
                    fontSize: "12px",
                    border: "1px solid var(--accent-mint)",
                  }}
                >
                  <i className="fa-solid fa-book-open-reader"></i>
                  منظومة الكتالوج وإدارة الكورسات
                </span>
                <h1 className="fw-black mb-1" style={{ color: "var(--brand-primary)", fontSize: "1.9rem" }}>
                  إدارة الدورات التدريبية المعتمدة
                </h1>
                <p className="text-muted small mb-0">
                  إدارة المحتوى التدريبي، المحاضرات، أسعار الدورات، المشرفين المعينين، والتحكم بالدفعات المرتبطة.
                </p>
              </div>

              <div className="d-flex align-items-center gap-2 flex-wrap">
                <button
                  type="button"
                  onClick={() => setShowCatalogDrawer(!showCatalogDrawer)}
                  className="btn btn-outline-success rounded-pill px-3.5 py-2 fw-bold text-nowrap d-flex align-items-center gap-2 shadow-sm"
                  style={{ fontSize: "13.5px" }}
                >
                  <i className="fa-solid fa-layer-group text-success"></i>
                  كتالوج الكورسات المعتمدة
                  {catalogItems.filter((c) => !c.exists_in_database).length > 0 && (
                    <span className="badge bg-danger rounded-pill ms-1">
                      {catalogItems.filter((c) => !c.exists_in_database).length} متبقي
                    </span>
                  )}
                </button>

                {isSupervisor && (
                  <button
                    type="button"
                    onClick={() => setShowCreateModal(true)}
                    className="btn_1 rounded-pill px-4 py-2 fw-bold text-nowrap d-flex align-items-center gap-2 shadow-sm"
                    style={{ backgroundColor: "var(--brand-action)", fontSize: "13.5px" }}
                  >
                    <i className="fa-solid fa-plus"></i>
                    إضافة كورس جديد
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Official Catalog Drawer (Owner-Approved Comparison) */}
          {showCatalogDrawer && (
            <div
              className="card border-0 shadow-sm p-4 rounded-4 mb-4"
              style={{
                backgroundColor: "#f8faf9",
                border: "2px dashed var(--accent-emerald)",
                borderRadius: "20px",
              }}
            >
              <div className="d-flex justify-content-between align-items-center mb-3">
                <div>
                  <h4 className="fw-bold mb-1 d-flex align-items-center gap-2" style={{ color: "var(--brand-primary)" }}>
                    <i className="fa-solid fa-certificate text-success"></i>
                    الكورسات المعتمدة بكتالوج الشركة (صفحات 7، 8، 9)
                  </h4>
                  <p className="text-muted small mb-0">
                    مقارنة الكورسات الموثقة في كتالوج الأكاديمية مع السجلات الفعلية في قاعدة بيانات MySQL.
                  </p>
                </div>
                <button
                  type="button"
                  className="btn btn-sm btn-light rounded-circle"
                  onClick={() => setShowCatalogDrawer(false)}
                >
                  <i className="fa-solid fa-xmark"></i>
                </button>
              </div>

              {loadingCatalog ? (
                <div className="text-center py-4">
                  <div className="spinner-border text-success" role="status"></div>
                </div>
              ) : (
                <div className="row g-3">
                  {catalogItems.map((item) => (
                    <div key={item.id} className="col-md-6 col-lg-4">
                      <div
                        className="card border-0 p-3 rounded-4 h-100 shadow-sm d-flex flex-column justify-content-between"
                        style={{
                          backgroundColor: "#ffffff",
                          border: item.exists_in_database ? "1px solid #10b981" : "1px solid var(--border-color)",
                        }}
                      >
                        <div>
                          <div className="d-flex justify-content-between align-items-start mb-2">
                            <span className="badge bg-light text-muted border px-2 py-1 rounded-2" style={{ fontSize: "11px" }}>
                              {item.catalog_source}
                            </span>
                            {item.exists_in_database ? (
                              <span className="badge bg-success-subtle text-success border border-success-subtle px-2 py-1 rounded-pill">
                                <i className="fa-solid fa-check-circle me-1"></i> مسجل بقاعدة البيانات
                              </span>
                            ) : (
                              <span className="badge bg-warning-subtle text-warning-emphasis border border-warning px-2 py-1 rounded-pill">
                                <i className="fa-solid fa-clock me-1"></i> غير مدرج بقاعدة البيانات
                              </span>
                            )}
                          </div>

                          <h5 className="fw-bold mb-1" style={{ color: "var(--brand-primary)", fontSize: "1.05rem" }}>
                            {item.title}
                          </h5>
                          <div className="text-muted small mb-2" dir="ltr" style={{ fontSize: "12px" }}>
                            {item.title_en}
                          </div>
                          <p className="text-muted small mb-3 text-truncate-2" style={{ fontSize: "12.5px" }}>
                            {item.description}
                          </p>
                        </div>

                        <div className="d-flex justify-content-between align-items-center pt-2 border-top mt-2">
                          <span className="fw-bold text-dark" style={{ fontSize: "13px" }}>
                            السعر المقترح: {item.suggested_price} ج.م
                          </span>

                          {!item.exists_in_database && isSupervisor && (
                            <button
                              type="button"
                              onClick={() => handleImportCatalogCourse(item)}
                              disabled={importingId === item.id}
                              className="btn btn-sm btn-success rounded-pill px-3 py-1 fw-bold"
                              style={{ fontSize: "12px", backgroundColor: "var(--brand-action)" }}
                            >
                              {importingId === item.id ? (
                                <>
                                  <span className="spinner-border spinner-border-sm me-1" role="status"></span>
                                  جاري الاستيراد...
                                </>
                              ) : (
                                <>
                                  <i className="fa-solid fa-file-import me-1"></i>
                                  استيراد لـ MySQL
                                </>
                              )}
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Search, Filter & Sort Controls */}
          <div
            className="card border-0 shadow-sm p-3 p-md-4 rounded-4 mb-4"
            style={{
              backgroundColor: "#ffffff",
              border: "1px solid var(--border-color)",
            }}
          >
            <form onSubmit={handleSearchSubmit} className="row g-3 align-items-center">
              {/* Search Bar */}
              <div className="col-12 col-md-5">
                <div className="input-group">
                  <span className="input-group-text bg-light border-end-0 rounded-start-pill ps-3">
                    <i className="fa-solid fa-magnifying-glass text-muted"></i>
                  </span>
                  <input
                    type="text"
                    className="form-control bg-light border-start-0 border-end-0 py-2.5"
                    placeholder="ابحث باسم الكورس أو الوصف..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                  />
                  <button type="submit" className="btn btn-success rounded-end-pill px-3 fw-bold" style={{ backgroundColor: "var(--brand-action)" }}>
                    بحث
                  </button>
                </div>
              </div>

              {/* Status Filter */}
              <div className="col-6 col-md-3">
                <select
                  className="form-select py-2.5 rounded-pill bg-light"
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                >
                  <option value="all">كل الحالات للدفعات</option>
                  <option value="active">يحتوي على دفعات نشطة</option>
                  <option value="draft">يحتوي على دفعات مسودة</option>
                  <option value="closed">يحتوي على دفعات مغلقة</option>
                  <option value="no_rounds">بدون دفعات مسجلة</option>
                </select>
              </div>

              {/* Sorting */}
              <div className="col-6 col-md-4">
                <select
                  className="form-select py-2.5 rounded-pill bg-light"
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value)}
                >
                  <option value="latest">الأحدث أولاً</option>
                  <option value="oldest">الأقدم أولاً</option>
                  <option value="title_asc">الاسم (أ - ي)</option>
                  <option value="title_desc">الاسم (ي - أ)</option>
                  <option value="price_desc">السعر (الأعلى أولاً)</option>
                  <option value="price_asc">السعر (الأقل أولاً)</option>
                </select>
              </div>
            </form>
          </div>

          {/* Courses List */}
          {loading ? (
            <div className="card border-0 shadow-sm p-5 text-center rounded-4 mx-auto" style={{ maxWidth: "600px" }}>
              <div className="spinner-border text-success mx-auto mb-3" role="status"></div>
              <p className="text-muted small">جاري تحميل قائمة الكورسات من MySQL...</p>
            </div>
          ) : courses.length === 0 ? (
            <div className="card border-0 shadow-sm p-5 text-center rounded-4 mx-auto" style={{ maxWidth: "600px" }}>
              <i className="fa-solid fa-folder-open text-muted fs-1 mb-3"></i>
              <h4 className="fw-bold mb-2">لا توجد كورسات مطابقة</h4>
              <p className="text-muted small mb-4">لم يتم العثور على كورسات تطابق معايير البحث أو التصفية المحددة.</p>
              {isSupervisor && (
                <button
                  type="button"
                  onClick={() => setShowCreateModal(true)}
                  className="btn_1 mx-auto"
                  style={{ backgroundColor: "var(--brand-action)" }}
                >
                  إضافة كورس جديد
                </button>
              )}
            </div>
          ) : (
            <div className="row g-4">
              {courses.map((course) => (
                <div key={course.uuid} className="col-md-6 col-lg-4">
                  <div
                    className="card border-0 shadow-sm rounded-4 h-100 d-flex flex-column justify-content-between overflow-hidden"
                    style={{
                      backgroundColor: "#ffffff",
                      border: "1px solid var(--border-color)",
                      borderRadius: "20px",
                    }}
                  >
                    {/* Course Card Thumbnail & Badges */}
                    <div className="position-relative" style={{ height: "180px", backgroundColor: "#e2e8e5" }}>
                      {course.image_url ? (
                        <img
                          src={course.image_url}
                          alt={course.title}
                          className="w-100 h-100 object-fit-cover"
                          onError={(e) => {
                            (e.target as HTMLElement).style.display = "none";
                          }}
                        />
                      ) : (
                        <div className="w-100 h-100 d-flex align-items-center justify-content-center text-muted">
                          <i className="fa-solid fa-book-open fs-1"></i>
                        </div>
                      )}

                      {/* Price Badge */}
                      <span
                        className="badge position-absolute top-0 end-0 m-3 px-3 py-1.5 rounded-pill fw-bold shadow-sm"
                        style={{ backgroundColor: "rgba(24, 56, 48, 0.9)", color: "#ffffff", fontSize: "13px" }}
                      >
                        {course.price > 0 ? `${course.price} ج.م` : "مجاني"}
                      </span>

                      {/* Sessions Count Badge */}
                      <span
                        className="badge position-absolute bottom-0 start-0 m-3 px-2.5 py-1 rounded-pill shadow-sm"
                        style={{ backgroundColor: "rgba(255, 255, 255, 0.92)", color: "var(--brand-primary)", fontSize: "11px" }}
                      >
                        <i className="fa-solid fa-video text-success me-1"></i>
                        {course.sessions_count} محاضرات مسجلة
                      </span>
                    </div>

                    {/* Course Details */}
                    <div className="p-4 flex-grow-1 d-flex flex-column justify-content-between">
                      <div>
                        {/* Rounds & Students Chips */}
                        <div className="d-flex flex-wrap gap-1.5 mb-2.5">
                          <span className="badge bg-light text-muted border px-2 py-1 rounded-2" style={{ fontSize: "11px" }}>
                            {course.rounds_count} دفعة
                          </span>
                          {course.active_rounds_count > 0 && (
                            <span className="badge bg-success-subtle text-success border border-success-subtle px-2 py-1 rounded-2" style={{ fontSize: "11px" }}>
                              {course.active_rounds_count} جارية
                            </span>
                          )}
                          {course.draft_rounds_count > 0 && (
                            <span className="badge bg-warning-subtle text-warning-emphasis border border-warning px-2 py-1 rounded-2" style={{ fontSize: "11px" }}>
                              {course.draft_rounds_count} حجز مسبق
                            </span>
                          )}
                          <span className="badge bg-info-subtle text-info-emphasis border border-info px-2 py-1 rounded-2" style={{ fontSize: "11px" }}>
                            {course.total_students_count} متدرب
                          </span>
                        </div>

                        <h4 className="fw-bold mb-2" style={{ color: "var(--brand-primary)", fontSize: "1.2rem" }}>
                          {course.title}
                        </h4>
                        <p className="text-muted small mb-3 text-truncate-3" style={{ fontSize: "13px", lineHeight: "1.6" }}>
                          {course.description || "برنامج تدريبي متخصص من أكاديمية المكتب الفني لأعمال اللاندسكيب."}
                        </p>

                        {/* Assigned Admins */}
                        {course.assigned_admins.length > 0 && (
                          <div className="mb-3 p-2 rounded-3 bg-light" style={{ fontSize: "11.5px" }}>
                            <span className="text-muted fw-bold d-block mb-1">
                              <i className="fa-solid fa-user-shield me-1 text-success"></i> المشرفون:
                            </span>
                            <div className="d-flex flex-wrap gap-1">
                              {course.assigned_admins.map((adm) => (
                                <span key={adm.uuid} className="badge bg-white text-dark border px-2 py-0.5 rounded-pill">
                                  {adm.name}
                                </span>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>

                      {/* Action Links & Buttons */}
                      <div className="pt-3 border-top mt-3">
                        <div className="d-grid gap-2">
                          {/* Manage Rounds Link */}
                          <Link
                            href={`/admin/academy/courses/${course.uuid}/rounds`}
                            className="btn btn-sm btn-success rounded-pill py-2 fw-bold d-flex align-items-center justify-content-center gap-1.5 shadow-sm"
                            style={{ backgroundColor: "var(--brand-action)", fontSize: "13px" }}
                          >
                            <i className="fa-solid fa-layer-group"></i>
                            إدارة الدفعات والروابط ({course.rounds_count})
                          </Link>

                          {/* Action Buttons Toolbar */}
                          <div className="d-flex gap-1.5 justify-content-between">
                            <button
                              type="button"
                              onClick={() => openSessionsModal(course)}
                              className="btn btn-sm btn-light border rounded-pill flex-grow-1 py-1.5"
                              style={{ fontSize: "12px" }}
                              title="المحاضرات والمحتوى"
                            >
                              <i className="fa-solid fa-clapperboard me-1 text-muted"></i>
                              المحاضرات ({course.sessions_count})
                            </button>

                            <Link
                              href={`/admin/academy/courses/${course.uuid}/certificate-templates`}
                              className="btn btn-sm btn-light border rounded-pill flex-grow-1 py-1.5 text-center text-decoration-none"
                              style={{ fontSize: "12px" }}
                              title="قوالب الشهادات"
                            >
                              <i className="fa-solid fa-certificate me-1 text-warning"></i>
                              الشهادات
                            </Link>

                            <button
                              type="button"
                              onClick={() => openEditModal(course)}
                              className="btn btn-sm btn-light border rounded-pill px-2.5 py-1.5"
                              title="تعديل بيانات الكورس"
                            >
                              <i className="fa-solid fa-pen-to-square text-primary"></i>
                            </button>

                            {isSupervisor && (
                              <button
                                type="button"
                                onClick={() => openAdminsModal(course)}
                                className="btn btn-sm btn-light border rounded-pill px-2.5 py-1.5"
                                title="تعيين مديري الكورس"
                              >
                                <i className="fa-solid fa-user-plus text-info"></i>
                              </button>
                            )}

                            {isSupervisor && (
                              <button
                                type="button"
                                onClick={() => {
                                  setSelectedCourse(course);
                                  setShowDeleteModal(true);
                                }}
                                className={`btn btn-sm rounded-pill px-2.5 py-1.5 ${
                                  course.can_delete ? "btn-outline-danger" : "btn-light text-muted border"
                                }`}
                                title={course.can_delete ? "حذف الكورس" : "الكورس محمي لوجود ارتباطات"}
                              >
                                <i className="fa-solid fa-trash-can"></i>
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* CREATE COURSE MODAL */}
      {showCreateModal && (
        <div className="modal show d-block" tabIndex={-1} style={{ backgroundColor: "rgba(0,0,0,0.5)" }}>
          <div className="modal-dialog modal-dialog-centered modal-lg">
            <div className="modal-content rounded-4 border-0 p-4 shadow">
              <div className="modal-header border-0 pb-0">
                <h4 className="modal-title fw-bold" style={{ color: "var(--brand-primary)" }}>
                  <i className="fa-solid fa-plus-circle text-success me-2"></i>
                  إضافة دورة تدريبية جديدة
                </h4>
                <button type="button" className="btn-close" onClick={() => setShowCreateModal(false)}></button>
              </div>

              <form onSubmit={handleCreateCourse}>
                <div className="modal-body py-3">
                  <div className="mb-3">
                    <label className="form-label fw-bold small">عنوان الكورس <span className="text-danger">*</span></label>
                    <input
                      type="text"
                      className="form-control rounded-3 py-2"
                      placeholder="مثال: دبلومة التصميم التنفيذي المتكامل"
                      required
                      value={createForm.title}
                      onChange={(e) => setCreateForm({ ...createForm, title: e.target.value })}
                    />
                  </div>

                  <div className="mb-3">
                    <label className="form-label fw-bold small">الوصف التفصيلي للكورس <span className="text-danger">*</span></label>
                    <textarea
                      className="form-control rounded-3 py-2"
                      rows={4}
                      placeholder="اكتب المحاور والموضوعات والمخرجات المستهدفة للمتدرب..."
                      required
                      value={createForm.description}
                      onChange={(e) => setCreateForm({ ...createForm, description: e.target.value })}
                    ></textarea>
                  </div>

                  <div className="row g-3 mb-3">
                    <div className="col-md-6">
                      <label className="form-label fw-bold small">السعر بالجنيه (EGP) <span className="text-danger">*</span></label>
                      <input
                        type="number"
                        min="0"
                        step="0.01"
                        className="form-control rounded-3 py-2"
                        placeholder="3500"
                        required
                        value={createForm.price}
                        onChange={(e) => setCreateForm({ ...createForm, price: e.target.value })}
                      />
                    </div>

                    <div className="col-md-6">
                      <label className="form-label fw-bold small">قالب الشهادة الافتراضي</label>
                      <input
                        type="text"
                        className="form-control rounded-3 py-2"
                        placeholder="default"
                        value={createForm.certificate_template}
                        onChange={(e) => setCreateForm({ ...createForm, certificate_template: e.target.value })}
                      />
                    </div>
                  </div>

                  <div className="mb-3">
                    <label className="form-label fw-bold small">صورة الكورس (الغلاف)</label>
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      className="form-control rounded-3 py-2"
                      onChange={(e) => setCreateImageFile(e.target.files?.[0] || null)}
                    />
                    <div className="form-text small">يدعم صيغ JPG, PNG, WEBP حتى 4 ميجابايت.</div>
                  </div>
                </div>

                <div className="modal-footer border-0 pt-0">
                  <button type="button" className="btn btn-light rounded-pill px-4" onClick={() => setShowCreateModal(false)}>
                    إلغاء
                  </button>
                  <button
                    type="submit"
                    disabled={submittingCreate}
                    className="btn btn-success rounded-pill px-4 fw-bold"
                    style={{ backgroundColor: "var(--brand-action)" }}
                  >
                    {submittingCreate ? "جاري الحفظ..." : "حفظ الدورة التدريبية"}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* EDIT COURSE MODAL */}
      {showEditModal && selectedCourse && (
        <div className="modal show d-block" tabIndex={-1} style={{ backgroundColor: "rgba(0,0,0,0.5)" }}>
          <div className="modal-dialog modal-dialog-centered modal-lg">
            <div className="modal-content rounded-4 border-0 p-4 shadow">
              <div className="modal-header border-0 pb-0">
                <h4 className="modal-title fw-bold" style={{ color: "var(--brand-primary)" }}>
                  <i className="fa-solid fa-pen-to-square text-primary me-2"></i>
                  تعديل بيانات الدورة التدريبية
                </h4>
                <button type="button" className="btn-close" onClick={() => setShowEditModal(false)}></button>
              </div>

              <form onSubmit={handleEditCourse}>
                <div className="modal-body py-3">
                  <div className="mb-3">
                    <label className="form-label fw-bold small">عنوان الكورس <span className="text-danger">*</span></label>
                    <input
                      type="text"
                      className="form-control rounded-3 py-2"
                      required
                      value={editForm.title}
                      onChange={(e) => setEditForm({ ...editForm, title: e.target.value })}
                    />
                  </div>

                  <div className="mb-3">
                    <label className="form-label fw-bold small">الوصف التفصيلي <span className="text-danger">*</span></label>
                    <textarea
                      className="form-control rounded-3 py-2"
                      rows={4}
                      required
                      value={editForm.description}
                      onChange={(e) => setEditForm({ ...editForm, description: e.target.value })}
                    ></textarea>
                  </div>

                  <div className="row g-3 mb-3">
                    <div className="col-md-6">
                      <label className="form-label fw-bold small">السعر بالجنيه (EGP) <span className="text-danger">*</span></label>
                      <input
                        type="number"
                        min="0"
                        step="0.01"
                        className="form-control rounded-3 py-2"
                        required
                        value={editForm.price}
                        onChange={(e) => setEditForm({ ...editForm, price: e.target.value })}
                      />
                    </div>

                    <div className="col-md-6">
                      <label className="form-label fw-bold small">قالب الشهادة</label>
                      <input
                        type="text"
                        className="form-control rounded-3 py-2"
                        value={editForm.certificate_template}
                        onChange={(e) => setEditForm({ ...editForm, certificate_template: e.target.value })}
                      />
                    </div>
                  </div>

                  <div className="mb-3">
                    <label className="form-label fw-bold small">تحديث صورة الغلاف (اختياري)</label>
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      className="form-control rounded-3 py-2"
                      onChange={(e) => setEditImageFile(e.target.files?.[0] || null)}
                    />
                  </div>
                </div>

                <div className="modal-footer border-0 pt-0">
                  <button type="button" className="btn btn-light rounded-pill px-4" onClick={() => setShowEditModal(false)}>
                    إلغاء
                  </button>
                  <button
                    type="submit"
                    disabled={submittingEdit}
                    className="btn btn-primary rounded-pill px-4 fw-bold"
                  >
                    {submittingEdit ? "جاري التحديث..." : "حفظ التعديلات"}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* DELETE / INTEGRITY REASONS MODAL */}
      {showDeleteModal && selectedCourse && (
        <div className="modal show d-block" tabIndex={-1} style={{ backgroundColor: "rgba(0,0,0,0.5)" }}>
          <div className="modal-dialog modal-dialog-centered">
            <div className="modal-content rounded-4 border-0 p-4 shadow">
              <div className="modal-header border-0 pb-0">
                <h4 className="modal-title fw-bold text-danger">
                  <i className="fa-solid fa-triangle-exclamation me-2"></i>
                  {selectedCourse.can_delete ? "تأكيد حذف الدورة التدريبية" : "حذف الدورة محظور أمنياً"}
                </h4>
                <button type="button" className="btn-close" onClick={() => setShowDeleteModal(false)}></button>
              </div>

              <div className="modal-body py-3">
                <p className="fw-bold mb-2">الدورة المستهدفة: {selectedCourse.title}</p>

                {selectedCourse.can_delete ? (
                  <p className="text-muted small">
                    هذه الدورة نظيفة ولا ترتبط بأي دفعات تدريبية أو طلاب أو شهادات أو تسليمات مشاريع. هل أنت متأكد من حذفها نهائياً؟
                  </p>
                ) : (
                  <div>
                    <div className="alert alert-warning rounded-3 small p-3 mb-3">
                      <strong>لا يمكن حذف هذا الكورس لحماية تكامل البيانات والعلاقات التشغيلية التالية:</strong>
                    </div>
                    <ul className="text-danger small mb-0 pe-3">
                      {selectedCourse.delete_block_reasons.map((reason, idx) => (
                        <li key={idx} className="mb-1.5">{reason}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>

              <div className="modal-footer border-0 pt-0">
                <button type="button" className="btn btn-light rounded-pill px-4" onClick={() => setShowDeleteModal(false)}>
                  إغلاق
                </button>
                {selectedCourse.can_delete && (
                  <button
                    type="button"
                    onClick={handleDeleteCourse}
                    className="btn btn-danger rounded-pill px-4 fw-bold"
                  >
                    حذف نهائي
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* SESSIONS & CONTENT DRAWER / MODAL */}
      {showSessionsModal && selectedCourse && (
        <div className="modal show d-block" tabIndex={-1} style={{ backgroundColor: "rgba(0,0,0,0.5)" }}>
          <div className="modal-dialog modal-dialog-centered modal-xl">
            <div className="modal-content rounded-4 border-0 p-4 shadow">
              <div className="modal-header border-0 pb-0">
                <div>
                  <h4 className="modal-title fw-bold" style={{ color: "var(--brand-primary)" }}>
                    <i className="fa-solid fa-clapperboard text-success me-2"></i>
                    محاضرات ومحتوى: {selectedCourse.title}
                  </h4>
                  <p className="text-muted small mb-0">إدارة الروابط والمحاضرات المسجلة والمجموعات للدورة.</p>
                </div>
                <button type="button" className="btn-close" onClick={() => setShowSessionsModal(false)}></button>
              </div>

              <div className="modal-body py-3">
                <div className="row g-4">
                  {/* Sessions List */}
                  <div className="col-lg-7">
                    <h5 className="fw-bold mb-3 small text-muted">قائمة المحاضرات المسجلة ({sessions.length})</h5>
                    {loadingSessions ? (
                      <div className="text-center py-4">
                        <div className="spinner-border text-success" role="status"></div>
                      </div>
                    ) : sessions.length === 0 ? (
                      <div className="p-4 text-center border rounded-4 text-muted small">
                        لا توجد محاضرات مسجلة بعد لهذه الدورة.
                      </div>
                    ) : (
                      <div className="list-group rounded-4 shadow-sm" style={{ maxHeight: "400px", overflowY: "auto" }}>
                        {sessions.map((sess) => (
                          <div key={sess.id} className="list-group-item p-3 border-0 border-bottom d-flex justify-content-between align-items-center">
                            <div>
                              <div className="d-flex align-items-center gap-2 mb-1">
                                <span className="badge bg-light text-dark border px-2 py-0.5 rounded-pill" style={{ fontSize: "11px" }}>
                                  #{sess.order_number}
                                </span>
                                <span className="fw-bold" style={{ fontSize: "14px" }}>{sess.title}</span>
                              </div>
                              <div className="text-muted small" style={{ fontSize: "12px" }}>
                                {sess.category_name}
                                {sess.drive_link && <span className="ms-2 text-success"><i className="fa-brands fa-google-drive"></i> رابط الدرايف</span>}
                                {sess.facebook_group_link && <span className="ms-2 text-primary"><i className="fa-brands fa-facebook"></i> فيسبوك</span>}
                              </div>
                            </div>

                            <button
                              type="button"
                              onClick={() => handleDeleteSession(sess.id)}
                              className="btn btn-sm btn-outline-danger rounded-circle p-1"
                              title="حذف المحاضرة"
                            >
                              <i className="fa-solid fa-trash-can" style={{ fontSize: "12px" }}></i>
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Add New Session Form */}
                  <div className="col-lg-5">
                    <div className="p-3 bg-light rounded-4 border">
                      <h5 className="fw-bold mb-3 small text-success">
                        <i className="fa-solid fa-plus me-1"></i> إضافة محاضرة جديدة
                      </h5>

                      <form onSubmit={handleAddSession}>
                        <div className="mb-2">
                          <label className="form-label fw-bold small">عنوان المحاضرة <span className="text-danger">*</span></label>
                          <input
                            type="text"
                            className="form-control form-control-sm rounded-3"
                            placeholder="مثال: المحاضرة 1 — أسس الإظهار المعماري"
                            required
                            value={newSessionForm.title}
                            onChange={(e) => setNewSessionForm({ ...newSessionForm, title: e.target.value })}
                          />
                        </div>

                        <div className="mb-2">
                          <label className="form-label fw-bold small">تصنيف المحاضرة</label>
                          <input
                            type="text"
                            className="form-control form-control-sm rounded-3"
                            placeholder="المحاضرات"
                            value={newSessionForm.category_name}
                            onChange={(e) => setNewSessionForm({ ...newSessionForm, category_name: e.target.value })}
                          />
                        </div>

                        <div className="mb-2">
                          <label className="form-label fw-bold small">رابط ملفات Google Drive</label>
                          <input
                            type="url"
                            className="form-control form-control-sm rounded-3"
                            placeholder="https://drive.google.com/..."
                            value={newSessionForm.drive_link}
                            onChange={(e) => setNewSessionForm({ ...newSessionForm, drive_link: e.target.value })}
                          />
                        </div>

                        <div className="mb-3">
                          <label className="form-label fw-bold small">رابط مجموعة Facebook</label>
                          <input
                            type="url"
                            className="form-control form-control-sm rounded-3"
                            placeholder="https://facebook.com/groups/..."
                            value={newSessionForm.facebook_group_link}
                            onChange={(e) => setNewSessionForm({ ...newSessionForm, facebook_group_link: e.target.value })}
                          />
                        </div>

                        <button
                          type="submit"
                          disabled={submittingSession}
                          className="btn btn-sm btn-success w-100 rounded-pill fw-bold"
                          style={{ backgroundColor: "var(--brand-action)" }}
                        >
                          {submittingSession ? "جاري الإضافة..." : "إضافة المحاضرة"}
                        </button>
                      </form>
                    </div>
                  </div>
                </div>
              </div>

              <div className="modal-footer border-0 pt-0">
                <button type="button" className="btn btn-light rounded-pill px-4" onClick={() => setShowSessionsModal(false)}>
                  إغلاق
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ASSIGNED ADMINS MODAL */}
      {showAdminsModal && selectedCourse && (
        <div className="modal show d-block" tabIndex={-1} style={{ backgroundColor: "rgba(0,0,0,0.5)" }}>
          <div className="modal-dialog modal-dialog-centered">
            <div className="modal-content rounded-4 border-0 p-4 shadow">
              <div className="modal-header border-0 pb-0">
                <h4 className="modal-title fw-bold" style={{ color: "var(--brand-primary)" }}>
                  <i className="fa-solid fa-user-shield text-info me-2"></i>
                  مشرفو كورس: {selectedCourse.title}
                </h4>
                <button type="button" className="btn-close" onClick={() => setShowAdminsModal(false)}></button>
              </div>

              <div className="modal-body py-3">
                <h5 className="fw-bold small mb-2 text-muted">المشرفون المعينون حالياً</h5>
                {selectedCourse.assigned_admins.length === 0 ? (
                  <p className="text-muted small">لا يوجد مشرفون مخصصون. المشرف العام يدير الكورس بالكامل.</p>
                ) : (
                  <ul className="list-group rounded-3 mb-3">
                    {selectedCourse.assigned_admins.map((adm) => (
                      <li key={adm.uuid} className="list-group-item d-flex justify-content-between align-items-center">
                        <div>
                          <div className="fw-bold small">{adm.name}</div>
                          <div className="text-muted small" style={{ fontSize: "11px" }}>{adm.email}</div>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleRemoveAdmin(adm.uuid)}
                          className="btn btn-sm btn-outline-danger rounded-pill px-2.5 py-0.5"
                          style={{ fontSize: "11px" }}
                        >
                          إلغاء
                        </button>
                      </li>
                    ))}
                  </ul>
                )}

                <div className="pt-3 border-top">
                  <label className="form-label fw-bold small">تعيين مشرف إداري جديد للكورس</label>
                  <div className="d-flex gap-2">
                    <select
                      className="form-select form-select-sm rounded-pill"
                      value={selectedAdminUuid}
                      onChange={(e) => setSelectedAdminUuid(e.target.value)}
                    >
                      <option value="">اختر مشرفاً...</option>
                      {candidateAdmins
                        .filter((ca) => !selectedCourse.assigned_admins.some((a) => a.uuid === ca.uuid))
                        .map((ca) => (
                          <option key={ca.uuid} value={ca.uuid}>
                            {ca.name} ({ca.email})
                          </option>
                        ))}
                    </select>

                    <button
                      type="button"
                      disabled={!selectedAdminUuid || submittingAdminAssign}
                      onClick={handleAssignAdmin}
                      className="btn btn-sm btn-success rounded-pill px-3 fw-bold text-nowrap"
                      style={{ backgroundColor: "var(--brand-action)" }}
                    >
                      تعيين
                    </button>
                  </div>
                </div>
              </div>

              <div className="modal-footer border-0 pt-0">
                <button type="button" className="btn btn-light rounded-pill px-4" onClick={() => setShowAdminsModal(false)}>
                  إغلاق
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      <Footer />
    </main>
  );
}
