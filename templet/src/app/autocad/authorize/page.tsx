"use client";

import { Suspense, useState, useEffect } from "react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { useSearchParams, useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth-context";
import { apiRequest } from "@/lib/api";
import Link from "next/link";

function AutocadAuthorizeContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const { user, loading: authLoading, logout } = useAuth();

  const rawCode = searchParams.get("code") || "";
  const code = rawCode.trim().toUpperCase();

  const [submitting, setSubmitting] = useState(false);
  const [rejecting, setRejecting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const isValidCode = /^[A-F0-9]{10}$/.test(code);

  useEffect(() => {
    if (!authLoading && !user) {
      const redirectUrl = code
        ? `/signin?redirect=${encodeURIComponent(`/autocad/authorize?code=${code}`)}`
        : "/signin";
      router.push(redirectUrl);
    }
  }, [user, authLoading, code, router]);

  const handleApprove = async () => {
    if (!isValidCode) return;
    setSubmitting(true);
    setErrorMsg(null);

    const res = await apiRequest<{ status: string; message: string }>("/v1/autocad/auth/approve", {
      method: "POST",
      body: JSON.stringify({ code }),
    });

    if (res.ok) {
      router.push("/autocad/approved");
    } else {
      if (res.status === 410) {
        setErrorMsg("رمز الربط هذا منتهي الصلاحية أو تم استخدامه مسبقاً (410 Expired). يرجى بدء الربط مجدداً من داخل AutoCAD.");
      } else if (res.status === 403) {
        setErrorMsg("عذراً، هذا الحساب معطل حالياً ولا يمكن ربطه (403 Forbidden).");
      } else {
        setErrorMsg(res.message || "تعذر إتمام عملية الربط. يرجى المحاولة مرة أخرى.");
      }
      setSubmitting(false);
    }
  };

  const handleReject = async () => {
    if (!isValidCode) return;
    setRejecting(true);
    setErrorMsg(null);

    await apiRequest("/v1/autocad/auth/reject", {
      method: "POST",
      body: JSON.stringify({ code }),
    });

    router.push("/user/dashboard");
  };

  const handleLogout = async () => {
    await logout();
    router.push(`/signin?redirect=${encodeURIComponent(`/autocad/authorize?code=${code}`)}`);
  };

  if (authLoading) {
    return (
      <div className="text-center py-5">
        <div className="spinner-border text-warning" role="status"></div>
        <p className="mt-3 text-muted">جاري التحقق من الجلسة...</p>
      </div>
    );
  }

  if (!user) {
    return null; // Will redirect in useEffect
  }

  return (
    <div className="container py-5" dir="rtl">
      <div
        className="card mx-auto shadow-lg border-0 overflow-hidden"
        style={{
          maxWidth: "580px",
          borderRadius: "20px",
          backgroundColor: "#0d1322",
          border: "1px solid rgba(201, 150, 58, 0.2)",
        }}
      >
        {/* Header Ribbon */}
        <div
          className="p-4 text-center border-bottom border-secondary border-opacity-25"
          style={{ background: "linear-gradient(180deg, rgba(201, 150, 58, 0.12) 0%, transparent 100%)" }}
        >
          <div
            className="d-inline-flex align-items-center justify-content-center mb-3 rounded-circle"
            style={{ width: "64px", height: "64px", backgroundColor: "rgba(201, 150, 58, 0.15)", color: "#c9963a" }}
          >
            <i className="fa-solid fa-compass-drafting fa-2x"></i>
          </div>
          <h3 className="text-white fw-bold mb-1">ربط إضافة AutoCAD</h3>
          <p className="text-muted small mb-0">مكتبة أدوات المكتب الفني لأعمال اللاندسكيب</p>
        </div>

        <div className="card-body p-4 p-md-5">
          {/* User Account Info */}
          <div
            className="p-3 mb-4 rounded-3 d-flex align-items-center justify-content-between"
            style={{ backgroundColor: "rgba(255, 255, 255, 0.04)", border: "1px solid rgba(255, 255, 255, 0.08)" }}
          >
            <div>
              <span className="text-muted small d-block mb-1">الحساب المسجل حالياً:</span>
              <span className="text-white fw-bold d-block">{user.name}</span>
              <span className="text-muted small" dir="ltr">{user.email}</span>
            </div>
            <button
              onClick={handleLogout}
              className="btn btn-sm btn-outline-secondary text-nowrap"
              style={{ fontSize: "12px", borderRadius: "8px" }}
              title="تسجيل الخروج لربط حساب مختلف"
            >
              تبديل الحساب
            </button>
          </div>

          {!isValidCode ? (
            <div className="alert alert-danger text-center p-3 rounded-3 mb-4" role="alert">
              <i className="fa-solid fa-triangle-exclamation me-2"></i>
              <strong>رمز الربط غير صالح أو مفقود.</strong>
              <div className="small mt-1">تأكد من فتح الرابط الصحيح من داخل إضافة AutoCAD.</div>
            </div>
          ) : (
            <>
              {errorMsg && (
                <div className="alert alert-danger p-3 rounded-3 mb-4 text-start" role="alert">
                  <i className="fa-solid fa-circle-xmark me-2"></i>
                  {errorMsg}
                </div>
              )}

              {/* Code Display */}
              <div className="text-center mb-4">
                <p className="text-muted small mb-2">
                  وافق فقط إذا بدأت تسجيل الدخول من داخل AutoCAD وكان الرمز التالي مطابقاً للظاهر في البرنامج:
                </p>
                <div
                  className="p-3 rounded-3 text-center my-3"
                  style={{
                    backgroundColor: "#070a12",
                    border: "2px dashed #c9963a",
                    letterSpacing: "4px",
                    fontFamily: "monospace",
                    fontSize: "28px",
                    color: "#f0c76a",
                    fontWeight: "bold",
                  }}
                  dir="ltr"
                >
                  {code}
                </div>
                <div className="p-2 rounded-2 text-warning small" style={{ backgroundColor: "rgba(201, 150, 58, 0.08)" }}>
                  <i className="fa-solid fa-circle-info me-1"></i>
                  ربط الحساب لا يمنح ترخيصاً تلقائياً؛ يجب أن يفعّل المشرف ترخيص AutoCAD لحسابك.
                </div>
              </div>

              {/* Actions */}
              <div className="d-grid gap-2">
                <button
                  type="button"
                  onClick={handleApprove}
                  disabled={submitting || rejecting}
                  className="btn py-3 fw-bold text-dark d-flex align-items-center justify-content-center gap-2"
                  style={{
                    background: "linear-gradient(135deg, #f0c76a, #c9963a)",
                    borderRadius: "12px",
                    fontSize: "16px",
                    boxShadow: "0 4px 15px rgba(201, 150, 58, 0.3)",
                  }}
                >
                  {submitting ? (
                    <>
                      <span className="spinner-border spinner-border-sm" role="status"></span>
                      <span>جاري الربط...</span>
                    </>
                  ) : (
                    <>
                      <i className="fa-solid fa-circle-check"></i>
                      <span>تأكيد ربط حسابي بإضافة AutoCAD</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={handleReject}
                  disabled={submitting || rejecting}
                  className="btn btn-outline-secondary py-2 mt-2"
                  style={{ borderRadius: "10px", fontSize: "14px" }}
                >
                  {rejecting ? "جاري الإلغاء..." : "إلغاء ورفض هذا الطلب"}
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

export default function AutocadAuthorizePage() {
  return (
    <main className="main-wrapper" dir="rtl" style={{ minHeight: "100vh", backgroundColor: "#060911" }}>
      <Header />
      <Suspense
        fallback={
          <div className="text-center py-5 text-muted">
            <div className="spinner-border text-warning mb-2" role="status"></div>
            <div>جاري تحميل بيانات التفويض...</div>
          </div>
        }
      >
        <AutocadAuthorizeContent />
      </Suspense>
      <Footer />
    </main>
  );
}
