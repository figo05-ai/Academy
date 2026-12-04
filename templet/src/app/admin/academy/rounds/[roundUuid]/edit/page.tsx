"use client";

import { useEffect, useState, use } from "react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { apiRequest } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import { LoadingState, PageHeader, PageShell } from "@/components/ui/PagePrimitives";

export default function EditRoundPage({
  params,
}: {
  params: Promise<{ roundUuid: string }>;
}) {
  const { roundUuid } = use(params);
  const router = useRouter();
  const { user, loading: authLoading } = useAuth();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [formData, setFormData] = useState({
    title: "",
    type: "online",
    capacity: "25",
    start_date: "",
    end_date: "",
    is_project_required: false,
    project_title: "",
    project_description: "",
    required_images_count: "4",
    max_optional_images_count: "6",
    max_resubmissions: "2",
    grace_period_ends_at: "",
    course_uuid: "",
    round_number: 1,
  });

  const loadRound = async () => {
    setLoading(true);
    const res = await apiRequest(`/v1/admin/rounds/${roundUuid}`);
    if (res.status === 403) {
      setErrorMsg("ليست لديك صلاحية تعديل هذه الدفعة. يرجى التأكد من الصلاحيات المسندة إلى حسابك.");
      setLoading(false);
      return;
    }
    if (res.status === 401) {
      router.push(`/signin?redirect=/admin/academy/rounds/${roundUuid}/edit`);
      return;
    }
    if (res.ok && res.data) {
      const r = res.data.data || res.data;
      const req = r.project_requirement;
      setFormData({
        title: r.title || "",
        type: r.type || "online",
        capacity: String(r.capacity || 25),
        start_date: r.start_date ? r.start_date.slice(0, 16) : "",
        end_date: r.end_date ? r.end_date.slice(0, 16) : "",
        is_project_required: !!r.is_project_required,
        project_title: req?.title || "",
        project_description: req?.description || "",
        required_images_count: String(req?.required_images_count || 4),
        max_optional_images_count: String(req?.max_optional_images_count || 6),
        max_resubmissions: String(req?.max_resubmissions || 2),
        grace_period_ends_at: req?.grace_period_ends_at ? req.grace_period_ends_at.slice(0, 16) : "",
        course_uuid: r.course?.uuid || "",
        round_number: r.round_number || 1,
      });
    } else {
      setErrorMsg(res.message || "تعذر تحميل بيانات الدفعة.");
    }
    setLoading(false);
  };

  useEffect(() => {
    if (!authLoading) {
      if (!user) {
        router.push(`/signin?redirect=/admin/academy/rounds/${roundUuid}/edit`);
      } else if (!user.is_admin) {
        setLoading(false);
        setErrorMsg("هذه الصفحة متاحة لمشرفي الأكاديمية فقط. يرجى تسجيل الدخول بحساب لديه صلاحية الإدارة.");
      } else {
        loadRound();
      }
    }
  }, [roundUuid, user, authLoading]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setErrorMsg(null);

    const payload: any = {
      title: formData.title,
      type: formData.type === "in_person" || formData.type === "hybrid" ? "online" : formData.type,
      capacity: parseInt(formData.capacity),
      start_date: formData.start_date.replace("T", " "),
      end_date: formData.end_date.replace("T", " "),
      is_project_required: Boolean(formData.is_project_required),
    };

    if (formData.is_project_required) {
      payload.project_requirements = {
        title: formData.project_title || "مشروع التخرج النهائي",
        description: formData.project_description || "",
        required_images_count: parseInt(formData.required_images_count) || 4,
        max_optional_images_count: parseInt(formData.max_optional_images_count) || 6,
        max_resubmissions: parseInt(formData.max_resubmissions) || 2,
      };
      if (formData.grace_period_ends_at) {
        payload.project_requirements.grace_period_ends_at = formData.grace_period_ends_at.replace("T", " ");
      }
    }

    const res = await apiRequest(`/v1/admin/rounds/${roundUuid}`, {
      method: "PUT",
      body: JSON.stringify(payload),
    });

    setSaving(false);
    if (res.ok) {
      router.push(`/admin/academy/rounds/${roundUuid}`);
    } else {
      setErrorMsg(res.message || "حدث خطأ أثناء تعديل الدفعة.");
    }
  };

  return (
    <main className="main-wrapper" dir="rtl">
      <Header />

      <PageShell className="admin-round-edit-page">
          <PageHeader eyebrow="تعديل بيانات الدفعة" eyebrowIcon="fa-solid fa-pen-to-square" title="تعديل بيانات الدفعة التدريبية" description="حدّث المواعيد والسعة ومتطلبات مشروع التخرج دون تغيير سجل الدفعة." actions={<Link href={`/admin/academy/rounds/${roundUuid}`} className="ui-btn ui-btn-secondary"><i className="fa-solid fa-arrow-right" aria-hidden="true"></i> العودة لإدارة الدفعة</Link>} />

          <div className="row justify-content-center">
            <div className="col-lg-9">
              {loading ? (
                <LoadingState message="جارٍ تحميل بيانات الدفعة..." />
              ) : (
                <div
                  className="card border-0 shadow-sm p-4 p-md-5 rounded-4"
                  style={{ backgroundColor: "#ffffff", border: "1px solid var(--border-color)", borderRadius: "24px" }}
                >
                  <div className="text-center mb-4">
                    <div className="auth-section-heading mb-2">
                      <h2 className="auth-section-title mb-0">بيانات الدفعة #{formData.round_number}</h2>
                    </div>
                  </div>

                  {errorMsg && (
                    <div className="alert alert-danger rounded-3 text-center small mb-4">
                      <i className="fa-solid fa-triangle-exclamation me-1"></i> {errorMsg}
                    </div>
                  )}

                  <form onSubmit={handleSubmit}>
                    <div className="row g-3 mb-4">
                      <div className="col-md-12">
                        <label className="form-label small fw-bold">عنوان الدفعة *</label>
                        <input
                          type="text"
                          required
                          className="form-control"
                          value={formData.title}
                          onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                        />
                      </div>

                      <div className="col-md-6">
                        <label className="form-label small fw-bold">نوع الحضور *</label>
                        <select
                          className="form-select"
                          value={formData.type}
                          onChange={(e) => setFormData({ ...formData, type: e.target.value })}
                        >
                          <option value="online">أونلاين تفاعلي مباشر (Online)</option>
                          <option value="in_person">حضوري بالقاعة (In-person)</option>
                          <option value="hybrid">مدمج (Hybrid)</option>
                        </select>
                      </div>

                      <div className="col-md-6">
                        <label className="form-label small fw-bold">السعة الاستيعابية *</label>
                        <input
                          type="number"
                          required
                          min="1"
                          className="form-control"
                          value={formData.capacity}
                          onChange={(e) => setFormData({ ...formData, capacity: e.target.value })}
                        />
                      </div>

                      <div className="col-md-6">
                        <label className="form-label small fw-bold">تاريخ البدء *</label>
                        <input
                          type="datetime-local"
                          required
                          className="form-control"
                          value={formData.start_date}
                          onChange={(e) => setFormData({ ...formData, start_date: e.target.value })}
                        />
                      </div>

                      <div className="col-md-6">
                        <label className="form-label small fw-bold">تاريخ الختام *</label>
                        <input
                          type="datetime-local"
                          required
                          className="form-control"
                          value={formData.end_date}
                          onChange={(e) => setFormData({ ...formData, end_date: e.target.value })}
                        />
                      </div>
                    </div>

                    {formData.is_project_required && (
                      <div className="p-4 rounded-4 mb-4 border" style={{ backgroundColor: "var(--bg-page)" }}>
                        <h5 className="fw-bold mb-3 pb-2 border-bottom text-success">
                          معايير ومتطلبات مشروع التخرج
                        </h5>

                        <div className="row g-3">
                          <div className="col-md-12">
                            <label className="form-label small fw-bold">عنوان المشروع</label>
                            <input
                              type="text"
                              className="form-control"
                              value={formData.project_title}
                              onChange={(e) => setFormData({ ...formData, project_title: e.target.value })}
                            />
                          </div>

                          <div className="col-md-4">
                            <label className="form-label small fw-bold">عدد الصور الإلزامية</label>
                            <input
                              type="number"
                              min="1"
                              className="form-control"
                              value={formData.required_images_count}
                              onChange={(e) => setFormData({ ...formData, required_images_count: e.target.value })}
                            />
                          </div>

                          <div className="col-md-4">
                            <label className="form-label small fw-bold">أقصى عدد للصور الاختيارية</label>
                            <input
                              type="number"
                              min="0"
                              className="form-control"
                              value={formData.max_optional_images_count}
                              onChange={(e) => setFormData({ ...formData, max_optional_images_count: e.target.value })}
                            />
                          </div>

                          <div className="col-md-4">
                            <label className="form-label small fw-bold">الحد الأقصى للإعادات</label>
                            <input
                              type="number"
                              min="0"
                              className="form-control"
                              value={formData.max_resubmissions}
                              onChange={(e) => setFormData({ ...formData, max_resubmissions: e.target.value })}
                            />
                          </div>

                          <div className="col-md-12">
                            <label className="form-label small fw-bold">نهاية فترة السماح لتسليم المشاريع</label>
                            <input
                              type="datetime-local"
                              className="form-control"
                              value={formData.grace_period_ends_at}
                              onChange={(e) => setFormData({ ...formData, grace_period_ends_at: e.target.value })}
                            />
                          </div>
                        </div>
                      </div>
                    )}

                    <div className="d-flex justify-content-end gap-3 pt-3">
                      <Link href={`/admin/academy/rounds/${roundUuid}`} className="btn btn-light border px-4 py-2.5 rounded-pill fw-bold text-muted">
                        إلغاء
                      </Link>
                      <button
                        type="submit"
                        disabled={saving}
                        className="btn_1 px-5 py-2.5 fw-bold"
                        style={{ backgroundColor: "var(--brand-action)" }}
                      >
                        {saving ? "جاري الحفظ..." : "حفظ التعديلات"}
                      </button>
                    </div>
                  </form>
                </div>
              )}
            </div>
          </div>
      </PageShell>

      <Footer />
    </main>
  );
}
