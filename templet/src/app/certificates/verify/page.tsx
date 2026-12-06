"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { apiRequest } from "@/lib/api";
import { PageHeader, PageShell } from "@/components/ui/PagePrimitives";
import styles from "../certificates.module.css";

interface ValidCertificate {
  status: "valid";
  is_verified: true;
  certificate_number: string;
  student_name_arabic: string;
  student_name_english: string;
  course_title: string;
  issue_date: string | null;
  is_historical: boolean;
  verification_url: string;
}

interface InactiveCertificate {
  status: "inactive";
  certificate_number: string;
}

type VerificationResult =
  | { kind: "valid"; data: ValidCertificate }
  | { kind: "inactive"; data: InactiveCertificate };

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function formatDate(value: string | null): string {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleDateString("ar-EG", { day: "numeric", month: "long", year: "numeric" });
}

export default function CertificateVerifyLookupPage() {
  const router = useRouter();
  const [number, setNumber] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<VerificationResult | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [fieldError, setFieldError] = useState<string | null>(null);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    const value = number.trim();

    if (!value) {
      setFieldError("يرجى إدخال رقم الشهادة.");
      setResult(null);
      setErrorMsg(null);
      return;
    }

    // A QR code encodes the certificate UUID: send it to its canonical page.
    if (UUID_PATTERN.test(value)) {
      router.push(`/certificates/verify/${value}`);
      return;
    }

    setFieldError(null);
    setErrorMsg(null);
    setResult(null);
    setLoading(true);

    const res = await apiRequest<{ data?: ValidCertificate | InactiveCertificate }>(
      "/v1/certificates/verify",
      {
        method: "POST",
        body: JSON.stringify({ certificate_number: value }),
      }
    );

    if (res.ok && res.data?.data) {
      const payload = res.data.data;
      if (payload.status === "valid") {
        setResult({ kind: "valid", data: payload as ValidCertificate });
      } else {
        setResult({ kind: "inactive", data: payload as InactiveCertificate });
      }
    } else {
      setErrorMsg(
        res.message ||
          "لم يتم العثور على شهادة مطابقة لهذا الرقم. يرجى التأكد من رقم الشهادة والمحاولة مرة أخرى."
      );
    }

    setLoading(false);
  };

  return (
    <main className="main-wrapper" dir="rtl">
      <Header />

      <PageShell className={styles.page}>
        <PageHeader
          eyebrow="بوابة التحقق الرسمية"
          eyebrowIcon="fa-solid fa-shield-halved"
          title="التحقق من صحة الشهادة"
          description="أدخل رقم الشهادة المطبوع على المستند للتحقق من صدوره عن أكاديمية المكتب الفني لأعمال اللآندسكيب ومن حالتها الحالية. هذه الخدمة متاحة للجميع دون الحاجة لتسجيل الدخول."
        />

        <form className={styles.verifyForm} onSubmit={handleSubmit} noValidate>
          <input
            type="text"
            className={styles.input}
            value={number}
            onChange={(event) => {
              setNumber(event.target.value);
              setFieldError(null);
            }}
            placeholder="مثال: LTO-2026-000269"
            aria-label="رقم الشهادة"
            aria-invalid={Boolean(fieldError)}
            dir="ltr"
            autoComplete="off"
            maxLength={64}
          />
          <button
            type="submit"
            className={`${styles.btn} ${styles.btnPrimary}`.trim()}
            disabled={loading}
          >
            {loading ? (
              <>
                <span className={styles.spinner} aria-hidden="true" />
                جارٍ التحقق...
              </>
            ) : (
              <>
                <i className="fa-solid fa-magnifying-glass" aria-hidden="true" />
                تحقق من الشهادة
              </>
            )}
          </button>
        </form>

        {fieldError && (
          <div className={`${styles.alert} ${styles.alertError}`.trim()} role="alert">
            <i className="fa-solid fa-circle-exclamation" aria-hidden="true" />
            <span>{fieldError}</span>
          </div>
        )}

        {errorMsg && (
          <div className={`${styles.alert} ${styles.alertError}`.trim()} role="alert">
            <i className="fa-solid fa-circle-exclamation" aria-hidden="true" />
            <span>{errorMsg}</span>
          </div>
        )}

        {result?.kind === "valid" && (
          <div className={styles.verifiedCard}>
            <div className={styles.verifiedAccent} />
            <div className={styles.verifiedBody}>
              <div className={styles.verifyIcon}>
                <i className="fa-solid fa-circle-check" aria-hidden="true" />
              </div>
              <h2 className={styles.verifyTitle}>شهادة معتمدة وصالحة</h2>
              <p className={styles.verifySubtitle}>
                تم التحقق من بيانات الشهادة في قاعدة بيانات الأكاديمية بنجاح.
              </p>

              <ul className={styles.resultList}>
                <li className={styles.resultRow}>
                  <span className={styles.resultLabel}>اسم صاحب الشهادة</span>
                  <span className={styles.resultValue}>{result.data.student_name_arabic}</span>
                </li>
                <li className={styles.resultRow}>
                  <span className={styles.resultLabel}>الاسم بالإنجليزية</span>
                  <span className={styles.resultValue} dir="ltr">
                    {result.data.student_name_english}
                  </span>
                </li>
                <li className={styles.resultRow}>
                  <span className={styles.resultLabel}>اسم الدورة</span>
                  <span className={styles.resultValue}>{result.data.course_title}</span>
                </li>
                <li className={styles.resultRow}>
                  <span className={styles.resultLabel}>رقم الشهادة</span>
                  <span className={styles.resultValue} dir="ltr">
                    {result.data.certificate_number}
                  </span>
                </li>
                <li className={styles.resultRow}>
                  <span className={styles.resultLabel}>تاريخ الإصدار</span>
                  <span className={styles.resultValue}>{formatDate(result.data.issue_date)}</span>
                </li>
                <li className={styles.resultRow}>
                  <span className={styles.resultLabel}>حالة الشهادة</span>
                  <span className={styles.resultValue}>
                    <i className="fa-solid fa-circle-check text-success me-1" aria-hidden="true" />
                    معتمدة وصالحة
                  </span>
                </li>
              </ul>

              <p className={styles.statusNote}>
                هذه الشهادة مسجلة وموثقة إلكترونيًا بقواعد بيانات المكتب الفني لأعمال اللآندسكيب.
              </p>
            </div>
          </div>
        )}

        {result?.kind === "inactive" && (
          <div className={styles.verifiedCard}>
            <div className={`${styles.verifiedAccent} ${styles.verifiedAccentDanger}`.trim()} />
            <div className={styles.verifiedBody}>
              <div className={`${styles.verifyIcon} ${styles.verifyIconDanger}`.trim()}>
                <i className="fa-solid fa-triangle-exclamation" aria-hidden="true" />
              </div>
              <h2 className={styles.verifyTitle}>الشهادة غير مفعّلة</h2>
              <p className={styles.verifySubtitle}>
                هذه الشهادة غير مفعّلة حاليًا، ولا يمكن اعتمادها كشهادة سارية.
              </p>
              <ul className={styles.resultList}>
                <li className={styles.resultRow}>
                  <span className={styles.resultLabel}>رقم الشهادة</span>
                  <span className={styles.resultValue} dir="ltr">
                    {result.data.certificate_number}
                  </span>
                </li>
              </ul>
              <p className={styles.statusNote}>
                للاستفسار عن سبب التعطيل أو إعادة التفعيل، يرجى التواصل مع إدارة الأكاديمية.
              </p>
            </div>
          </div>
        )}
      </PageShell>

      <Footer />
    </main>
  );
}
