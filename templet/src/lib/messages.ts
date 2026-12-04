/**
 * Arabic-first, user-facing message catalog and API error normalizer.
 *
 * Technical diagnostics stay in server logs. This module only maps known,
 * structured backend responses to safe Arabic copy, with a conservative
 * fallback for anything unrecognised.
 */

export type NoticeKind = "success" | "error" | "warning" | "info";

export interface NormalizedError {
  message: string;
  fieldErrors: Record<string, string>;
  code?: string;
}

const GENERIC_SERVER_ERROR =
  "تعذر إكمال الطلب حالياً. يرجى إعادة المحاولة، وإذا استمرت المشكلة تواصل مع الدعم الفني.";
const NETWORK_ERROR =
  "تعذر الاتصال بالخادم. يرجى التحقق من اتصال الإنترنت ثم إعادة المحاولة.";
const SESSION_ERROR =
  "انتهت جلسة الدخول. يرجى تسجيل الدخول مرة أخرى للمتابعة.";
const UNAUTHORIZED_ERROR =
  "هذا الإجراء غير مسموح لهذا الحساب. يرجى التواصل مع إدارة الأكاديمية إذا كنت تعتقد أن لديك الصلاحية.";
const NOT_FOUND_ERROR =
  "العنصر المطلوب غير موجود أو تم حذفه. يرجى الرجوع إلى القائمة واختيار عنصر آخر.";

/**
 * Known English strings returned by older controller branches. These are
 * translated at the client boundary rather than exposing framework text.
 */
const KNOWN_BACKEND_MESSAGES: Array<[RegExp, string]> = [
  [/^enrolled successfully\.?$/i, "تم تسجيلك في الدفعة بنجاح."],
  [/this round is full/i, "اكتمل العدد المسموح لهذه الدفعة. يرجى اختيار دفعة أخرى أو التواصل مع الإدارة."],
  [/invitation link has reached its maximum usage limit/i, "انتهى عدد مرات استخدام رابط الدعوة. يرجى طلب رابط دعوة جديد من الإدارة."],
  [/round has reached maximum capacity/i, "تعذر إعادة تفعيل الاشتراك لأن الدفعة وصلت إلى سعتها القصوى. يرجى التواصل مع الإدارة."],
  [/you must have an active enrollment/i, "يجب أن يكون لديك اشتراك فعّال في هذه الدفعة لتسليم المشروع."],
  [/this round is archived and cannot accept/i, "تمت أرشفة هذه الدفعة، ولم تعد تقبل تسليم المشاريع."],
  [/graduation project submission is not required/i, "تسليم مشروع التخرج غير مطلوب لهذه الدفعة."],
  [/cannot submit projects to a draft round/i, "لا يمكن تسليم المشروع قبل تفعيل الدفعة رسمياً."],
  [/your current project revision is pending review/i, "نسخة مشروعك الحالية قيد المراجعة، ولا يمكن إعادة التسليم قبل صدور قرار الإدارة."],
  [/no valid certificate found/i, "الشهادة غير متاحة أو لم تعد صالحة للتحقق. يرجى مراجعة رقم الشهادة أو التواصل مع الإدارة."],
  [/certificate file not available/i, "ملف الشهادة غير متاح للتحميل حالياً. يرجى التواصل مع الإدارة لإعادة إصداره."],
  [/download url has expired/i, "انتهت صلاحية رابط التحميل. يرجى طلب رابط تحميل جديد من صفحة شهاداتك."],
  [/invalid or expired download token/i, "رابط التحميل غير صالح أو منتهي الصلاحية. يرجى طلب رابط جديد."],
  [/download entitlement has already been consumed/i, "تم استخدام صلاحية التحميل مسبقاً. يرجى طلب رابط تحميل جديد."],
  [/download entitlement has expired/i, "انتهت صلاحية التحميل لهذه الشهادة. يرجى التواصل مع الإدارة لإعادة فتح الصلاحية."],
  [/official english name has been submitted/i, "تم تسجيل الاسم الإنجليزي الرسمي واعتماده بنجاح."],
  [/certificate download entitlement verified/i, "تم التحقق من صلاحية تحميل الشهادة بنجاح."],
  [/valid certificate verified/i, "تم التحقق من الشهادة بنجاح."],
  [/certificate download entitlement successfully reopened/i, "تم إعادة فتح صلاحية تحميل الشهادة بنجاح."],
  [/official english name has been corrected/i, "تم تصحيح الاسم الإنجليزي المعتمد بنجاح."],
  [/certificate pdf regeneration queued/i, "تمت إضافة طلب إعادة توليد الشهادة إلى قائمة المعالجة، وسيظهر الملف عند اكتماله."],
  [/historical certificates without an original uploaded pdf/i, "لا يمكن إعادة توليد الشهادة التاريخية لعدم وجود ملف PDF أصلي مرفوع."],
  [/round deleted successfully/i, "تم حذف الدفعة التدريبية بنجاح."],
  [/admin assigned to course successfully/i, "تم تعيين مدير الكورس بنجاح."],
  [/admin removed from course successfully/i, "تم إلغاء تعيين مدير الكورس بنجاح."],
  [/default certificate template updated successfully/i, "تم تعيين قالب الشهادة الافتراضي بنجاح."],
  [/student_uuid is required/i, "يرجى اختيار المتدرب قبل تنفيذ الإجراء."],
  [/individual deadline extension granted successfully/i, "تم منح تمديد الموعد الفردي للمتدرب بنجاح."],
  [/unsupported pairing provider/i, "طريقة تفعيل هذه الأداة غير مدعومة حالياً. يرجى اختيار طريقة أخرى أو التواصل مع الدعم."],
  [/the provided credentials do not match our records/i, "البريد الإلكتروني أو كلمة المرور غير صحيحة."],
  [/your account is disabled/i, "حسابك معطل حالياً. يرجى التواصل مع إدارة الأكاديمية لإعادة تفعيله."],
  [/no (autocad|sketchup|maxtree) license record found/i, "لا يوجد ترخيص مطابق لهذا الحساب. يرجى التواصل مع الإدارة لتفعيل الترخيص."],
  [/your (autocad|sketchup|maxtree) license is inactive/i, "ترخيصك غير فعّال حالياً. يرجى التواصل مع الإدارة."],
  [/your (autocad|sketchup|maxtree) license has expired/i, "انتهت صلاحية ترخيصك. يرجى التواصل مع الإدارة لتجديده."],
  [/the challenge must be/i, "بيانات التحقق المرسلة غير صحيحة. يرجى إعادة المحاولة من البرنامج."],
  [/invalid device code or verifier format/i, "بيانات ربط الجهاز غير صحيحة. يرجى إعادة المحاولة من البرنامج."],
  [/email and password are required/i, "يرجى إدخال البريد الإلكتروني وكلمة المرور."],
  [/token is bound to a different/i, "هذا الترخيص مرتبط بجهاز آخر. يرجى التواصل مع الإدارة لإعادة ربط الجهاز."],
  [/unauthorized access to course( submissions)?\.?$/i, "ليست لديك صلاحية الوصول إلى هذا الكورس. يرجى التأكد من الكورسات المسندة إليك."],
  [/authentication required/i, "يجب تسجيل الدخول لعرض هذا الملف."],
  [/associated project submission could not be found/i, "تعذر العثور على المشروع المرتبط بهذا الملف."],
  [/file not found in storage/i, "الملف المطلوب غير موجود في مساحة التخزين. يرجى التواصل مع الإدارة."],
  [/template does not belong/i, "قالب الشهادة المحدد لا يتبع هذا الكورس. يرجى اختيار قالب آخر."],
  [/this invitation link has been revoked/i, "تم إلغاء رابط الدعوة. يرجى طلب رابط جديد من الإدارة."],
  [/this invitation link has expired/i, "انتهت صلاحية رابط الدعوة. يرجى طلب رابط جديد من الإدارة."],
  [/this invitation link is suspended/i, "تم إيقاف رابط الدعوة مؤقتاً. يرجى التواصل مع الإدارة."],
  [/invitation link not found/i, "رابط الدعوة غير موجود. يرجى التأكد من الرابط أو طلب دعوة جديدة."],
  [/round is archived/i, "هذه الدفعة مؤرشفة ولا يمكن تعديلها. يرجى التواصل مع الإدارة."],
  [/round is not active/i, "هذه الدفعة غير مفعّلة حالياً."],
  [/not eligible/i, "الشهادة غير متاحة بعد لعدم استيفاء شروط الاستحقاق. يرجى مراجعة حالة الدفعة والتقييم."],
  [/already (registered|exists|used|enrolled)/i, "هذه البيانات مسجلة بالفعل. يرجى التحقق منها قبل إعادة المحاولة."],
  [/too large|exceeds the maximum|upload.*size/i, "حجم الملف أكبر من الحد المسموح. يرجى اختيار ملف أصغر ثم إعادة المحاولة."],
  [/mimes|mime|file type|unsupported file/i, "نوع الملف غير مدعوم. يرجى اختيار نوع ملف مسموح به."],
];

const FIELD_LABELS: Record<string, string> = {
  name: "الاسم",
  email: "البريد الإلكتروني",
  password: "كلمة المرور",
  password_confirmation: "تأكيد كلمة المرور",
  current_password: "كلمة المرور الحالية",
  official_english_name: "الاسم الإنجليزي الرسمي",
  title: "العنوان",
  description: "الوصف",
  price: "السعر",
  capacity: "السعة",
  start_date: "تاريخ البدء",
  end_date: "تاريخ الانتهاء",
  round_number: "رقم الدفعة",
  type: "النوع",
  images: "الصور",
  image: "الصورة",
  installer: "ملف التثبيت",
  file: "الملف",
  slug: "الرابط المختصر",
  name_ar: "الاسم العربي",
  name_en: "الاسم الإنجليزي",
  course_id: "الكورس",
  round_id: "الدفعة",
  user_uuid: "المستخدم",
  max_uses: "عدد مرات الاستخدام",
  expires_at: "تاريخ الانتهاء",
  is_active: "حالة التفعيل",
  evaluation: "التقييم",
  grant: "صلاحية التحميل",
  project_requirements: "متطلبات المشروع",
  "project_requirements.required_images_count": "عدد الصور المطلوبة",
  deadline: "الموعد النهائي",
  submission: "التسليم",
  round: "الدفعة",
  enrollment: "الاشتراك",
  resubmission: "إعادة التسليم",
  code: "رمز التحقق",
};

const VALIDATION_RULES: Array<[RegExp, (label: string) => string]> = [
  [/required/i, (label) => `${label} مطلوب.`],
  [/email/i, (label) => `${label} غير صحيح. يرجى إدخال بريد إلكتروني صالح.`],
  [/unique/i, (label) => `${label} مسجل بالفعل. يرجى استخدام قيمة مختلفة.`],
  [/exists/i, (label) => `${label} المحدد غير موجود. يرجى اختيار قيمة صحيحة.`],
  [/confirmed/i, (label) => `${label} غير متطابق. يرجى إعادة إدخال التأكيد.`],
  [/min|between/i, (label) => `${label} أقصر أو أصغر من الحد المسموح.`],
  [/max/i, (label) => `${label} يتجاوز الحد الأقصى المسموح.`],
  [/numeric|integer|digits|decimal/i, (label) => `${label} يجب أن يكون رقماً صحيحاً.`],
  [/boolean/i, (label) => `${label} يجب أن يكون مفعلاً أو معطلاً.`],
  [/date|after|before/i, (label) => `${label} يحتاج إلى تاريخ صحيح.`],
  [/mimes|mime|image|file/i, (label) => `${label} أو نوع الملف غير مدعوم أو يتجاوز الحجم المسموح.`],
  [/url/i, (label) => `${label} يجب أن يكون رابطاً صحيحاً.`],
  [/uuid/i, (label) => `${label} غير صالح. يرجى اختيار عنصر موجود.`],
  [/string/i, (label) => `${label} يجب أن يكون نصاً صحيحاً.`],
];

const TECHNICAL_PATTERNS: RegExp[] = [
  /sqlstate/i,
  /stack\s*trace/i,
  /(type|reference)error/i,
  /axioserror|fetcherror/i,
  /\[object object\]/i,
  /\bundefined\b/i,
  /\/var\/|\/home\/|\/mnt\/|\.php|\.tsx?\b/i,
  /\b(select|insert|update|delete)\b[\s\S]*\bfrom\b/i,
  /localhost|127\.0\.0\.1/i,
  /http\/\d|status\s*\d{3}/i,
];

function fieldLabel(field: string): string {
  return FIELD_LABELS[field] || FIELD_LABELS[field.split(".").pop() || ""] || "هذا الحقل";
}

export function isTechnicalMessage(value: unknown): boolean {
  if (typeof value !== "string") return false;
  if (!value.trim()) return false;
  return TECHNICAL_PATTERNS.some((pattern) => pattern.test(value));
}

export function translateKnownMessage(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  if (!trimmed || isTechnicalMessage(trimmed)) return null;
  if (/[\u0600-\u06FF]/.test(trimmed)) return trimmed;
  for (const [pattern, arabic] of KNOWN_BACKEND_MESSAGES) {
    if (pattern.test(trimmed)) return arabic;
  }
  return null;
}

export function translateFieldError(field: string, value: unknown): string {
  const known = translateKnownMessage(value);
  if (known) return known;
  const raw = typeof value === "string" ? value : "";
  const label = fieldLabel(field);
  for (const [pattern, makeMessage] of VALIDATION_RULES) {
    if (pattern.test(raw)) return makeMessage(label);
  }
  if (typeof value === "string" && /[\u0600-\u06FF]/.test(value)) return value;
  return `${label} يحتاج إلى مراجعة. يرجى تصحيح البيانات ثم إعادة المحاولة.`;
}

function normalizeFieldErrors(errors: unknown): Record<string, string> {
  if (!errors || typeof errors !== "object") return {};
  const normalized: Record<string, string> = {};
  for (const [field, raw] of Object.entries(errors as Record<string, unknown>)) {
    const candidate = Array.isArray(raw) ? raw[0] : raw;
    if (typeof candidate === "string" && candidate.trim()) {
      normalized[field] = translateFieldError(field, candidate);
    }
  }
  return normalized;
}

export function messageForStatus(status: number): string {
  if (status === 401) return SESSION_ERROR;
  if (status === 403) return UNAUTHORIZED_ERROR;
  if (status === 404) return NOT_FOUND_ERROR;
  if (status === 413) return "حجم البيانات المرسلة أكبر من الحد المسموح. يرجى تقليل حجم الملف أو الصور ثم إعادة المحاولة.";
  if (status === 422) return "يرجى مراجعة البيانات المدخلة وتصحيح الحقول المحددة.";
  if (status === 429) return "تم إرسال عدد كبير من المحاولات. يرجى الانتظار قليلاً ثم إعادة المحاولة.";
  if (status >= 500) return GENERIC_SERVER_ERROR;
  return GENERIC_SERVER_ERROR;
}

export function normalizeApiError(
  payload: unknown,
  status = 500,
  fallback?: string
): NormalizedError {
  const data = (payload && typeof payload === "object" ? payload : {}) as Record<string, unknown>;
  const fieldErrors = normalizeFieldErrors(data.errors);
  const explicitCode = typeof data.error_code === "string" ? data.error_code : undefined;

  const directMessage =
    translateKnownMessage(data.message) ||
    translateKnownMessage(data.error) ||
    translateKnownMessage(data.detail);

  if (directMessage) {
    return { message: directMessage, fieldErrors, code: explicitCode };
  }

  const firstFieldError = Object.values(fieldErrors)[0];
  if (firstFieldError) {
    const count = Object.keys(fieldErrors).length;
    return {
      message: count > 1 ? `${firstFieldError} يرجى مراجعة بقية الحقول المحددة أيضاً.` : firstFieldError,
      fieldErrors,
      code: explicitCode,
    };
  }

  if (explicitCode) {
    const mapped = translateKnownMessage(explicitCode.replace(/_/g, " "));
    if (mapped) return { message: mapped, fieldErrors, code: explicitCode };
  }

  return {
    message: status ? messageForStatus(status) : fallback || GENERIC_SERVER_ERROR,
    fieldErrors,
    code: explicitCode,
  };
}

export function normalizeNetworkError(): NormalizedError {
  return { message: NETWORK_ERROR, fieldErrors: {} };
}

export function statusForRedirect(status: number): "signin" | null {
  return status === 401 ? "signin" : null;
}

