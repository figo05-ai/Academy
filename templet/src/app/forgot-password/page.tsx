"use client";

import React, { useState } from "react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import Breadcrumb from "@/components/Breadcrumb";
import Link from "next/link";
import { useRouter } from "next/navigation";

export default function ForgotPasswordPage() {
  const router = useRouter();

  const [step, setStep] = useState<"request" | "reset">("request");
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [newPasswordConfirmation, setNewPasswordConfirmation] = useState("");

  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [successMsg, setSuccessMsg] = useState("");
  const [devCode, setDevCode] = useState<string | null>(null);

  const handleRequestCode = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setErrorMsg("");
    setSuccessMsg("");
    setDevCode(null);

    try {
      const res = await fetch("/api/v1/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim().toLowerCase() }),
      });

      const data = await res.json();

      if (!res.ok) {
        setErrorMsg(data.message || "حدث خطأ أثناء طلب رمز الاستعادة.");
        setLoading(false);
        return;
      }

      setSuccessMsg(data.message || "تم إنشاء رمز الاستعادة بنجاح.");
      if (data.reset_code) {
        setDevCode(data.reset_code);
        setCode(data.reset_code);
      }
      setStep("reset");
    } catch {
      setErrorMsg("تعذر الاتصال بالخادم. يرجى المحاولة لاحقاً.");
    } finally {
      setLoading(false);
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");
    setSuccessMsg("");

    if (newPassword !== newPasswordConfirmation) {
      setErrorMsg("كلمتا المرور غير متطابقتين.");
      return;
    }

    setLoading(true);

    try {
      const res = await fetch("/api/v1/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: email.trim().toLowerCase(),
          token: code.trim(),
          password: newPassword,
          password_confirmation: newPasswordConfirmation,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        setErrorMsg(data.message || "فشل تغيير كلمة المرور. تأكد من صحة الرمز.");
        setLoading(false);
        return;
      }

      setSuccessMsg("تم تغيير كلمة المرور بنجاح! جاري تحويلك لصفحة تسجيل الدخول...");
      setTimeout(() => {
        router.push("/signin");
      }, 2000);
    } catch {
      setErrorMsg("تعذر الاتصال بالخادم. يرجى المحاولة لاحقاً.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="main-wrapper" dir="rtl">
      <Header />
      <Breadcrumb title="استعادة كلمة المرور" items={[{ label: "الحساب" }]} />

      <section className="section_padding py-5" style={{ backgroundColor: "#f8fafc", minHeight: "75vh" }}>
        <div className="container">
          <div className="row justify-content-center">
            <div className="col-lg-5 col-md-8">
              <div
                className="card p-4 p-md-5 border-0 shadow-sm"
                style={{ borderRadius: "24px", backgroundColor: "#ffffff" }}
              >
                <div className="text-center mb-4">
                  <div
                    className="d-inline-flex align-items-center justify-content-center rounded-circle mb-3"
                    style={{ width: "56px", height: "56px", backgroundColor: "#ecfdf5", color: "var(--brand-action)" }}
                  >
                    <i className="fa-solid fa-key fs-4"></i>
                  </div>
                  <h3 className="fw-bold mb-1" style={{ color: "var(--brand-primary)" }}>
                    {step === "request" ? "نسيت كلمة المرور؟" : "تعيين كلمة المرور الجديدة"}
                  </h3>
                  <p className="text-muted small mb-0">
                    {step === "request"
                      ? "أدخل بريدك الإلكتروني المسجل وسنزودك برمز استعادة كلمة المرور."
                      : "أدخل رمز التحقق وكلمة المرور الجديدة لتسجيل الدخول بحسابك."}
                  </p>
                </div>

                {errorMsg && (
                  <div className="alert alert-danger rounded-3 text-center small mb-4">
                    <i className="fa-solid fa-triangle-exclamation me-1"></i> {errorMsg}
                  </div>
                )}
                {successMsg && (
                  <div className="alert alert-success rounded-3 text-center small mb-4">
                    <i className="fa-solid fa-circle-check me-1"></i> {successMsg}
                  </div>
                )}
                {devCode && (
                  <div className="alert alert-info rounded-3 text-center small mb-4 font-monospace">
                    <strong>رمز الاستعادة التجريبي المباشر: </strong>
                    <span className="badge bg-dark px-3 py-1.5 fs-6">{devCode}</span>
                  </div>
                )}

                {step === "request" ? (
                  <form onSubmit={handleRequestCode}>
                    <div className="mb-4">
                      <label className="form-label small fw-bold">البريد الإلكتروني المسجل *</label>
                      <input
                        type="email"
                        required
                        className="form-control rounded-3"
                        placeholder="name@example.com"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                      />
                    </div>

                    <button
                      type="submit"
                      disabled={loading}
                      className="btn btn-success w-100 py-2.5 rounded-pill fw-bold shadow-sm mb-3"
                      style={{ backgroundColor: "var(--brand-action)" }}
                    >
                      {loading ? "جاري الإرسال..." : "إرسال رمز الاستعادة"}
                    </button>

                    <div className="text-center">
                      <Link href="/signin" className="text-decoration-none small text-muted">
                        <i className="fa-solid fa-arrow-right me-1"></i> العودة لتسجيل الدخول
                      </Link>
                    </div>
                  </form>
                ) : (
                  <form onSubmit={handleResetPassword}>
                    <div className="mb-3">
                      <label className="form-label small fw-bold">رمز الاستعادة (6 خانات) *</label>
                      <input
                        type="text"
                        required
                        className="form-control rounded-3 font-monospace text-center fs-5"
                        placeholder="e.g. 3F8A12"
                        value={code}
                        onChange={(e) => setCode(e.target.value.toUpperCase())}
                      />
                    </div>

                    <div className="mb-3">
                      <label className="form-label small fw-bold">كلمة المرور الجديدة *</label>
                      <input
                        type="password"
                        required
                        className="form-control rounded-3"
                        placeholder="8 أحرف على الأقل"
                        value={newPassword}
                        onChange={(e) => setNewPassword(e.target.value)}
                      />
                    </div>

                    <div className="mb-4">
                      <label className="form-label small fw-bold">تأكيد كلمة المرور الجديدة *</label>
                      <input
                        type="password"
                        required
                        className="form-control rounded-3"
                        placeholder="أعد كتابة كلمة المرور"
                        value={newPasswordConfirmation}
                        onChange={(e) => setNewPasswordConfirmation(e.target.value)}
                      />
                    </div>

                    <button
                      type="submit"
                      disabled={loading}
                      className="btn btn-success w-100 py-2.5 rounded-pill fw-bold shadow-sm mb-3"
                      style={{ backgroundColor: "var(--brand-action)" }}
                    >
                      {loading ? "جاري الحفظ..." : "حفظ كلمة المرور الجديدة"}
                    </button>

                    <div className="d-flex justify-content-between small text-muted">
                      <button
                        type="button"
                        onClick={() => setStep("request")}
                        className="btn btn-link p-0 text-decoration-none small text-muted"
                      >
                        طلب رمز جديد
                      </button>
                      <Link href="/signin" className="text-decoration-none text-muted">
                        تسجيل الدخول
                      </Link>
                    </div>
                  </form>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      <Footer />
    </main>
  );
}
