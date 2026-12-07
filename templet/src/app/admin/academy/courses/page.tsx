"use client";

import { useEffect, useState, useMemo } from "react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { apiRequest } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import AdminNavigation from "@/components/admin/AdminNavigation";
import { useFeedback } from "@/components/ui/FeedbackProvider";
import CourseClassificationFields from "@/components/admin/CourseClassificationFields";
import CourseTopicsFields, { type CourseTopicDraft } from "@/components/admin/CourseTopicsFields";
import { EmptyState, LoadingState, PageHeader, PageShell } from "@/components/ui/PagePrimitives";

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
  is_featured?: boolean;
  is_published?: boolean;
  assigned_admins: { uuid: string; name: string; email: string }[];
  topics?: Array<{ id?: number; title: string; description?: string | null }>;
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

const CATALOG_TRAINING_PROGRAMS: Record<string, "landscape_design" | "technical_office_diploma" | "irrigation"> = {
  "technical-office-diploma": "technical_office_diploma",
  "autocad-2d-landscape": "landscape_design",
  "sketchup-lumion-landscape": "landscape_design",
  "3dsmax-corona-landscape": "landscape_design",
  "irrigation-core-package": "irrigation",
  "irrigation-master-package": "irrigation",
};

/**
 * The catalogue keeps its approved cover images in the frontend public folder.
 * Fetch the file and attach it to the create/update request so the imported
 * course is not left with an empty image_path.
 */
async function catalogImageFile(path: string): Promise<File | null> {
  try {
    const clean = path.replace(/^\/+/, "");
    const res = await fetch(`/${clean}`);
    if (!res.ok) return null;
    const blob = await res.blob();
    const fileName = clean.split("/").pop() || "course-cover";
    const type =
      blob.type ||
      (fileName.endsWith(".webp")
        ? "image/webp"
        : fileName.endsWith(".png")
          ? "image/png"
          : "image/jpeg");
    return new File([blob], fileName, { type });
  } catch {
    return null;
  }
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

interface CourseListMeta {
  current_page: number;
  last_page: number;
  per_page: number;
  total: number;
  from: number | null;
  to: number | null;
}

const PAGE_SIZE_OPTIONS = [9, 12, 18, 24];

export default function AdminCoursesPage() {
  const router = useRouter();
  const { user, loading: authLoading } = useAuth();
  const feedback = useFeedback();
  const [courses, setCourses] = useState<CourseItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // Search, filter, sort, and pagination state
  const [searchQuery, setSearchQuery] = useState("");
  const [activeSearch, setActiveSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [sortBy, setSortBy] = useState("latest");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(9);
  const [meta, setMeta] = useState<CourseListMeta>({
    current_page: 1,
    last_page: 1,
    per_page: 9,
    total: 0,
    from: null,
    to: null,
  });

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

  const [instructorsList, setInstructorsList] = useState<Array<{ id: number; uuid: string; slug: string; name: string }>>([]);

  // Create form state
  const [createForm, setCreateForm] = useState({
    title: "",
    description: "",
    price: "",
    certificate_template: "default",
    catalog_placement: "general" as "general" | "training_program",
    training_program: "" as "" | "landscape_design" | "technical_office_diploma" | "irrigation",
    delivery_mode: "live" as "" | "live" | "offline" | "recorded" | "hybrid",
    has_digital_content: false,
    is_published: true,
    is_featured: false,
    instructor_ids: [] as number[],
    topics: [] as CourseTopicDraft[],
  });
  const [createImageFile, setCreateImageFile] = useState<File | null>(null);
  const [submittingCreate, setSubmittingCreate] = useState(false);

  // Edit form state
  const [editForm, setEditForm] = useState({
    title: "",
    description: "",
    price: "",
    certificate_template: "default",
    catalog_placement: "general" as "general" | "training_program",
    training_program: "" as "" | "landscape_design" | "technical_office_diploma" | "irrigation",
    delivery_mode: "live" as "" | "live" | "offline" | "recorded" | "hybrid",
    has_digital_content: false,
    is_published: true,
    is_featured: false,
    instructor_ids: [] as number[],
    topics: [] as CourseTopicDraft[],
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

  // Load one page of courses from the backend (server-side pagination)
  const loadCourses = async (pageToLoad: number = page) => {
    setLoading(true);
    setErrorMsg(null);
    const queryParams = new URLSearchParams();
    if (activeSearch) queryParams.set("search", activeSearch);
    if (statusFilter !== "all") queryParams.set("round_status", statusFilter);
    if (sortBy) queryParams.set("sort_by", sortBy);
    queryParams.set("per_page", String(pageSize));
    queryParams.set("page", String(pageToLoad));

    const res = await apiRequest<{ data: CourseItem[]; meta: CourseListMeta }>(
      `/v1/admin/courses?${queryParams.toString()}`
    );
    if (res.ok && res.data) {
      const nextMeta = res.data.meta;
      setCourses(res.data.data || []);
      if (nextMeta) {
        setMeta(nextMeta);
        // If the requested page no longer exists (e.g. after deletion), clamp back.
        if (pageToLoad > nextMeta.last_page && nextMeta.last_page >= 1) {
          setPage(nextMeta.last_page);
        }
      }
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
        setErrorMsg("لا تملك صلاحية المشرف للوصول إلى إدارة الكورسات. يرجى استخدام حساب إداري مخوّل.");
        setLoading(false);
      } else {
        apiRequest<{ data: Array<{ id: number; uuid: string; slug: string; name: string }> }>("/v1/instructors").then((r) => {
          if (r.ok && Array.isArray(r.data?.data)) {
            setInstructorsList(r.data.data);
          }
        });
        if (user.is_supervisor) {
          loadCatalogComparison();
        }
      }
    }
  }, [user, authLoading]);

  // Re-fetch whenever the committed search, filters, sorting, page, or page size change.
  useEffect(() => {
    if (authLoading || !user || !user.is_admin) return;
    loadCourses(page);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authLoading, user, activeSearch, statusFilter, sortBy, page, pageSize]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setPage(1);
    setActiveSearch(searchQuery.trim());
  };

  const handleStatusFilterChange = (value: string) => {
    setPage(1);
    setStatusFilter(value);
  };

  const handleSortChange = (value: string) => {
    setPage(1);
    setSortBy(value);
  };

  const handlePageSizeChange = (value: number) => {
    setPage(1);
    setPageSize(value);
  };

  const goToPage = (target: number) => {
    if (loading) return;
    const clamped = Math.min(Math.max(target, 1), Math.max(meta.last_page, 1));
    if (clamped !== meta.current_page) setPage(clamped);
  };

  // Handle Course Creation
  const handleCreateCourse = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!createForm.title.trim() || !createForm.description.trim() || !createForm.price) {
      feedback.warning("يرجى إكمال عنوان الدورة ووصفها وسعرها قبل الحفظ.");
      return;
    }

    if (createForm.catalog_placement === "training_program" && !createForm.training_program) {
      feedback.warning("يرجى اختيار برنامج التدريب عند تحديد الكورس ضمن برامج التدريب.");
      return;
    }

    setSubmittingCreate(true);
    const formData = new FormData();
    formData.append("title", createForm.title.trim());
    formData.append("description", createForm.description.trim());
    formData.append("price", createForm.price);
    formData.append("certificate_template", createForm.certificate_template || "default");
    formData.append("catalog_placement", createForm.catalog_placement);
    if (createForm.catalog_placement === "training_program" && createForm.training_program) {
      formData.append("training_program", createForm.training_program);
    }
    if (createForm.delivery_mode) {
      formData.append("delivery_mode", createForm.delivery_mode);
    }
    formData.append("has_digital_content", createForm.has_digital_content ? "1" : "0");
    formData.append("is_published", createForm.is_published ? "1" : "0");
    formData.append("is_featured", createForm.is_featured ? "1" : "0");
    createForm.instructor_ids.forEach((id) => {
      formData.append("instructor_ids[]", String(id));
    });
    createForm.topics.forEach((topic, index) => {
      if (!topic.title.trim()) return;
      formData.append(`topics[${index}][title]`, topic.title.trim());
      formData.append(`topics[${index}][description]`, topic.description.trim());
    });
    if (createImageFile) {
      formData.append("image", createImageFile);
    }

    const res = await apiRequest("/v1/admin/courses", {
      method: "POST",
      body: formData,
    });

    if (res.ok) {
      setSuccessMsg("تم إنشاء الدورة التدريبية بنجاح وحفظها في قاعدة البيانات.");
      feedback.success("تم إنشاء الدورة التدريبية بنجاح وحفظها في قاعدة البيانات.");
      setShowCreateModal(false);
      setCreateForm({
        title: "",
        description: "",
        price: "",
        certificate_template: "default",
        catalog_placement: "general",
        training_program: "",
        delivery_mode: "live",
        has_digital_content: false,
        is_published: true,
        is_featured: false,
        instructor_ids: [],
        topics: [],
      });
      setCreateImageFile(null);
      loadCourses();
      if (user?.is_supervisor) loadCatalogComparison();
    } else {
      feedback.error(res.message || "تعذر إنشاء الدورة التدريبية.");
    }
    setSubmittingCreate(false);
  };

  // Handle Quick Import from Official Catalog
  const handleImportCatalogCourse = async (item: CatalogComparisonItem) => {
    const accepted = await feedback.confirm({
      title: "استيراد دورة من الكتالوج",
      message: `سيتم إنشاء نسخة من دورة «${item.title}» في قاعدة بيانات الأكاديمية. هل تريد المتابعة؟`,
      confirmLabel: "استيراد الدورة",
    });
    if (!accepted) return;

    setImportingId(item.id);
    const formData = new FormData();
    formData.append("title", item.title);
    formData.append("description", item.description);
    formData.append("price", item.suggested_price.toString());
    formData.append("certificate_template", "default");

    const trainingProgram = CATALOG_TRAINING_PROGRAMS[item.id];
    if (trainingProgram) {
      formData.append("catalog_placement", "training_program");
      formData.append("training_program", trainingProgram);
    }

    const cover = item.image_path ? await catalogImageFile(item.image_path) : null;
    if (cover) formData.append("image", cover);

    const res = await apiRequest("/v1/admin/courses", {
      method: "POST",
      body: formData,
    });

    if (res.ok) {
      setSuccessMsg(`تم استيراد كورس "${item.title}" بنجاح إلى قاعدة البيانات.`);
      feedback.success(`تم استيراد دورة «${item.title}» بنجاح إلى قاعدة البيانات.`);
      loadCourses();
      if (user?.is_supervisor) loadCatalogComparison();
    } else {
      feedback.error(res.message || "تعذر استيراد الدورة.");
    }
    setImportingId(null);
  };

  // Open Edit Modal
  const openEditModal = (course: CourseItem & {
    catalog_placement?: "general" | "training_program";
    training_program?: "" | "landscape_design" | "technical_office_diploma" | null;
    delivery_mode?: "" | "live" | "offline" | "recorded" | "hybrid" | null;
    has_digital_content?: boolean;
    is_published?: boolean;
    instructors?: Array<{ id: number; uuid: string; slug: string; name: string }>;
  }) => {
    setSelectedCourse(course);
    setEditForm({
      title: course.title,
      description: course.description || "",
      price: course.price.toString(),
      certificate_template: course.certificate_template || "default",
      catalog_placement: course.catalog_placement || "general",
      training_program: (course.training_program as "" | "landscape_design" | "technical_office_diploma") || "",
      delivery_mode: (course.delivery_mode as "" | "live" | "offline" | "recorded" | "hybrid") || "live",
      has_digital_content: Boolean(course.has_digital_content),
      is_published: course.is_published !== undefined ? Boolean(course.is_published) : true,
      is_featured: Boolean(course.is_featured),
      instructor_ids: Array.isArray(course.instructors) ? course.instructors.map((i) => i.id) : [],
      topics: Array.isArray(course.topics)
        ? course.topics.map((topic) => ({ title: topic.title, description: topic.description || "" }))
        : [],
    });
    setEditImageFile(null);
    setShowEditModal(true);
  };

  // Handle Edit Submit
  const handleEditCourse = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCourse) return;
    if (editForm.catalog_placement === "training_program" && !editForm.training_program) {
      feedback.warning("يرجى اختيار برنامج التدريب عند تحديد الكورس ضمن برامج التدريب.");
      return;
    }

    setSubmittingEdit(true);
    const formData = new FormData();
    formData.append("_method", "PUT");
    formData.append("title", editForm.title.trim());
    formData.append("description", editForm.description.trim());
    formData.append("price", editForm.price);
    formData.append("certificate_template", editForm.certificate_template || "default");
    formData.append("catalog_placement", editForm.catalog_placement);
    if (editForm.catalog_placement === "training_program" && editForm.training_program) {
      formData.append("training_program", editForm.training_program);
    }
    if (editForm.delivery_mode) {
      formData.append("delivery_mode", editForm.delivery_mode);
    }
    formData.append("has_digital_content", editForm.has_digital_content ? "1" : "0");
    formData.append("is_published", editForm.is_published ? "1" : "0");
    formData.append("is_featured", editForm.is_featured ? "1" : "0");
    editForm.instructor_ids.forEach((id) => {
      formData.append("instructor_ids[]", String(id));
    });
    editForm.topics.forEach((topic, index) => {
      if (!topic.title.trim()) return;
      formData.append(`topics[${index}][title]`, topic.title.trim());
      formData.append(`topics[${index}][description]`, topic.description.trim());
    });
    if (editImageFile) {
      formData.append("image", editImageFile);
    }

    const res = await apiRequest(`/v1/admin/courses/${selectedCourse.uuid}`, {
      method: "POST", // using POST with _method PUT for multipart compatibility
      body: formData,
    });

    if (res.ok) {
      setSuccessMsg("تم تحديث بيانات الدورة التدريبية بنجاح.");
      feedback.success("تم تحديث بيانات الدورة التدريبية بنجاح.");
      setShowEditModal(false);
      loadCourses();
    } else {
      feedback.error(res.message || "تعذر تحديث بيانات الدورة.");
    }
    setSubmittingEdit(false);
  };

  // Handle Course Deletion
  const handleDeleteCourse = async () => {
    if (!selectedCourse) return;
    if (!selectedCourse.can_delete) {
      feedback.warning("لا يمكن حذف هذه الدورة لوجود دفعات أو اشتراكات مرتبطة بها. يمكنك أرشفتها بدلاً من الحذف.");
      return;
    }

    const res = await apiRequest(`/v1/admin/courses/${selectedCourse.uuid}`, {
      method: "DELETE",
    });

    if (res.ok) {
      setSuccessMsg("تم حذف الدورة التدريبية بنجاح.");
      feedback.success("تم حذف الدورة التدريبية بنجاح.");
      setShowDeleteModal(false);
      setSelectedCourse(null);
      loadCourses();
      if (user?.is_supervisor) loadCatalogComparison();
    } else {
      feedback.error(res.message || "تعذر حذف الدورة.");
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
      feedback.error(res.message || "تعذر إضافة المحاضرة.");
    }
    setSubmittingSession(false);
  };

  // Handle Delete Session
  const handleDeleteSession = async (sessionId: number) => {
    if (!selectedCourse) return;
    const accepted = await feedback.confirm({
      title: "حذف المحاضرة",
      message: "سيتم حذف المحاضرة من محتوى الدورة. لا يمكن التراجع عن هذا الإجراء.",
      confirmLabel: "حذف المحاضرة",
      destructive: true,
    });
    if (!accepted) return;

    const res = await apiRequest(`/v1/admin/courses/${selectedCourse.uuid}/sessions/${sessionId}`, {
      method: "DELETE",
    });

    if (res.ok) {
      setSessions((prev) => prev.filter((s) => s.id !== sessionId));
      loadCourses();
    } else {
      feedback.error(res.message || "تعذر حذف المحاضرة.");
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
      feedback.success("تم تعيين مدير الدورة التدريبية بنجاح.");
      setSelectedAdminUuid("");
      loadCourses();
      setShowAdminsModal(false);
    } else {
      feedback.error(res.message || "تعذر تعيين مدير الدورة.");
    }
    setSubmittingAdminAssign(false);
  };

  // Handle Remove Admin
  const handleRemoveAdmin = async (adminUuid: string) => {
    if (!selectedCourse) return;
    const accepted = await feedback.confirm({
      title: "إلغاء تعيين مدير الدورة",
      message: "سيتم إلغاء وصول هذا المدير إلى الدورة. هل تريد المتابعة؟",
      confirmLabel: "إلغاء التعيين",
      destructive: true,
    });
    if (!accepted) return;

    const res = await apiRequest(`/v1/admin/courses/${selectedCourse.uuid}/admins/${adminUuid}`, {
      method: "DELETE",
    });

    if (res.ok) {
      setSuccessMsg("تم إلغاء تعيين المشرف بنجاح.");
      feedback.success("تم إلغاء تعيين مدير الدورة بنجاح.");
      loadCourses();
      setShowAdminsModal(false);
    } else {
      feedback.error(res.message || "تعذر إلغاء تعيين مدير الدورة.");
    }
  };

  return (
    <main className="main-wrapper" dir="rtl">
      <Header />

      <PageShell className="admin-courses-page">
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

          <PageHeader
            eyebrow="منظومة الكتالوج وإدارة الكورسات"
            eyebrowIcon="fa-solid fa-book-open-reader"
            title="إدارة الدورات التدريبية المعتمدة"
            description="إدارة المحتوى التدريبي والمحاضرات وأسعار الدورات والمشرفين المعينين والدفعات المرتبطة."
            meta={<span className="badge bg-light text-dark border">إجمالي الدورات: {meta.total}</span>}
            actions={
              <>
                <button
                  type="button"
                  onClick={() => setShowCatalogDrawer(!showCatalogDrawer)}
                  className="ui-btn ui-btn-secondary"
                >
                  <i className="fa-solid fa-layer-group" aria-hidden="true"></i>
                  كتالوج الكورسات المعتمدة
                  {catalogItems.filter((c) => !c.exists_in_database).length > 0 && (
                    <span className="badge bg-danger rounded-pill">
                      {catalogItems.filter((c) => !c.exists_in_database).length} متبقي
                    </span>
                  )}
                </button>

                {isSupervisor && (
                  <button
                    type="button"
                    onClick={() => setShowCreateModal(true)}
                    className="ui-btn ui-btn-primary"
                  >
                    <i className="fa-solid fa-plus" aria-hidden="true"></i>
                    إضافة كورس جديد
                  </button>
                )}
              </>
            }
          />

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
          <div className="auth-card">
            <form onSubmit={handleSearchSubmit} className="row g-3 align-items-center admin-filter-bar">
              {/* Search Bar */}
              <div className="col-12 col-lg-5 admin-filter-search">
                <div className="admin-search-group">
                  <span className="admin-search-icon" aria-hidden="true">
                    <i className="fa-solid fa-magnifying-glass"></i>
                  </span>
                  <input
                    type="text"
                    className="form-control admin-search-input"
                    placeholder="ابحث باسم الكورس أو الوصف..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    aria-label="ابحث باسم الكورس أو الوصف"
                  />
                  <button type="submit" className="admin-search-submit">
                    <span>بحث</span>
                  </button>
                </div>
              </div>

              {/* Status Filter */}
              <div className="col-6 col-lg-3">
                <select
                  className="form-select rounded-pill bg-light"
                  value={statusFilter}
                  onChange={(e) => handleStatusFilterChange(e.target.value)}
                  aria-label="تصفية حسب حالة الدفعات"
                >
                  <option value="all">كل الحالات للدفعات</option>
                  <option value="active">يحتوي على دفعات نشطة</option>
                  <option value="draft">يحتوي على دفعات مسودة</option>
                  <option value="closed">يحتوي على دفعات مغلقة</option>
                  <option value="no_rounds">بدون دفعات مسجلة</option>
                </select>
              </div>

              {/* Sorting */}
              <div className="col-6 col-lg-4">
                <select
                  className="form-select rounded-pill bg-light"
                  value={sortBy}
                  onChange={(e) => handleSortChange(e.target.value)}
                  aria-label="ترتيب الكورسات"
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
            <LoadingState message="جارٍ تحميل قائمة الدورات..." />
          ) : courses.length === 0 ? (
            <EmptyState
              title="لا توجد دورات مطابقة"
              description="لم يتم العثور على دورات تطابق معايير البحث أو التصفية المحددة."
              icon="fa-folder-open"
              action={isSupervisor ? <button type="button" onClick={() => setShowCreateModal(true)} className="ui-btn ui-btn-primary">إضافة كورس جديد</button> : undefined}
            />
          ) : (
            <div className="admin-course-grid">
              {courses.map((course) => (
                <div key={course.uuid} className="admin-course-grid-item">
                  <div
                    className="card border-0 shadow-sm rounded-4 h-100 d-flex flex-column overflow-hidden admin-course-card"
                    style={{
                      backgroundColor: "#ffffff",
                      border: "1px solid var(--border-color)",
                      borderRadius: "20px",
                    }}
                  >
                    {/* Course Card Thumbnail & Badges */}
                    <div className="position-relative admin-course-media">
                      <div className="admin-course-media-fallback">
                        <span className="admin-course-media-icon"><i className="fa-solid fa-graduation-cap" aria-hidden="true"></i></span>
                        <span>دورة تدريبية</span>
                      </div>
                      {course.image_url ? (
                        <img
                          src={course.image_url}
                          alt={course.title}
                          className="admin-course-media-img"
                          loading="lazy"
                          onLoad={(e) => {
                            e.currentTarget.previousElementSibling?.classList.add("is-hidden");
                          }}
                          onError={(e) => {
                            e.currentTarget.style.display = "none";
                          }}
                        />
                      ) : null}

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
                    <div className="p-4 flex-grow-1 d-flex flex-column admin-course-body">
                      <div className="admin-course-copy">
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

                        <h4 className="admin-course-title" title={course.title}>
                          {course.is_featured && (
                            <i
                              className="fa-solid fa-star text-warning me-1"
                              title="ظاهر في الصفحة الرئيسية"
                              aria-label="ظاهر في الصفحة الرئيسية"
                            ></i>
                          )}
                          {course.title}
                        </h4>
                        <p className="admin-course-description" title={course.description || undefined}>
                          {course.description || "برنامج تدريبي متخصص من أكاديمية المكتب الفني لأعمال اللآندسكيب."}
                        </p>

                        {/* Assigned Admins */}
                        <div className="admin-course-admins mb-3 p-2 rounded-3 bg-light">
                          <span className="text-muted fw-bold d-block mb-1">
                            <i className="fa-solid fa-user-shield me-1 text-success"></i> المشرفون:
                          </span>
                          <div className="d-flex flex-wrap gap-1">
                            {course.assigned_admins.length > 0 ? course.assigned_admins.map((adm) => (
                              <span key={adm.uuid} className="badge bg-white text-dark border px-2 py-0.5 rounded-pill">
                                {adm.name}
                              </span>
                            )) : (
                              <span className="text-muted" style={{ fontSize: "11px" }}>بدون مديرين معيّنين</span>
                            )}
                          </div>
                        </div>
                      </div>

                      {/* Action Links & Buttons */}
                      <div className="admin-course-footer pt-3 border-top mt-3">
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
                          <div className="admin-course-toolbar">
                            <button
                              type="button"
                              onClick={() => openSessionsModal(course)}
                              className="btn btn-sm btn-light border rounded-pill admin-course-toolbar-text"
                              title="المحاضرات والمحتوى"
                            >
                              <i className="fa-solid fa-clapperboard me-1 text-muted"></i>
                              المحاضرات ({course.sessions_count})
                            </button>

                            <Link
                              href={`/admin/academy/courses/${course.uuid}/certificate-templates`}
                              className="btn btn-sm btn-light border rounded-pill admin-course-toolbar-text text-decoration-none admin-course-certificate-link"
                              title="قوالب الشهادات"
                            >
                              <i className="fa-solid fa-certificate admin-course-certificate-icon"></i>
                              <span>الشهادات</span>
                            </Link>

                            <button
                              type="button"
                              onClick={() => openEditModal(course)}
                              className="btn btn-sm btn-light border rounded-pill admin-course-toolbar-icon"
                              title="تعديل بيانات الكورس"
                              aria-label="تعديل بيانات الكورس"
                            >
                              <i className="fa-solid fa-pen-to-square text-primary"></i>
                            </button>

                            {isSupervisor && (
                              <button
                                type="button"
                                onClick={() => openAdminsModal(course)}
                                className="btn btn-sm btn-light border rounded-pill admin-course-toolbar-icon"
                                title="تعيين مديري الكورس"
                                aria-label="تعيين مديري الكورس"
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
                                className="btn btn-sm rounded-pill admin-course-toolbar-icon admin-course-delete-btn"
                                title={course.can_delete ? "حذف الكورس" : "الكورس محمي لوجود ارتباطات"}
                                aria-label={course.can_delete ? "حذف الكورس" : "الكورس محمي لوجود ارتباطات"}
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

          {/* Pagination Controls */}
          {!loading && meta.total > 0 && (
            <nav className="admin-course-pagination" aria-label="التنقل بين صفحات الكورسات">
              <div className="admin-course-pagination-summary">
                <span>
                  صفحة <strong>{meta.current_page}</strong> من <strong>{meta.last_page}</strong>
                </span>
                <span className="admin-course-pagination-total">
                  إجمالي الدورات المطابقة: <strong>{meta.total}</strong>
                </span>
              </div>

              <div className="admin-course-pagination-controls">
                <label className="admin-course-pagination-size">
                  <span>عرض</span>
                  <select
                    className="form-select form-select-sm rounded-pill"
                    value={pageSize}
                    onChange={(e) => handlePageSizeChange(Number(e.target.value))}
                    aria-label="عدد الكورسات في الصفحة"
                  >
                    {PAGE_SIZE_OPTIONS.map((size) => (
                      <option key={size} value={size}>{size}</option>
                    ))}
                  </select>
                  <span>لكل صفحة</span>
                </label>

                <div className="admin-course-pagination-buttons">
                  <button
                    type="button"
                    className="btn btn-sm btn-outline-secondary rounded-pill"
                    onClick={() => goToPage(meta.current_page - 1)}
                    disabled={loading || meta.current_page <= 1}
                  >
                    <i className="fa-solid fa-chevron-right" aria-hidden="true"></i>
                    السابق
                  </button>
                  <button
                    type="button"
                    className="btn btn-sm btn-outline-secondary rounded-pill"
                    onClick={() => goToPage(meta.current_page + 1)}
                    disabled={loading || meta.current_page >= meta.last_page}
                  >
                    التالي
                    <i className="fa-solid fa-chevron-left" aria-hidden="true"></i>
                  </button>
                </div>
              </div>
            </nav>
          )}
      </PageShell>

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

                  <CourseClassificationFields
                    value={createForm}
                    onChange={(next) => setCreateForm({ ...createForm, ...next })}
                    instructors={instructorsList}
                    idPrefix="create"
                  />

                  <CourseTopicsFields
                    value={createForm.topics}
                    onChange={(topics) => setCreateForm({ ...createForm, topics })}
                    idPrefix="create"
                  />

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

                  <CourseClassificationFields
                    value={editForm}
                    onChange={(next) => setEditForm({ ...editForm, ...next })}
                    instructors={instructorsList}
                    idPrefix="edit"
                  />

                  <CourseTopicsFields
                    value={editForm.topics}
                    onChange={(topics) => setEditForm({ ...editForm, topics })}
                    idPrefix="edit"
                  />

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
