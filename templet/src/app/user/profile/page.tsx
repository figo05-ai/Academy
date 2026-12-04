"use client";

import { useEffect, useState } from "react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import Breadcrumb from "@/components/Breadcrumb";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { apiRequest } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import { PageHeader, PageShell } from "@/components/ui/PagePrimitives";
import { useFeedback } from "@/components/ui/FeedbackProvider";

export default function UserProfilePage() {
  const router = useRouter();
  const { user, loading: authLoading, refreshUser } = useAuth();
  const feedback = useFeedback();

  // Profile info state
  const [name, setName] = useState("");
  const [officialEnglishName, setOfficialEnglishName] = useState("");
  const [submittingProfile, setSubmittingProfile] = useState(false);
  const [profileSuccessMsg, setProfileSuccessMsg] = useState<string | null>(null);
  const [profileErrorMsg, setProfileErrorMsg] = useState<string | null>(null);

  // Password change state
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [submittingPassword, setSubmittingPassword] = useState(false);
  const [passwordSuccessMsg, setPasswordSuccessMsg] = useState<string | null>(null);
  const [passwordErrorMsg, setPasswordErrorMsg] = useState<string | null>(null);

  // Sync the form from the profile unless the user is mid-edit. A cached
  // profile may arrive before the authoritative server refresh; skipping the
  // sync while the form is dirty keeps in-flight edits from being clobbered.
  const [formDirty, setFormDirty] = useState(false);

  useEffect(() => {
    if (authLoading) return;

    if (!user) {
      router.push("/signin?redirect=/user/profile");
      return;
    }

    if (formDirty) return;

    setName(user.name || "");
    setOfficialEnglishName(user.official_english_name || "");
  }, [user, authLoading, router, formDirty]);

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmittingProfile(true);
    setProfileSuccessMsg(null);
    setProfileErrorMsg(null);

    try {
      // The official English name is immutable once locked, and its input is
      // disabled. Omitting it avoids sending a stale cached value (the page may
      // hydrate from the session cache before the server refresh arrives), which
      // the backend would correctly reject as an attempt to change a locked name.
      const payload: Record<string, string | null> = { name: name.trim() };
      if (!user?.is_english_name_locked) {
        payload.official_english_name = officialEnglishName.trim() || null;
      }

      const res = await apiRequest<{ success: boolean; message: string; user: any }>("/v1/auth/profile", {
        method: "PUT",
        body: JSON.stringify(payload),
      });

      if (res.ok) {
        setProfileSuccessMsg(res.data?.message || "تم تحديث البيانات الشخصية بنجاح.");
        feedback.success(res.data?.message || "تم تحديث البيانات الشخصية بنجاح.");
        setFormDirty(false);
        await refreshUser();
      } else {
        const firstError = res.fieldErrors ? Object.values(res.fieldErrors)[0] : null;
        setProfileErrorMsg(firstError || res.message || "تعذر حفظ التعديلات.");
        feedback.error(firstError || res.message || "تعذر حفظ التعديلات.");
      }
    } catch {
      setProfileErrorMsg("تعذر الاتصال بالخادم. يرجى إعادة المحاولة.");
      feedback.error("تعذر الاتصال بالخادم. يرجى التحقق من اتصال الإنترنت ثم إعادة المحاولة.");
    } finally {
      setSubmittingProfile(false);
    }
  };

  const handleUpdatePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmittingPassword(true);
    setPasswordSuccessMsg(null);
    setPasswordErrorMsg(null);

    if (newPassword !== confirmPassword) {
      setPasswordErrorMsg("تأكيد كلمة المرور الجديدة غير متطابق.");
      setSubmittingPassword(false);
      return;
    }

    if (newPassword.length < 8) {
      setPasswordErrorMsg("يجب ألا تقل كلمة المرور الجديدة عن 8 أحرف.");
      setSubmittingPassword(false);
      return;
    }

    try {
      const res = await apiRequest<{ success: boolean; message: string }>("/v1/auth/profile", {
        method: "PUT",
        body: JSON.stringify({
          current_password: currentPassword,
          new_password: newPassword,
          new_password_confirmation: confirmPassword,
        }),
      });

      if (res.ok) {
        setPasswordSuccessMsg("تم تغيير كلمة المرور بنجاح.");
        feedback.success("تم تغيير كلمة المرور بنجاح.");
        setCurrentPassword("");
        setNewPassword("");
        setConfirmPassword("");
      } else {
        const firstError = res.fieldErrors ? Object.values(res.fieldErrors)[0] : null;
        setPasswordErrorMsg(firstError || res.message || "تعذر تغيير كلمة المرور.");
        feedback.error(firstError || res.message || "تعذر تغيير كلمة المرور.");
      }
    } catch {
      setPasswordErrorMsg("تعذر الاتصال بالخادم. يرجى إعادة المحاولة.");
      feedback.error("تعذر الاتصال بالخادم. يرجى التحقق من اتصال الإنترنت ثم إعادة المحاولة.");
    } finally {
      setSubmittingPassword(false);
    }
  };

  if (authLoading || !user) {
    return (
      <main className="main-wrapper" dir="rtl">
        <Header />
        <div className="py-5 text-center my-5">
          <div className="spinner-border text-success" role="status"></div>
          <p className="mt-3 text-muted small">جاري التحقق من الحساب...</p>
        </div>
        <Footer />
      </main>
    );
  }

  return (
    <main className="main-wrapper" dir="rtl">
      <Header />
      <Breadcrumb
        title="الملف الشخصي وإعدادات الحساب"
        items={[
          { label: "لوحة المتابعة", href: "/user/dashboard" },
          { label: "الملف الشخصي" },
        ]}
      />

      <PageShell className="student-profile-page">
          <PageHeader
            eyebrow="الحساب الشخصي"
            eyebrowIcon="fa-solid fa-user-gear"
            title="الملف الشخصي وإعدادات الحساب"
            description="إدارة اسمك المعتمد والاسم الإنجليزي المطبوع على الشهادات، وتحديث كلمة المرور بأمان."
          />
          {/* Student Profile Identity Card */}
          <div className="card border-0 shadow-sm p-4 rounded-4 mb-4 bg-white border">
            <div className="d-flex flex-column flex-md-row justify-content-between align-items-md-center gap-3">
              <div className="d-flex align-items-center gap-3">
                <div
                  className="rounded-circle d-flex align-items-center justify-content-center text-white fw-bold fs-3 shadow-sm"
                  style={{ width: "64px", height: "64px", backgroundColor: "#16a34a" }}
                >
                  {user.name.charAt(0).toUpperCase()}
                </div>
                <div>
                  <div className="d-flex align-items-center gap-2">
                    <h3 className="fw-bold mb-0">{user.name}</h3>
                    {user.is_admin ? (
                      <span className="badge bg-danger rounded-pill px-2 py-1 small">مشرف</span>
                    ) : (
                      <span className="badge bg-success-subtle text-success rounded-pill px-2 py-1 small">طالب</span>
                    )}
                  </div>
                  <p className="text-muted small mb-0 mt-1">
                    <i className="fa-regular fa-envelope me-1"></i> {user.email}
                  </p>
                </div>
              </div>

              <div className="d-flex gap-2">
                <Link href="/user/dashboard" className="btn btn-outline-secondary rounded-pill px-3 py-2 btn-sm">
                  <i className="fa-solid fa-chart-line me-1"></i> لوحة المتابعة
                </Link>
                <Link href="/user/certificates" className="btn btn-outline-success rounded-pill px-3 py-2 btn-sm">
                  <i className="fa-solid fa-award me-1"></i> شهاداتي
                </Link>
              </div>
            </div>
          </div>

          <div className="row g-4">
            {/* Left Column: Personal Data & Certificate Name */}
            <div className="col-lg-6">
              <div className="card border-0 shadow-sm p-4 rounded-4 bg-white h-100 border">
                <div className="d-flex align-items-center gap-2 mb-3">
                  <i className="fa-solid fa-id-card text-success fs-5"></i>
                  <h4 className="fw-bold mb-0">البيانات الشخصية</h4>
                </div>
                <p className="text-muted small mb-4">
                  إدارة اسمك المعتمد والاسم الإنجليزي الرسمي المطبوع على الشهادات.
                </p>

                {profileErrorMsg && (
                  <div className="alert alert-danger d-flex align-items-start gap-2 small rounded-3 p-3 mb-4" role="alert">
                    <i className="fa-solid fa-circle-exclamation mt-1" aria-hidden="true" />
                    <span>{profileErrorMsg}</span>
                  </div>
                )}

                <form onSubmit={handleUpdateProfile}>
                  <div className="mb-3">
                    <label className="form-label small fw-bold">الاسم الكامل (بالعربية)</label>
                    <input
                      type="text"
                      className="form-control rounded-3"
                      value={name}
                      onChange={(e) => {
                        setFormDirty(true);
                        setName(e.target.value);
                      }}
                      required
                    />
                  </div>

                  <div className="mb-3">
                    <label className="form-label small fw-bold">البريد الإلكتروني</label>
                    <input
                      type="email"
                      className="form-control rounded-3 bg-light text-muted"
                      value={user.email}
                      disabled
                      readOnly
                    />
                    <div className="form-text text-muted small">
                      البريد الإلكتروني مرتبط بحسابك الأكاديمي وتراخيص البرامج ولا يمكن تغييره يدوياً.
                    </div>
                  </div>

                  <div className="mb-4">
                    <div className="d-flex justify-content-between align-items-center mb-1">
                      <label className="form-label small fw-bold mb-0">الاسم الرسمي بالإنجليزية للشهادة</label>
                      {user.is_english_name_locked ? (
                        <span className="badge bg-secondary rounded-pill px-2 py-1 small">
                          <i className="fa-solid fa-lock me-1"></i> معتمد ومقفل
                        </span>
                      ) : (
                        <span className="badge bg-success-subtle text-success rounded-pill px-2 py-1 small">
                          قابل للتعديل
                        </span>
                      )}
                    </div>
                    <input
                      type="text"
                      dir="ltr"
                      className={`form-control rounded-3 ${user.is_english_name_locked ? "bg-light text-muted" : ""}`}
                      value={officialEnglishName}
                      onChange={(e) => {
                        setFormDirty(true);
                        setOfficialEnglishName(e.target.value);
                      }}
                      placeholder="e.g. Ahmed Mohamed Ali"
                      disabled={Boolean(user.is_english_name_locked)}
                    />
                    {user.is_english_name_locked ? (
                      <div className="alert alert-warning small rounded-3 p-2 mt-2 mb-0">
                        <i className="fa-solid fa-shield-halved me-1"></i> تم اعتماد وتثبيت هذا الاسم بعد إصدار شهادتك الرسمية. للتعديل، يرجى التواصل مع إدارة الأكاديمية.
                      </div>
                    ) : (
                      <div className="form-text text-muted small">
                        اكتب اسمك باللغة الإنجليزية كما هو في جواز السفر، ليتم طباعته على شهادات إتمام الدورات التدريبية المعتمدة.
                      </div>
                    )}
                  </div>

                  <button
                    type="submit"
                    className="btn btn-success rounded-pill px-4 fw-semibold w-100"
                    disabled={submittingProfile}
                  >
                    {submittingProfile ? (
                      <>
                        <span className="spinner-border spinner-border-sm me-2" role="status"></span>
                        جاري الحفظ...
                      </>
                    ) : (
                      "حفظ التعديلات"
                    )}
                  </button>
                </form>
              </div>
            </div>

            {/* Right Column: Security & Password Change */}
            <div className="col-lg-6">
              <div className="card border-0 shadow-sm p-4 rounded-4 bg-white h-100 border">
                <div className="d-flex align-items-center gap-2 mb-3">
                  <i className="fa-solid fa-shield-halved text-success fs-5"></i>
                  <h4 className="fw-bold mb-0">الأمان وكلمة المرور</h4>
                </div>
                <p className="text-muted small mb-4">
                  تحديث كلمة المرور الخاصة بحسابك لحماية عضويتك وبيانات التدريب.
                </p>

                {passwordErrorMsg && (
                  <div className="alert alert-danger d-flex align-items-start gap-2 small rounded-3 p-3 mb-4" role="alert">
                    <i className="fa-solid fa-circle-exclamation mt-1" aria-hidden="true" />
                    <span>{passwordErrorMsg}</span>
                  </div>
                )}

                <form onSubmit={handleUpdatePassword}>
                  <div className="mb-3">
                    <label className="form-label small fw-bold">كلمة المرور الحالية</label>
                    <input
                      type="password"
                      className="form-control rounded-3"
                      value={currentPassword}
                      onChange={(e) => setCurrentPassword(e.target.value)}
                      placeholder="••••••••"
                      required
                    />
                  </div>

                  <div className="mb-3">
                    <label className="form-label small fw-bold">كلمة المرور الجديدة</label>
                    <input
                      type="password"
                      className="form-control rounded-3"
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder="8 أحرف على الأقل"
                      required
                      minLength={8}
                    />
                  </div>

                  <div className="mb-4">
                    <label className="form-label small fw-bold">تأكيد كلمة المرور الجديدة</label>
                    <input
                      type="password"
                      className="form-control rounded-3"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="••••••••"
                      required
                      minLength={8}
                    />
                  </div>

                  <button
                    type="submit"
                    className="btn btn-outline-dark rounded-pill px-4 fw-semibold w-100"
                    disabled={submittingPassword}
                  >
                    {submittingPassword ? (
                      <>
                        <span className="spinner-border spinner-border-sm me-2" role="status"></span>
                        جاري التحديث...
                      </>
                    ) : (
                      "تغيير كلمة المرور"
                    )}
                  </button>
                </form>
              </div>
            </div>
          </div>
      </PageShell>

      <Footer />
    </main>
  );
}
