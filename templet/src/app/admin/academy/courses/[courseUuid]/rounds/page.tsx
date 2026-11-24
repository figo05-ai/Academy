"use client";

import { useEffect, useState, use } from "react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { apiRequest } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import AdminNavigation from "@/components/admin/AdminNavigation";

interface RoundItem {
  uuid: string;
  round_number: number;
  title: string;
  type: string;
  status: string;
  capacity: number;
  enrolled_count: number;
  start_date?: string;
  end_date?: string;
  is_project_required: boolean;
  project_requirement?: {
    title: string;
    required_images_count: number;
    max_optional_images_count: number;
    grace_period_ends_at?: string;
  } | null;
}

interface CourseDetails {
  uuid: string;
  title: string;
  description?: string;
  assigned_admins: Array<{
    uuid: string;
    name: string;
    email: string;
  }>;
}

export default function CourseRoundsPage({
  params,
}: {
  params: Promise<{ courseUuid: string }>;
}) {
  const { courseUuid } = use(params);
  const router = useRouter();
  const { user, loading: authLoading } = useAuth();

  const [loading, setLoading] = useState(true);
  const [course, setCourse] = useState<CourseDetails | null>(null);
  const [rounds, setRounds] = useState<RoundItem[]>([]);
  const [candidateAdmins, setCandidateAdmins] = useState<Array<{ uuid: string; name: string; email: string }>>([]);
  const [selectedAdminUuid, setSelectedAdminUuid] = useState<string>("");
  const [filter, setFilter] = useState<string>("all");
  const [message, setMessage] = useState<{ type: "success" | "danger"; text: string } | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const loadData = async () => {
    setLoading(true);
    setErrorMsg(null);
    const [roundsRes, detailsRes] = await Promise.all([
      apiRequest<{ data: RoundItem[] }>(`/v1/admin/courses/${courseUuid}/rounds`),
      apiRequest<{ course: CourseDetails; candidate_admins: any[] }>(`/v1/admin/courses/${courseUuid}/details`),
    ]);

    if (roundsRes.status === 403 || detailsRes.status === 403) {
      setErrorMsg("عفواً، ليس لديك صلاحية لإدارة هذا الكورس (403 Forbidden).");
      setLoading(false);
      return;
    }

    if (roundsRes.status === 401 || detailsRes.status === 401) {
      router.push(`/signin?redirect=/admin/academy/courses/${courseUuid}/rounds`);
      return;
    }

    if (roundsRes.ok && roundsRes.data) {
      setRounds(roundsRes.data.data || (roundsRes.data as any));
    }
    if (detailsRes.ok && detailsRes.data) {
      setCourse(detailsRes.data.course);
      setCandidateAdmins(detailsRes.data.candidate_admins);
    }
    setLoading(false);
  };

  useEffect(() => {
    if (!authLoading) {
      if (!user) {
        router.push(`/signin?redirect=/admin/academy/courses/${courseUuid}/rounds`);
      } else if (!user.is_admin) {
        setLoading(false);
        setErrorMsg("عفواً، لا تملك صلاحية المشرف للوصول إلى إدارة الكورسات (403 Forbidden).");
      } else {
        loadData();
      }
    }
  }, [courseUuid, user, authLoading]);

  const handleAssignAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedAdminUuid) return;

    const res = await apiRequest(`/v1/admin/courses/${courseUuid}/admins`, {
      method: "POST",
      body: JSON.stringify({ admin_uuid: selectedAdminUuid }),
    });

    if (res.ok) {
      setMessage({ type: "success", text: "تم تعيين مدير الكورس بنجاح." });
      setSelectedAdminUuid("");
      loadData();
    } else {
      setMessage({ type: "danger", text: res.message || "تعذر تعيين المدير." });
    }
  };

  const handleRemoveAdmin = async (adminUuid: string) => {
    if (!confirm("هل أنت متأكد من إلغاء تعيين هذا المدير من الكورس؟")) return;

    const res = await apiRequest(`/v1/admin/courses/${courseUuid}/admins/${adminUuid}`, {
      method: "DELETE",
    });

    if (res.ok) {
      setMessage({ type: "success", text: "تم إلغاء تعيين المدير بنجاح." });
      loadData();
    } else {
      setMessage({ type: "danger", text: res.message || "تعذر إلغاء تعيين المدير." });
    }
  };

  const filteredRounds = rounds.filter((r) => {
    if (filter === "all") return true;
    return r.status === filter;
  });

  return (
    <main className="main-wrapper" dir="rtl">
      <Header />

      <section className="section_padding" style={{ backgroundColor: "var(--bg-page)", minHeight: "85vh" }}>
        <div className="container">
          {/* Admin Navigation */}
          <AdminNavigation
            currentSection="courses"
            breadcrumbs={[
              { label: "إدارة الكورسات", href: "/admin/academy/courses" },
              { label: course?.title || "الدفعات التدريبية" },
            ]}
          />

          {loading ? (
            <div className="card border-0 shadow-sm p-5 text-center rounded-4 mx-auto" style={{ maxWidth: "600px" }}>
              <div className="spinner-border text-success mx-auto mb-3" role="status"></div>
              <p className="text-muted small">جاري تحميل دفعات الكورس...</p>
            </div>
          ) : errorMsg && !course ? (
            <div className="card border-0 shadow-sm p-5 text-center rounded-4 mx-auto" style={{ maxWidth: "600px" }}>
              <i className="fa-solid fa-triangle-exclamation text-danger fs-1 mb-3"></i>
              <h4 className="fw-bold text-danger mb-2">تعذر الوصول إلى الكورس</h4>
              <p className="text-muted small mb-4">{errorMsg}</p>
              <Link href="/admin/academy" className="btn_1 mx-auto">
                العودة للوحة الإدارة
              </Link>
            </div>
          ) : (
            <div>
              {/* Header Banner */}
              <div
                className="card border-0 shadow-sm p-4 p-md-5 rounded-4 mb-4"
                style={{ backgroundColor: "#ffffff", border: "1px solid var(--border-color)", borderRadius: "24px" }}
              >
                <div className="d-flex flex-column flex-md-row justify-content-between align-items-md-center gap-3">
                  <div>
                    <span
                      className="d-inline-flex align-items-center gap-2 px-3 py-1.5 rounded-pill fw-bold mb-3"
                      style={{ backgroundColor: "var(--bg-alt)", color: "var(--brand-action)", fontSize: "12px", border: "1px solid var(--accent-mint)" }}
                    >
                      <i className="fa-solid fa-book-open"></i> كورس تدريبي معتمد
                    </span>

                    <h1 className="fw-black mb-2" style={{ color: "var(--brand-primary)", fontSize: "1.85rem" }}>
                      {course?.title || "دفعات الكورس"}
                    </h1>
                    <p className="text-muted small mb-0 max-w-2xl">{course?.description}</p>
                  </div>

                  <div className="d-flex align-items-center gap-2 flex-wrap">
                    <Link
                      href={`/admin/academy/courses/${courseUuid}/certificate-templates`}
                      className="btn btn-outline-warning rounded-pill px-3.5 py-2.5 fw-bold small text-nowrap text-dark shadow-sm"
                      style={{ border: "1px solid #f59e0b" }}
                    >
                      <i className="fa-solid fa-file-pdf text-danger me-1"></i> قوالب الشهادات
                    </Link>
                    <Link
                      href={`/admin/academy/courses/${courseUuid}/rounds/create`}
                      className="btn_1 px-4 py-2.5 fw-bold small text-nowrap"
                      style={{ backgroundColor: "var(--brand-action)" }}
                    >
                      <i className="fa-solid fa-plus me-1"></i> إنشاء دفعة جديدة
                    </Link>
                  </div>
                </div>
              </div>

              {message && (
                <div className={`alert alert-${message.type} rounded-3 text-center small mb-4`}>
                  {message.text}
                </div>
              )}

              {/* Course Admins Section */}
              <div className="card border-0 shadow-sm p-4 rounded-4 mb-4" style={{ backgroundColor: "#ffffff", border: "1px solid var(--border-color)" }}>
                <div className="d-flex flex-column flex-md-row justify-content-between align-items-md-center gap-3">
                  <div>
                    <h5 className="fw-bold mb-1" style={{ color: "var(--brand-primary)" }}>
                      <i className="fa-solid fa-user-shield text-success me-2"></i>
                      المدراء المعينون لإدارة هذا الكورس
                    </h5>
                    <p className="text-muted small mb-0">يمكن للمدير المعين إدارة دفعات هذا الكورس ومتابعة مشاريعه وروابطه.</p>
                  </div>

                  {/* Assign Admin Form */}
                  <form onSubmit={handleAssignAdmin} className="d-flex gap-2">
                    <select
                      className="form-select form-select-sm"
                      value={selectedAdminUuid}
                      onChange={(e) => setSelectedAdminUuid(e.target.value)}
                      style={{ minWidth: "200px" }}
                    >
                      <option value="">اختر مديراً لتعيينه...</option>
                      {candidateAdmins.map((adm) => (
                        <option key={adm.uuid} value={adm.uuid}>
                          {adm.name} ({adm.email})
                        </option>
                      ))}
                    </select>
                    <button type="submit" disabled={!selectedAdminUuid} className="btn btn-sm btn-outline-success fw-bold text-nowrap">
                      تعيين مدير
                    </button>
                  </form>
                </div>

                {course && course.assigned_admins.length > 0 && (
                  <div className="d-flex flex-wrap gap-2 mt-3 pt-3 border-top">
                    {course.assigned_admins.map((adm) => (
                      <span key={adm.uuid} className="badge bg-light text-dark border px-3 py-2 rounded-pill d-inline-flex align-items-center gap-2">
                        <i className="fa-solid fa-user text-muted"></i>
                        <strong>{adm.name}</strong>
                        <button
                          type="button"
                          onClick={() => handleRemoveAdmin(adm.uuid)}
                          className="btn-close btn-close-sm"
                          style={{ fontSize: "10px" }}
                          title="إلغاء التعيين"
                        ></button>
                      </span>
                    ))}
                  </div>
                )}
              </div>

              {/* Rounds Filter Tabs */}
              <div className="d-flex flex-wrap gap-2 mb-4">
                {[
                  { id: "all", label: "كافة الدفعات" },
                  { id: "active", label: "النشطة حالياً" },
                  { id: "draft", label: "قيد الإعداد (مسودة)" },
                  { id: "closed", label: "مكتملة ومغلقة" },
                  { id: "archived", label: "المؤرشفة" },
                ].map((tab) => (
                  <button
                    key={tab.id}
                    onClick={() => setFilter(tab.id)}
                    className={`btn btn-sm rounded-pill px-3 py-1.5 fw-bold ${
                      filter === tab.id ? "btn-success" : "btn-light border text-muted"
                    }`}
                    style={filter === tab.id ? { backgroundColor: "var(--brand-action)" } : {}}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              {/* Rounds Table */}
              <div className="card border-0 shadow-sm rounded-4 overflow-hidden" style={{ backgroundColor: "#ffffff", border: "1px solid var(--border-color)" }}>
                <div className="table-responsive">
                  <table className="table align-middle mb-0 text-end">
                    <thead style={{ backgroundColor: "var(--bg-alt)" }}>
                      <tr>
                        <th className="py-3 px-4 text-muted small fw-bold">رقم الدفعة</th>
                        <th className="py-3 px-4 text-muted small fw-bold">اسم الدفعة التدريبية</th>
                        <th className="py-3 px-4 text-muted small fw-bold">الحالة</th>
                        <th className="py-3 px-4 text-muted small fw-bold">التواريخ</th>
                        <th className="py-3 px-4 text-muted small fw-bold">المقاعد</th>
                        <th className="py-3 px-4 text-muted small fw-bold">المشروع</th>
                        <th className="py-3 px-4 text-muted small fw-bold text-center">الإجراءات</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredRounds.length === 0 ? (
                        <tr>
                          <td colSpan={7} className="py-5 text-center text-muted small">
                            لا توجد دفعات مطابقة لهذا الفلتر حالياً.
                          </td>
                        </tr>
                      ) : (
                        filteredRounds.map((round) => (
                          <tr key={round.uuid}>
                            <td className="py-3 px-4">
                              <span className="badge bg-light text-dark border px-2.5 py-1.5 rounded-3 fw-bold">
                                #{round.round_number}
                              </span>
                            </td>
                            <td className="py-3 px-4">
                              <div className="fw-bold" style={{ color: "var(--brand-primary)" }}>
                                {round.title}
                              </div>
                              <div className="text-muted small">
                                <i className="fa-solid fa-video me-1 text-success"></i> {round.type}
                              </div>
                            </td>
                            <td className="py-3 px-4">
                              {round.status === "active" ? (
                                <span className="badge bg-success-subtle text-success border border-success-subtle px-3 py-1.5 rounded-pill">
                                  جارية الآن
                                </span>
                              ) : round.status === "draft" ? (
                                <span className="badge bg-warning-subtle text-warning-emphasis border border-warning px-3 py-1.5 rounded-pill">
                                  مسودة
                                </span>
                              ) : round.status === "closed" ? (
                                <span className="badge bg-secondary-subtle text-secondary border px-3 py-1.5 rounded-pill">
                                  مغلقة
                                </span>
                              ) : (
                                <span className="badge bg-info-subtle text-info border px-3 py-1.5 rounded-pill">
                                  مؤرشفة
                                </span>
                              )}
                            </td>
                            <td className="py-3 px-4 text-muted small">
                              <div>من: {round.start_date?.slice(0, 10)}</div>
                              <div>إلى: {round.end_date?.slice(0, 10)}</div>
                            </td>
                            <td className="py-3 px-4">
                              <div className="fw-bold" style={{ color: "var(--brand-primary)" }}>
                                {round.enrolled_count} / {round.capacity}
                              </div>
                              <div className="text-muted small">طالب مسجل</div>
                            </td>
                            <td className="py-3 px-4">
                              {round.is_project_required ? (
                                <span className="badge bg-light text-success border border-success-subtle px-2.5 py-1">
                                  <i className="fa-solid fa-check me-1"></i> إلزامي
                                </span>
                              ) : (
                                <span className="badge bg-light text-muted border px-2.5 py-1">
                                  بدون مشروع
                                </span>
                              )}
                            </td>
                            <td className="py-3 px-4 text-center">
                              <div className="d-flex justify-content-center gap-2">
                                <Link
                                  href={`/admin/academy/rounds/${round.uuid}`}
                                  className="btn btn-sm btn-outline-success fw-bold px-3 py-1 rounded-pill"
                                >
                                  إدارة الدفعة
                                </Link>
                                <Link
                                  href={`/admin/academy/rounds/${round.uuid}/edit`}
                                  className="btn btn-sm btn-light border text-muted px-2.5 py-1 rounded-pill"
                                  title="تعديل"
                                >
                                  <i className="fa-solid fa-pen-to-square"></i>
                                </Link>
                              </div>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}
        </div>
      </section>

      <Footer />
    </main>
  );
}
