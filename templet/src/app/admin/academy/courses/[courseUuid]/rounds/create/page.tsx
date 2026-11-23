"use client";

import { useState, useEffect, use } from "react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { apiRequest } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";

export default function CreateRoundPage({
  params,
}: {
  params: Promise<{ courseUuid: string }>;
}) {
  const { courseUuid } = use(params);
  const router = useRouter();
  const { user, loading: authLoading } = useAuth();

  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!authLoading) {
      if (!user) {
        router.push(`/signin?redirect=/admin/academy/courses/${courseUuid}/rounds/create`);
      } else if (!user.is_admin) {
        setErrorMsg("عفواً، لا تملك صلاحية المشرف للوصول إلى هذه الصفحة (403 Forbidden).");
      }
    }
  }, [user, authLoading, courseUuid]);

  const [formData, setFormData] = useState({
    round_number: "",
    title: "",
    type: "online",
    capacity: "25",
    start_date: "",
    end_date: "",
    is_project_required: true,
    project_title: "مشروع التخرج النهائي",
    project_description: "تصميم وتنفيذ لاندسكيب متكامل يشمل المخططات التنفيذية واللقطات ثلاثية الأبعاد.",
    required_images_count: "4",
    max_optional_images_count: "6",
    max_resubmissions: "2",
    grace_period_ends_at: "",
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setErrorMsg(null);

    const payload: any = {
      round_number: parseInt(formData.round_number) || undefined,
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

    const res = await apiRequest(`/v1/admin/courses/${courseUuid}/rounds`, {
      method: "POST",
      body: JSON.stringify(payload),
    });

    setLoading(false);
    if (res.ok) {
      const createdRound = res.data?.data || res.data;
      router.push(`/admin/academy/rounds/${createdRound.uuid}`);
    } else {
      setErrorMsg(res.message || "حدث خطأ أثناء إنشاء الدفعة. يرجى مراجعة الحقول المدخلة.");
    }
  };

  return (
    <main className="main-wrapper" dir="rtl">
      <Header />

      <section className="section_padding" style={{ backgroundColor: "var(--bg-page)", minHeight: "85vh" }}>
        <div className="container">
          <div className="mb-4">
            <Link href={`/admin/academy/courses/${courseUuid}/rounds`} className="text-muted small fw-bold text-decoration-none">
              <i className="fa-solid fa-arrow-right me-1"></i> العودة لقائمة الدفعات
            </Link>
          </div>

          <div className="row justify-content-center">
            <div className="col-lg-9">
              <div
                className="card border-0 shadow-sm p-4 p-md-5 rounded-4"
                style={{ backgroundColor: "#ffffff", border: "1px solid var(--border-color)", borderRadius: "24px" }}
              >
                <div className="text-center mb-4">
                  <span
                    className="d-inline-flex align-items-center gap-2 px-3 py-1.5 rounded-pill fw-bold mb-3"
                    style={{ backgroundColor: "var(--bg-alt)", color: "var(--brand-action)", fontSize: "12px", border: "1px solid var(--accent-mint)" }}
                  >
                    <i className="fa-solid fa-plus-circle"></i> إعداد دفعة جديدة
                  </span>
                  <h2 className="fw-black mb-2" style={{ color: "var(--brand-primary)" }}>
                    إنشاء دفعة تدريبية جديدة
                  </h2>
                  <p className="text-muted small mb-0">حدد المعايير الأساسية ومواعيد البداية والختام ومتطلبات التخرج.</p>
                </div>

                {errorMsg && (
                  <div className="alert alert-danger rounded-3 text-center small mb-4">
                    <i className="fa-solid fa-triangle-exclamation me-1"></i> {errorMsg}
                  </div>
                )}

                <form onSubmit={handleSubmit}>
                  {/* Basic Round Information */}
                  <h5 className="fw-bold mb-3 pb-2 border-bottom" style={{ color: "var(--brand-primary)" }}>
                    1. البيانات الأساسية للدفعة
                  </h5>

                  <div className="row g-3 mb-4">
                    <div className="col-md-4">
                      <label className="form-label small fw-bold">رقم الدفعة (اختياري / يولد تلقائياً)</label>
                      <input
                        type="number"
                        className="form-control"
                        placeholder="مثال: 3"
                        value={formData.round_number}
                        onChange={(e) => setFormData({ ...formData, round_number: e.target.value })}
                      />
                    </div>

                    <div className="col-md-8">
                      <label className="form-label small fw-bold">عنوان الدفعة التدريبية *</label>
                      <input
                        type="text"
                        required
                        className="form-control"
                        placeholder="مثال: الدفعة الثالثة المكثفة - ربيع 2026"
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
                      <label className="form-label small fw-bold">السعة الاستيعابية (عدد المقاعد) *</label>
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
                      <label className="form-label small fw-bold">تاريخ وتوقيت البدء *</label>
                      <input
                        type="datetime-local"
                        required
                        className="form-control"
                        value={formData.start_date}
                        onChange={(e) => setFormData({ ...formData, start_date: e.target.value })}
                      />
                    </div>

                    <div className="col-md-6">
                      <label className="form-label small fw-bold">تاريخ وتوقيت الختام *</label>
                      <input
                        type="datetime-local"
                        required
                        className="form-control"
                        value={formData.end_date}
                        onChange={(e) => setFormData({ ...formData, end_date: e.target.value })}
                      />
                    </div>
                  </div>

                  {/* Project Requirements Toggle */}
                  <div className="p-3.5 rounded-3 mb-4" style={{ backgroundColor: "var(--bg-alt)", border: "1px solid var(--border-color)" }}>
                    <div className="form-check form-switch d-flex align-items-center gap-3">
                      <input
                        className="form-check-input ms-0"
                        type="checkbox"
                        role="switch"
                        id="projectRequiredSwitch"
                        checked={formData.is_project_required}
                        onChange={(e) => setFormData({ ...formData, is_project_required: e.target.checked })}
                      />
                      <label className="form-check-label fw-bold" htmlFor="projectRequiredSwitch" style={{ color: "var(--brand-primary)" }}>
                        تفعيل متطلب مشروع التخرج للحصول على الشهادة
                      </label>
                    </div>
                  </div>

                  {/* Project Requirements Details */}
                  {formData.is_project_required && (
                    <div className="p-4 rounded-4 mb-4 border" style={{ backgroundColor: "var(--bg-page)" }}>
                      <h5 className="fw-bold mb-3 pb-2 border-bottom text-success">
                        2. معايير ومتطلبات مشروع التخرج
                      </h5>

                      <div className="row g-3">
                        <div className="col-md-12">
                          <label className="form-label small fw-bold">عنوان المشروع المطلوب *</label>
                          <input
                            type="text"
                            required
                            className="form-control"
                            value={formData.project_title}
                            onChange={(e) => setFormData({ ...formData, project_title: e.target.value })}
                          />
                        </div>

                        <div className="col-md-12">
                          <label className="form-label small fw-bold">وصف وتوجيهات المشروع</label>
                          <textarea
                            rows={3}
                            className="form-control"
                            value={formData.project_description}
                            onChange={(e) => setFormData({ ...formData, project_description: e.target.value })}
                          />
                        </div>

                        <div className="col-md-4">
                          <label className="form-label small fw-bold">عدد الصور الإلزامية *</label>
                          <input
                            type="number"
                            required
                            min="1"
                            className="form-control"
                            value={formData.required_images_count}
                            onChange={(e) => setFormData({ ...formData, required_images_count: e.target.value })}
                          />
                        </div>

                        <div className="col-md-4">
                          <label className="form-label small fw-bold">أقصى عدد للصور الاختيارية *</label>
                          <input
                            type="number"
                            required
                            min="0"
                            className="form-control"
                            value={formData.max_optional_images_count}
                            onChange={(e) => setFormData({ ...formData, max_optional_images_count: e.target.value })}
                          />
                        </div>

                        <div className="col-md-4">
                          <label className="form-label small fw-bold">الحد الأقصى للإعادات *</label>
                          <input
                            type="number"
                            required
                            min="0"
                            className="form-control"
                            value={formData.max_resubmissions}
                            onChange={(e) => setFormData({ ...formData, max_resubmissions: e.target.value })}
                          />
                        </div>

                        <div className="col-md-12">
                          <label className="form-label small fw-bold">نهاية فترة السماح لتسليم المشاريع (Grace Period End)</label>
                          <input
                            type="datetime-local"
                            className="form-control"
                            value={formData.grace_period_ends_at}
                            onChange={(e) => setFormData({ ...formData, grace_period_ends_at: e.target.value })}
                          />
                          <small className="text-muted">إذا تركت فارغة، تنتهي فرصة التسليم فور إغلاق الدفعة التدريبية.</small>
                        </div>
                      </div>
                    </div>
                  )}

                  <div className="d-flex justify-content-end gap-3 pt-3">
                    <Link href={`/admin/academy/courses/${courseUuid}/rounds`} className="btn btn-light border px-4 py-2.5 rounded-pill fw-bold text-muted">
                      إلغاء
                    </Link>
                    <button
                      type="submit"
                      disabled={loading}
                      className="btn_1 px-5 py-2.5 fw-bold"
                      style={{ backgroundColor: "var(--brand-action)" }}
                    >
                      {loading ? (
                        <>
                          <span className="spinner-border spinner-border-sm me-2" role="status"></span>
                          جاري الحفظ...
                        </>
                      ) : (
                        <>
                          <i className="fa-solid fa-check me-2"></i> حفظ وإنشاء الدفعة
                        </>
                      )}
                    </button>
                  </div>
                </form>
              </div>
            </div>
          </div>
        </div>
      </section>

      <Footer />
    </main>
  );
}
