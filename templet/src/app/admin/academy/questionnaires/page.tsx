"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import AdminNavigation from "@/components/admin/AdminNavigation";
import { EmptyState, PageHeader, PageShell } from "@/components/ui/PagePrimitives";
import { useFeedback } from "@/components/ui/FeedbackProvider";
import { normalizeApiError } from "@/lib/messages";

interface CourseItem {
  uuid: string;
  title: string;
  price: number;
}

interface QuestionItem {
  uuid: string;
  course_id?: number;
  version: string;
  question_text: string;
  question_type: "star_rating" | "single_choice" | "text";
  options: string[] | null;
  is_required: boolean;
  sort_order: number;
  is_active: boolean;
}

interface QuestionStat {
  question_uuid: string;
  question_text: string;
  question_type: string;
  total_answers: number;
  average_rating?: number;
  breakdown?: Record<string, number>;
}

interface AggregateStats {
  course_uuid: string;
  course_title: string;
  total_evaluations: number;
  questions: QuestionStat[];
}

export default function AdminQuestionnairesPage() {
  const feedback = useFeedback();
  const [courses, setCourses] = useState<CourseItem[]>([]);
  const [selectedCourseUuid, setSelectedCourseUuid] = useState<string>("");
  const [questions, setQuestions] = useState<QuestionItem[]>([]);
  const [stats, setStats] = useState<AggregateStats | null>(null);
  const [activeTab, setActiveTab] = useState<"builder" | "analytics">("builder");

  const [loadingCourses, setLoadingCourses] = useState<boolean>(true);
  const [loadingQuestions, setLoadingQuestions] = useState<boolean>(false);
  const [loadingStats, setLoadingStats] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string>("");
  const [successMsg, setSuccessMsg] = useState<string>("");

  // Create / Edit Modal State
  const [showModal, setShowModal] = useState<boolean>(false);
  const [editingQuestion, setEditingQuestion] = useState<QuestionItem | null>(null);
  const [modalText, setModalText] = useState<string>("");
  const [modalType, setModalType] = useState<"star_rating" | "single_choice" | "text">("star_rating");
  const [modalOptions, setModalOptions] = useState<string[]>(["ممتاز", "جيد جداً", "متوسط", "يحتاج تحسين"]);
  const [modalRequired, setModalRequired] = useState<boolean>(true);
  const [modalActive, setModalActive] = useState<boolean>(true);
  const [submitting, setSubmitting] = useState<boolean>(false);

  // Fetch courses list
  useEffect(() => {
    async function loadCourses() {
      setLoadingCourses(true);
      try {
        const res = await fetch("/api/v1/admin/courses");
        if (!res.ok) throw new Error("فشل تحميل قائمة الكورسات");
        const json = await res.json();
        const list = json.data || [];
        setCourses(list);
        if (list.length > 0) {
          setSelectedCourseUuid(list[0].uuid);
        }
      } catch (err: any) {
        setErrorMsg(err.message || "تعذر الاتصال بالخادم");
      } finally {
        setLoadingCourses(false);
      }
    }
    loadCourses();
  }, []);

  // Fetch questions for selected course
  const loadQuestions = async (courseUuid: string) => {
    if (!courseUuid) return;
    setLoadingQuestions(true);
    try {
      const res = await fetch(`/api/v1/admin/courses/${courseUuid}/questionnaires`);
      if (!res.ok) throw new Error("فشل تحميل أسئلة التقييم للكورس");
      const json = await res.json();
      setQuestions(json.data || []);
    } catch (err: any) {
      setErrorMsg(err.message);
    } finally {
      setLoadingQuestions(false);
    }
  };

  // Fetch stats for selected course
  const loadStats = async (courseUuid: string) => {
    if (!courseUuid) return;
    setLoadingStats(true);
    try {
      const res = await fetch(`/api/v1/admin/courses/${courseUuid}/questionnaires/stats`);
      if (!res.ok) throw new Error("فشل تحميل إحصائيات التقييم للكورس");
      const json = await res.json();
      setStats(json.data || null);
    } catch (err: any) {
      setErrorMsg(err.message);
    } finally {
      setLoadingStats(false);
    }
  };

  useEffect(() => {
    if (selectedCourseUuid) {
      setErrorMsg("");
      setSuccessMsg("");
      loadQuestions(selectedCourseUuid);
      loadStats(selectedCourseUuid);
    }
  }, [selectedCourseUuid]);

  const openCreateModal = () => {
    setEditingQuestion(null);
    setModalText("");
    setModalType("star_rating");
    setModalOptions(["ممتاز", "جيد جداً", "متوسط", "يحتاج تحسين"]);
    setModalRequired(true);
    setModalActive(true);
    setShowModal(true);
  };

  const openEditModal = (q: QuestionItem) => {
    setEditingQuestion(q);
    setModalText(q.question_text);
    setModalType(q.question_type);
    setModalOptions(q.options && q.options.length > 0 ? [...q.options] : ["نعم", "لا"]);
    setModalRequired(q.is_required);
    setModalActive(q.is_active);
    setShowModal(true);
  };

  const handleSaveQuestion = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!modalText.trim()) {
      feedback.warning("يرجى كتابة نص السؤال قبل الحفظ.");
      return;
    }

    setSubmitting(true);
    setErrorMsg("");
    try {
      const payload: any = {
        question_text: modalText.trim(),
        question_type: modalType,
        is_required: modalRequired,
        is_active: modalActive,
      };

      if (modalType === "single_choice") {
        const filtered = modalOptions.map((o) => o.trim()).filter(Boolean);
        if (filtered.length < 2) {
          feedback.warning("أسئلة الاختيار من متعدد تتطلب خيارين صالحين على الأقل.");
          setSubmitting(false);
          return;
        }
        payload.options = filtered;
      }

      let res;
      if (editingQuestion) {
        res = await fetch(`/api/v1/admin/courses/${selectedCourseUuid}/questionnaires/${editingQuestion.uuid}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
      } else {
        payload.sort_order = questions.length;
        res = await fetch(`/api/v1/admin/courses/${selectedCourseUuid}/questionnaires`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
      }

      if (!res.ok) {
        const json = await res.json();
        throw new Error(normalizeApiError(json, res.status).message);
      }

      setSuccessMsg(editingQuestion ? "تم تحديث السؤال بنجاح مع صيانة سلامة الإصدارات." : "تم إضافة السؤال بنجاح.");
      setShowModal(false);
      await loadQuestions(selectedCourseUuid);
      await loadStats(selectedCourseUuid);
    } catch (err: any) {
      feedback.error(err?.message || "تعذر حفظ السؤال. يرجى إعادة المحاولة.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (q: QuestionItem) => {
    const accepted = await feedback.confirm({
      title: "حذف السؤال",
      message: `سيتم حذف السؤال «${q.question_text}» أو تعطيله وفق حالة الاستبيان. هل تريد المتابعة؟`,
      confirmLabel: "حذف السؤال",
      destructive: true,
    });
    if (!accepted) return;

    try {
      const res = await fetch(`/api/v1/admin/courses/${selectedCourseUuid}/questionnaires/${q.uuid}`, {
        method: "DELETE",
      });
      if (!res.ok) {
        const json = await res.json();
        throw new Error(normalizeApiError(json, res.status).message);
      }
      setSuccessMsg("تم تحديث حالة السؤال أو حذفه بنجاح.");
      await loadQuestions(selectedCourseUuid);
      await loadStats(selectedCourseUuid);
    } catch (err: any) {
      feedback.error(err?.message || "تعذر حذف السؤال. يرجى إعادة المحاولة.");
    }
  };

  const handleMove = async (index: number, direction: "up" | "down") => {
    const targetIndex = direction === "up" ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= questions.length) return;

    const reordered = [...questions];
    const [moved] = reordered.splice(index, 1);
    reordered.splice(targetIndex, 0, moved);

    setQuestions(reordered);

    try {
      await fetch(`/api/v1/admin/courses/${selectedCourseUuid}/questionnaires/reorder`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          question_uuids: reordered.map((q) => q.uuid),
        }),
      });
    } catch {
      // Revert if failed
      loadQuestions(selectedCourseUuid);
    }
  };

  const selectedCourse = courses.find((c) => c.uuid === selectedCourseUuid);

  return (
    <PageShell className="admin-questionnaires-page">
        <AdminNavigation
          currentSection="questionnaires"
          breadcrumbs={[{ label: "نماذج التقييم والاستبيانات" }]}
        />

        <PageHeader
          eyebrow="استبيانات الجودة والاعتماد"
          eyebrowIcon="fa-solid fa-clipboard-check"
          title="نماذج تقييم الكورسات واستبيانات التخرج"
          description="بناء استبيانات الرأي، متابعة رضا المتدربين، وتحليل جودة الدورات التدريبية المعتمدة قبل إصدار الشهادات."
          actions={
            <button
              onClick={openCreateModal}
              disabled={!selectedCourseUuid}
              className="ui-btn ui-btn-primary"
            >
              <i className="fa-solid fa-plus" aria-hidden="true" />
              إضافة سؤال جديد
            </button>
          }
        />

        {/* Alerts */}
        {errorMsg && (
          <div className="alert alert-danger rounded-4 shadow-sm mb-4 d-flex justify-content-between align-items-center">
            <div>
              <i className="fa-solid fa-triangle-exclamation me-2"></i> {errorMsg}
            </div>
            <button type="button" className="btn-close" onClick={() => setErrorMsg("")}></button>
          </div>
        )}
        {successMsg && (
          <div className="alert alert-success rounded-4 shadow-sm mb-4 d-flex justify-content-between align-items-center">
            <div>
              <i className="fa-solid fa-circle-check me-2"></i> {successMsg}
            </div>
            <button type="button" className="btn-close" onClick={() => setSuccessMsg("")}></button>
          </div>
        )}

        {/* Course Selector Card */}
        <div className="auth-card p-3">
          <div className="row align-items-center g-3">
            <div className="col-12 col-md-5">
              <label className="form-label small fw-bold text-muted mb-1">
                <i className="fa-solid fa-graduation-cap me-1"></i> اختر الكورس التدريبي لإدارة استبيانه:
              </label>
              <select
                className="form-select fw-bold"
                value={selectedCourseUuid}
                onChange={(e) => setSelectedCourseUuid(e.target.value)}
                disabled={loadingCourses}
              >
                {courses.map((c) => (
                  <option key={c.uuid} value={c.uuid}>
                    {c.title}
                  </option>
                ))}
              </select>
            </div>

            <div className="col-12 col-md-7 d-flex justify-content-md-end align-items-center gap-2">
              <div className="btn-group bg-light p-1 rounded-pill" role="group">
                <button
                  type="button"
                  className={`btn rounded-pill px-4 py-1.5 small fw-bold ${
                    activeTab === "builder" ? "btn-success text-white shadow-sm" : "btn-light text-muted"
                  }`}
                  onClick={() => setActiveTab("builder")}
                >
                  <i className="fa-solid fa-pen-ruler me-1.5"></i> بناء وتعديل الأسئلة ({questions.length})
                </button>
                <button
                  type="button"
                  className={`btn rounded-pill px-4 py-1.5 small fw-bold ${
                    activeTab === "analytics" ? "btn-success text-white shadow-sm" : "btn-light text-muted"
                  }`}
                  onClick={() => setActiveTab("analytics")}
                >
                  <i className="fa-solid fa-chart-column me-1.5"></i> تقرير التحليلات ({stats?.total_evaluations || 0})
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* TAB 1: Questions Builder */}
        {activeTab === "builder" && (
          <div className="card border-0 shadow-sm rounded-4 overflow-hidden mb-4" style={{ backgroundColor: "#ffffff" }}>
            <div className="card-header bg-white border-0 py-3 px-4 d-flex justify-content-between align-items-center">
              <div>
                <h5 className="fw-bold mb-0" style={{ color: "var(--brand-primary)" }}>
                  أسئلة استبيان: {selectedCourse?.title || "الكورس المحدد"}
                </h5>
                <span className="text-muted small">
                  تظهر هذه الأسئلة للمتدرب فور إصدار شهادته كخطوة إلزامية لاعتماد تقييم الدورة.
                </span>
              </div>
              <span className="badge bg-light text-dark border px-3 py-1.5 rounded-pill">
                {questions.filter((q) => q.is_active).length} سؤال نشط
              </span>
            </div>

            <div className="p-4 pt-0">
              {loadingQuestions ? (
                <div className="text-center py-5 text-muted">
                  <div className="spinner-border text-success spinner-border-sm me-2" role="status"></div>
                  جاري تحميل نماذج الأسئلة...
                </div>
              ) : questions.length === 0 ? (
                <div className="text-center py-5 text-muted border rounded-4 bg-light">
                  <i className="fa-solid fa-clipboard-question fs-1 mb-2 d-block text-secondary"></i>
                  <h6 className="fw-bold text-dark">لا توجد أسئلة مضافة لهذا الكورس بعد</h6>
                  <p className="small mb-3">ابدأ بإضافة أول سؤال تقييم لقياس رضا الطلاب عن محتوى الكورس والمشرفين.</p>
                  <button onClick={openCreateModal} className="btn btn-sm btn-success rounded-pill px-4">
                    <i className="fa-solid fa-plus me-1"></i> إضافة أول سؤال
                  </button>
                </div>
              ) : (
                <div className="d-flex flex-column gap-3">
                  {questions.map((q, idx) => (
                    <div
                      key={q.uuid}
                      className={`card border rounded-3 p-3 transition-all ${
                        q.is_active ? "border-light-subtle shadow-xs" : "border-danger-subtle bg-light text-muted opacity-75"
                      }`}
                    >
                      <div className="d-flex flex-column flex-md-row justify-content-between align-items-md-center gap-3">
                        <div className="d-flex align-items-center gap-3">
                          {/* Reordering Controls */}
                          <div className="d-flex flex-column gap-1">
                            <button
                              type="button"
                              onClick={() => handleMove(idx, "up")}
                              disabled={idx === 0}
                              className="btn btn-sm btn-light p-1 rounded"
                              style={{ width: "24px", height: "24px", lineHeight: "1" }}
                              title="تحريك لأعلى"
                            >
                              <i className="fa-solid fa-chevron-up small"></i>
                            </button>
                            <button
                              type="button"
                              onClick={() => handleMove(idx, "down")}
                              disabled={idx === questions.length - 1}
                              className="btn btn-sm btn-light p-1 rounded"
                              style={{ width: "24px", height: "24px", lineHeight: "1" }}
                              title="تحريك لأسفل"
                            >
                              <i className="fa-solid fa-chevron-down small"></i>
                            </button>
                          </div>

                          <span className="badge bg-light text-secondary border px-2.5 py-1.5 rounded-pill font-monospace">
                            #{idx + 1}
                          </span>

                          <div>
                            <div className="d-flex flex-wrap align-items-center gap-2 mb-1">
                              <h6 className="fw-bold mb-0 text-dark">{q.question_text}</h6>
                              {q.is_required && (
                                <span className="badge bg-danger-subtle text-danger px-2 py-0.5 rounded-pill" style={{ fontSize: "10.5px" }}>
                                  إلزامي
                                </span>
                              )}
                              <span className="badge bg-info-subtle text-info-emphasis px-2 py-0.5 rounded-pill font-monospace" style={{ fontSize: "10.5px" }}>
                                إصدار v{q.version}
                              </span>
                              {!q.is_active && (
                                <span className="badge bg-secondary text-white px-2 py-0.5 rounded-pill" style={{ fontSize: "10.5px" }}>
                                  معطل / مؤرشف
                                </span>
                              )}
                            </div>

                            <div className="d-flex align-items-center gap-3 text-muted small" style={{ fontSize: "12px" }}>
                              <span>
                                نوع السؤال:{" "}
                                <strong>
                                  {q.question_type === "star_rating" && "تقييم بالنجوم (1 - 5)"}
                                  {q.question_type === "single_choice" && "اختيار من متعدد (خيارات محددة)"}
                                  {q.question_type === "text" && "نص كتابي حر"}
                                </strong>
                              </span>
                              {q.options && q.options.length > 0 && (
                                <span>
                                  الخيارات: <em>{q.options.join(" | ")}</em>
                                </span>
                              )}
                            </div>
                          </div>
                        </div>

                        {/* Actions */}
                        <div className="d-flex align-items-center gap-2 self-start self-md-center">
                          <button
                            onClick={() => openEditModal(q)}
                            className="btn btn-sm btn-outline-primary rounded-pill px-3 py-1"
                          >
                            <i className="fa-solid fa-pen-to-square me-1"></i> تعديل
                          </button>
                          <button
                            onClick={() => handleDelete(q)}
                            className="btn btn-sm btn-outline-danger rounded-pill px-3 py-1"
                          >
                            <i className="fa-solid fa-trash me-1"></i> حذف
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 2: Analytics & Reports */}
        {activeTab === "analytics" && (
          <div className="card border-0 shadow-sm rounded-4 p-4 mb-4" style={{ backgroundColor: "#ffffff" }}>
            <div className="d-flex justify-content-between align-items-center mb-4 pb-2 border-bottom">
              <div>
                <h5 className="fw-bold mb-1" style={{ color: "var(--brand-primary)" }}>
                  تحليلات ونتائج الاستبيان: {selectedCourse?.title}
                </h5>
                <span className="text-muted small">
                  تجميع إحصائي دقيق لكافة إجابات المتدربين المسجلة في قاعدة البيانات.
                </span>
              </div>
              <div className="text-end">
                <span className="display-6 fw-bold text-success">{stats?.total_evaluations || 0}</span>
                <span className="text-muted small d-block">إجمالي التقييمات المكتملة</span>
              </div>
            </div>

            {loadingStats ? (
              <div className="text-center py-5 text-muted">
                <div className="spinner-border text-success spinner-border-sm me-2" role="status"></div>
                جاري تجميع التقارير الإحصائية...
              </div>
            ) : !stats || stats.questions.length === 0 ? (
              <div className="text-center py-5 text-muted">لا توجد إحصائيات تقييم مسجلة بعد لهذا الكورس.</div>
            ) : (
              <div className="row g-4">
                {stats.questions.map((sq, i) => (
                  <div key={sq.question_uuid || i} className="col-12 col-md-6">
                    <div className="card border bg-light rounded-4 p-3 h-100">
                      <div className="d-flex justify-content-between align-items-start mb-2">
                        <h6 className="fw-bold mb-0 text-dark flex-grow-1">{sq.question_text}</h6>
                        <span className="badge bg-secondary px-2 py-1 rounded-pill small ms-2">
                          {sq.total_answers} إجابة
                        </span>
                      </div>

                      {sq.question_type === "star_rating" && (
                        <div className="mt-3">
                          <div className="d-flex align-items-baseline gap-2 mb-2">
                            <span className="display-6 fw-bold text-warning">{sq.average_rating || 0}</span>
                            <span className="text-muted small">/ 5.0 نجوم</span>
                          </div>
                          <div className="progress" style={{ height: "10px" }}>
                            <div
                              className="progress-bar bg-warning"
                              role="progressbar"
                              style={{ width: `${((sq.average_rating || 0) / 5) * 100}%` }}
                            ></div>
                          </div>
                        </div>
                      )}

                      {sq.question_type === "single_choice" && sq.breakdown && (
                        <div className="mt-3 d-flex flex-column gap-2">
                          {Object.entries(sq.breakdown).map(([opt, count]) => {
                            const pct = sq.total_answers > 0 ? Math.round((count / sq.total_answers) * 100) : 0;
                            return (
                              <div key={opt}>
                                <div className="d-flex justify-content-between small mb-1">
                                  <span>{opt}</span>
                                  <span className="fw-bold">
                                    {count} ({pct}%)
                                  </span>
                                </div>
                                <div className="progress" style={{ height: "8px" }}>
                                  <div
                                    className="progress-bar bg-success"
                                    role="progressbar"
                                    style={{ width: `${pct}%` }}
                                  ></div>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}

                      {sq.question_type === "text" && (
                        <div className="mt-3 text-muted small">
                          <i className="fa-solid fa-message me-1 text-info"></i> تم جمع إجابات نصية نوعية للمراجعة الأكاديمية المستمرة.
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Modal: Create / Edit Question */}
        {showModal && (
          <div className="modal show d-block" tabIndex={-1} style={{ backgroundColor: "rgba(0,0,0,0.5)" }}>
            <div className="modal-dialog modal-dialog-centered modal-lg">
              <div className="modal-content rounded-4 border-0 shadow">
                <form onSubmit={handleSaveQuestion}>
                  <div className="modal-header border-0 pb-0">
                    <h5 className="modal-title fw-bold">
                      {editingQuestion ? "تعديل سؤال التقييم" : "إضافة سؤال تقييم جديد للكورس"}
                    </h5>
                    <button
                      type="button"
                      className="btn-close ms-0 me-auto"
                      onClick={() => setShowModal(false)}
                    ></button>
                  </div>
                  <div className="modal-body">
                    {editingQuestion && (
                      <div className="alert alert-info small rounded-3 mb-3">
                        <i className="fa-solid fa-shield-halved me-1"></i>
                        <strong>مبدأ حصانة التقييمات:</strong> إذا كان السؤال يحتوي على تقييمات سابقة مسجلة، فإن تعديل نص السؤال أو نوعه سينشئ تلقائياً إصداراً جديداً (v2.0) مع أرشفة السؤال الحالي للحفاظ على صحة التقييمات السابقة.
                      </div>
                    )}

                    <div className="mb-3">
                      <label className="form-label fw-bold small">نص السؤال *</label>
                      <input
                        type="text"
                        className="form-control"
                        placeholder="مثال: كيف تقيم وضوح الشرح النظري في محاضرات الكورس؟"
                        value={modalText}
                        onChange={(e) => setModalText(e.target.value)}
                        required
                      />
                    </div>

                    <div className="row g-3 mb-3">
                      <div className="col-12 col-md-6">
                        <label className="form-label fw-bold small">نوع السؤال</label>
                        <select
                          className="form-select"
                          value={modalType}
                          onChange={(e: any) => setModalType(e.target.value)}
                        >
                          <option value="star_rating">تقييم بالنجوم (1 - 5 نجوم)</option>
                          <option value="single_choice">اختيار من متعدد (Single Choice)</option>
                          <option value="text">نص كتابي حر (Free Text)</option>
                        </select>
                      </div>

                      <div className="col-12 col-md-6 d-flex align-items-center gap-4 pt-4">
                        <div className="form-check form-switch">
                          <input
                            className="form-check-input"
                            type="checkbox"
                            id="reqCheck"
                            checked={modalRequired}
                            onChange={(e) => setModalRequired(e.target.checked)}
                          />
                          <label className="form-check-label small fw-bold" htmlFor="reqCheck">
                            سؤال إلزامي
                          </label>
                        </div>

                        <div className="form-check form-switch">
                          <input
                            className="form-check-input"
                            type="checkbox"
                            id="actCheck"
                            checked={modalActive}
                            onChange={(e) => setModalActive(e.target.checked)}
                          />
                          <label className="form-check-label small fw-bold" htmlFor="actCheck">
                            مفعل ونشط
                          </label>
                        </div>
                      </div>
                    </div>

                    {modalType === "single_choice" && (
                      <div className="card bg-light border p-3 rounded-3 mb-3">
                        <label className="form-label fw-bold small text-dark mb-2">
                          خيارات الإجابة (خيارات محددة):
                        </label>
                        {modalOptions.map((opt, i) => (
                          <div key={i} className="input-group input-group-sm mb-2">
                            <input
                              type="text"
                              className="form-control"
                              value={opt}
                              onChange={(e) => {
                                const next = [...modalOptions];
                                next[i] = e.target.value;
                                setModalOptions(next);
                              }}
                              placeholder={`الخيار ${i + 1}`}
                            />
                            {modalOptions.length > 2 && (
                              <button
                                type="button"
                                className="btn btn-outline-danger"
                                onClick={() => setModalOptions(modalOptions.filter((_, idx) => idx !== i))}
                              >
                                <i className="fa-solid fa-xmark"></i>
                              </button>
                            )}
                          </div>
                        ))}
                        <button
                          type="button"
                          onClick={() => setModalOptions([...modalOptions, ""])}
                          className="btn btn-sm btn-outline-secondary self-start rounded-pill px-3 mt-1"
                        >
                          <i className="fa-solid fa-plus me-1"></i> إضافة خيار آخر
                        </button>
                      </div>
                    )}
                  </div>
                  <div className="modal-footer border-0 pt-0">
                    <button
                      type="button"
                      className="btn btn-light rounded-pill px-4"
                      onClick={() => setShowModal(false)}
                      disabled={submitting}
                    >
                      إلغاء
                    </button>
                    <button
                      type="submit"
                      className="btn btn-success rounded-pill px-4 fw-bold"
                      disabled={submitting}
                    >
                      {submitting ? "جاري الحفظ..." : "حفظ السؤال"}
                    </button>
                  </div>
                </form>
              </div>
            </div>
          </div>
        )}
    </PageShell>
  );
}
