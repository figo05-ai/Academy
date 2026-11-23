"use client";

import { useState, Suspense } from "react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import Breadcrumb from "@/components/Breadcrumb";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useAuth } from "@/lib/auth-context";

function SignInForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirectUrl = searchParams.get("redirect");
  const { login } = useAuth();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setErrorMsg(null);

    const res = await login(email, password);
    setLoading(false);

    if (res.ok && res.user) {
      if (redirectUrl) {
        router.push(redirectUrl);
      } else if (res.user.is_admin) {
        router.push("/admin/academy");
      } else {
        router.push("/user/dashboard");
      }
    } else {
      setErrorMsg(res.message || "البريد الإلكتروني أو كلمة المرور غير صحيحة.");
    }
  };

  return (
    <main className="main-wrapper" dir="rtl">
      <Header />
      <Breadcrumb title="تسجيل الدخول" items={[{ label: "الحساب" }]} />

      <section className="section_padding" style={{ backgroundColor: "var(--bg-page)", minHeight: "75vh" }}>
        <div className="container">
          <div className="row justify-content-center">
            <div className="col-lg-5 col-md-8">
              <div
                className="card p-4 p-md-5 border-0 shadow-sm"
                style={{ borderRadius: "24px", backgroundColor: "#ffffff", border: "1px solid var(--border-color)" }}
              >
                <div className="text-center mb-4">
                  <span
                    className="d-inline-flex align-items-center gap-2 px-3 py-1.5 rounded-pill fw-bold mb-3"
                    style={{ backgroundColor: "var(--bg-alt)", color: "var(--brand-action)", fontSize: "12px", border: "1px solid var(--accent-mint)" }}
                  >
                    أكاديمية المكتب الفني للاندسكيب
                  </span>
                  <h3 className="fw-black mb-1" style={{ color: "var(--brand-primary)" }}>
                    مرحباً بعودتك
                  </h3>
                  <p className="text-muted small mb-0">سجّل دخولك لمتابعة دفعاتك والكورسات والشهادات</p>
                </div>

                {errorMsg && (
                  <div className="alert alert-danger rounded-3 text-center small mb-4">
                    <i className="fa-solid fa-triangle-exclamation me-1"></i> {errorMsg}
                  </div>
                )}

                <form onSubmit={handleLogin}>
                  <div className="mb-3">
                    <label className="form-label small fw-bold">البريد الإلكتروني *</label>
                    <input
                      type="email"
                      required
                      className="form-control"
                      placeholder="name@example.com"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                    />
                  </div>

                  <div className="mb-4">
                    <label className="form-label small fw-bold">كلمة المرور *</label>
                    <input
                      type="password"
                      required
                      className="form-control"
                      placeholder="••••••••"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={loading}
                    className="btn_1 w-100 text-center mb-4 py-2.5 fw-bold"
                    style={{ backgroundColor: "var(--brand-action)" }}
                  >
                    {loading ? (
                      <>
                        <span className="spinner-border spinner-border-sm me-2" role="status"></span>
                        جاري التحقق...
                      </>
                    ) : (
                      "تسجيل الدخول"
                    )}
                  </button>

                  <p className="text-center text-muted small mb-0">
                    ليس لديك حساب؟ <Link href="/signup" className="fw-bold text-success">إنشاء حساب جديد</Link>
                  </p>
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

export default function SignInPage() {
  return (
    <Suspense fallback={<div className="p-5 text-center">جاري التحميل...</div>}>
      <SignInForm />
    </Suspense>
  );
}

