"use client";

import { useEffect, useState, use } from "react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { apiRequest } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";

interface InvitationData {
  valid: boolean;
  link_name?: string;
  expires_at?: string;
  is_expired?: boolean;
  is_revoked?: boolean;
  is_suspended?: boolean;
  is_round_full?: boolean;
  course: {
    uuid: string;
    title: string;
    description?: string;
  };
  round: {
    uuid: string;
    round_number: number;
    title: string;
    type: string;
    status: string;
    start_date?: string;
    end_date?: string;
    capacity: number;
    enrolled_count: number;
    remaining_seats: number;
    status_notice?: string;
  };
  student?: {
    is_enrolled: boolean;
    enrollment_status?: string | null;
  };
}

export default function InvitationPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = use(params);
  const router = useRouter();
  const { user } = useAuth();
  const isAuth = !!user;

  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<InvitationData | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [enrolling, setEnrolling] = useState(false);
  const [enrollSuccess, setEnrollSuccess] = useState<string | null>(null);

  useEffect(() => {

    async function loadInvitation() {
      setLoading(true);
      setErrorMsg(null);
      const res = await apiRequest<{ data: InvitationData }>(`/v1/invitations/${token}`);
      if (res.ok && res.data?.data) {
        setData(res.data.data);
      } else {
        setErrorMsg(res.message || "رابط الدعوة غير صالح أو غير موجود.");
      }
      setLoading(false);
    }

    loadInvitation();
  }, [token]);

  const handleEnroll = async () => {
    if (!isAuth) {
      router.push(`/signin?redirect=/invitation/${token}`);
      return;
    }

    setEnrolling(true);
    setErrorMsg(null);
    const res = await apiRequest(`/v1/invitations/${token}/enroll`, {
      method: "POST",
    });

    setEnrolling(false);
    if (res.ok) {
      setEnrollSuccess(res.data?.message || "تم تسجيلك وحجز مقعدك بنجاح بالدفعة!");
      setTimeout(() => {
        router.push("/user/dashboard");
      }, 1500);
    } else {
      setErrorMsg(res.message || "تعذر إتمام التسجيل.");
    }
  };

  return (
    <main className="main-wrapper" dir="rtl">
      <Header />

      <section className="section_padding" style={{ backgroundColor: "var(--bg-page)", minHeight: "80vh" }}>
        <div className="container">
          <div className="row justify-content-center">
            <div className="col-lg-7 col-md-9">
              {loading ? (
                <div className="card border-0 shadow-sm p-5 text-center rounded-4">
                  <div className="spinner-border text-success mx-auto mb-3" role="status"></div>
                  <p className="text-muted small">جاري التحقق من بيانات رابط الدعوة...</p>
                </div>
              ) : errorMsg && !data ? (
                <div
                  className="card border-0 shadow-sm p-4 p-md-5 text-center rounded-4"
                  style={{ border: "1px solid var(--border-color)", backgroundColor: "#ffffff" }}
                >
                  <div
                    className="mx-auto mb-3 d-flex align-items-center justify-content-center rounded-circle"
                    style={{
                      width: "70px",
                      height: "70px",
                      backgroundColor: "#fdf2f2",
                      color: "#dc3545",
                      fontSize: "30px",
                    }}
                  >
                    <i className="fa-solid fa-link-slash"></i>
                  </div>
                  <h3 className="fw-bold text-danger mb-2">رابط الدعوة غير متاح</h3>
                  <p className="text-muted small mb-4">{errorMsg}</p>
                  <Link href="/" className="btn_1 mx-auto">
                    العودة للرئيسية
                  </Link>
                </div>
              ) : data ? (
                <div
                  className="card border-0 shadow-sm p-4 p-md-5 rounded-4 position-relative overflow-hidden"
                  style={{
                    backgroundColor: "#ffffff",
                    border: "1px solid var(--border-color)",
                    borderRadius: "24px",
                  }}
                >
                  {/* Top Header Badge */}
                  <div className="text-center mb-4">
                    <span
                      className="d-inline-flex align-items-center gap-2 px-3 py-1.5 rounded-pill fw-bold mb-3"
                      style={{
                        backgroundColor: "var(--bg-alt)",
                        color: "var(--brand-action)",
                        fontSize: "12px",
                        border: "1px solid var(--accent-mint)",
                      }}
                    >
                      <i className="fa-solid fa-graduation-cap"></i>
                      المكتب الفني لأعمال اللاندسكيب • دعوة رسمية معتمدة
                    </span>

                    <h2 className="fw-black mb-2" style={{ color: "var(--brand-primary)" }}>
                      {data.course.title}
                    </h2>
                    <p className="text-muted small mb-2">
                      {data.round.title} (الدفعة #{data.round.round_number})
                    </p>

                    {data.link_name && (
                      <span className="badge bg-light text-muted border px-2.5 py-1">
                        <i className="fa-solid fa-tag me-1"></i> {data.link_name}
                      </span>
                    )}
                  </div>

                  {/* Expired / Revoked / Suspended Alert */}
                  {!data.valid && (
                    <div className="alert alert-danger rounded-3 text-center small mb-4">
                      <i className="fa-solid fa-triangle-exclamation me-1"></i>
                      {data.is_expired
                        ? "انتهت صلاحية رابط الدعوة هذا."
                        : data.is_suspended
                        ? "تم تعليق هذا الرابط مؤقتاً من قِبل إدارة الأكاديمية."
                        : data.is_revoked
                        ? "تم إلغاء رابط الدعوة هذا نهائياً."
                        : data.is_round_full
                        ? "اكتملت المقاعد المتاحة لهذه الدفعة بالكامل."
                        : "رابط الدعوة غير صالح للاستخدام حالياً."}
                    </div>
                  )}

                  {/* Draft Round Notice (Approved Explicit Wording) */}
                  {data.round.status === "draft" && (
                    <div
                      className="p-3.5 rounded-3 mb-4 text-end"
                      style={{
                        backgroundColor: "#fffbeb",
                        border: "1px solid #fde68a",
                        color: "#92400e",
                        fontSize: "13px",
                      }}
                    >
                      <div className="fw-bold mb-1 d-flex align-items-center gap-1.5 text-amber-900">
                        <i className="fa-solid fa-circle-info text-warning"></i>
                        تنبيه هام حول موعد التفعيل:
                      </div>
                      <div className="text-muted-dark leading-relaxed">
                        هذا الفوج قيد الإعداد (مسودة). يمكنك التسجيل الآن لحجز مقعدك، وستتاح المواد والدروس فور تفعيل الفوج رسمياً.
                        يمكنك تأكيد مقعدك الآن، وسيتاح محتوى الدروس فور اعتماد التفعيل الإداري من قبل الأكاديمية.
                      </div>
                    </div>
                  )}

                  {/* Metadata Grid */}
                  <div className="row g-3 mb-4 text-center">
                    <div className="col-6">
                      <div className="p-3 rounded-3" style={{ backgroundColor: "var(--bg-alt)", border: "1px solid var(--border-color)" }}>
                        <div className="text-muted small mb-1">نوع التدريب</div>
                        <div className="fw-bold" style={{ color: "var(--brand-primary)" }}>
                          <i className="fa-solid fa-video me-1 text-success"></i> أونلاين تفاعلي
                        </div>
                      </div>
                    </div>
                    <div className="col-6">
                      <div className="p-3 rounded-3" style={{ backgroundColor: "var(--bg-alt)", border: "1px solid var(--border-color)" }}>
                        <div className="text-muted small mb-1">المقاعد الشاغرة</div>
                        <div className="fw-bold text-success">
                          <i className="fa-solid fa-chair me-1"></i> {data.round.remaining_seats} مقعد متاح
                        </div>
                      </div>
                    </div>
                    <div className="col-6">
                      <div className="p-3 rounded-3" style={{ backgroundColor: "var(--bg-page)", border: "1px solid var(--border-color)" }}>
                        <div className="text-muted small mb-1">تاريخ البدء</div>
                        <div className="fw-bold small" style={{ color: "var(--brand-primary)" }}>
                          {data.round.start_date?.slice(0, 10) || "يحدد لاحقاً"}
                        </div>
                      </div>
                    </div>
                    <div className="col-6">
                      <div className="p-3 rounded-3" style={{ backgroundColor: "var(--bg-page)", border: "1px solid var(--border-color)" }}>
                        <div className="text-muted small mb-1">تاريخ الختام</div>
                        <div className="fw-bold small" style={{ color: "var(--brand-primary)" }}>
                          {data.round.end_date?.slice(0, 10) || "يحدد لاحقاً"}
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Feedback Messages */}
                  {enrollSuccess && (
                    <div className="alert alert-success rounded-3 text-center small mb-3">
                      <i className="fa-solid fa-circle-check me-1"></i> {enrollSuccess}
                    </div>
                  )}
                  {errorMsg && (
                    <div className="alert alert-danger rounded-3 text-center small mb-3">
                      <i className="fa-solid fa-circle-exclamation me-1"></i> {errorMsg}
                    </div>
                  )}

                  {/* Enrollment Action Buttons */}
                  {data.student?.is_enrolled ? (
                    <div className="text-center p-3 rounded-3 bg-light border">
                      <span className="text-success fw-bold d-block mb-2">
                        <i className="fa-solid fa-circle-check me-1"></i> أنت مسجل بالفعل في هذه الدفعة
                      </span>
                      <Link href="/user/dashboard" className="btn_1">
                        الانتقال للوحة المتابعة
                      </Link>
                    </div>
                  ) : data.valid ? (
                    isAuth ? (
                      <button
                        onClick={handleEnroll}
                        disabled={enrolling}
                        className="btn_1 w-100 py-3 text-center fw-bold fs-6"
                        style={{ backgroundColor: "var(--brand-action)" }}
                      >
                        {enrolling ? (
                          <>
                            <span className="spinner-border spinner-border-sm me-2" role="status" aria-hidden="true"></span>
                            جاري تأكيد التسجيل...
                          </>
                        ) : (
                          <>
                            <i className="fa-solid fa-circle-check me-2"></i>
                            تأكيد الانضمام وحجز مقعدك بالدفعة
                          </>
                        )}
                      </button>
                    ) : (
                      <div className="d-flex flex-column flex-sm-row gap-3 pt-2">
                        <Link
                          href={`/signin?redirect=/invitation/${token}`}
                          className="btn_1 flex-fill text-center py-2.5"
                          style={{ backgroundColor: "var(--brand-action)" }}
                        >
                          <i className="fa-solid fa-arrow-right-to-bracket me-1"></i>
                          تسجيل الدخول لحسابك
                        </Link>
                        <Link
                          href={`/signup?redirect=/invitation/${token}`}
                          className="btn btn-outline-secondary flex-fill text-center py-2.5 rounded-pill fw-bold"
                        >
                          إنشاء حساب متدرب جديد
                        </Link>
                      </div>
                    )
                  ) : null}
                </div>
              ) : null}
            </div>
          </div>
        </div>
      </section>

      <Footer />
    </main>
  );
}
