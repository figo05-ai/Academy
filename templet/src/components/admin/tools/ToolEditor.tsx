"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { apiRequest } from "@/lib/api";
import { invalidateToolsNavCache } from "@/lib/tools-nav-context";
import { emptyToolForm, formDataForTool, formFromTool, ToolEditorForm } from "@/lib/tools-admin";
import { Field, SectionCard, Toggle } from "./ToolFormPrimitives";
import ToolMediaManager, { type ToolMediaRow } from "./ToolMediaManager";
import ToolVersionManager from "./ToolVersionManager";
import styles from "./ToolEditor.module.css";

type Tab = "basic" | "content" | "versions" | "activation" | "media" | "preview" | "history";
const tabs: { id: Tab; label: string; icon: string }[] = [
  { id: "basic", label: "المعلومات الأساسية", icon: "fa-circle-info" },
  { id: "content", label: "المحتوى", icon: "fa-list-check" },
  { id: "versions", label: "الإصدارات والملفات", icon: "fa-code-branch" },
  { id: "activation", label: "التفعيل والترخيص", icon: "fa-key" },
  { id: "media", label: "الوسائط", icon: "fa-images" },
  { id: "preview", label: "معاينة", icon: "fa-eye" },
  { id: "history", label: "السجل", icon: "fa-clock-rotate-left" },
];

function normalizeToolErrors(raw: unknown): Record<string, string[]> {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return {};
  const normalized: Record<string, string[]> = {};
  for (const [key, value] of Object.entries(raw as Record<string, unknown>)) {
    const messages = (Array.isArray(value) ? value : [value])
      .filter((item): item is string => typeof item === "string")
      .map((item) => item.trim())
      .filter(Boolean);
    if (messages.length > 0) normalized[key] = messages;
  }
  return normalized;
}

export default function ToolEditor({ toolUuid }: { toolUuid?: string }) {
  const router = useRouter();
  const [tab, setTab] = useState<Tab>("basic");
  const [form, setForm] = useState<ToolEditorForm>({ ...emptyToolForm });
  const [versions, setVersions] = useState<any[]>([]);
  const [history, setHistory] = useState<any[]>([]);
  const [providers, setProviders] = useState<any[]>([]);
  const [logo, setLogo] = useState<File | null>(null);
  const [cover, setCover] = useState<File | null>(null);
  const [logoUrl, setLogoUrl] = useState<string | null>(null);
  const [coverUrl, setCoverUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(Boolean(toolUuid));
  const [saving, setSaving] = useState(false);
  const [uploadingImage, setUploadingImage] = useState<"logo" | "cover" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [errors, setErrors] = useState<Record<string, string[]>>({});
  const [media, setMedia] = useState<ToolMediaRow[]>([]);
  const formRef = useRef<HTMLDivElement>(null);

  const load = async () => {
    if (!toolUuid) return;
    setLoading(true);
    const res = await apiRequest<any>(`/v1/admin/tools/${toolUuid}`);
    if (res.ok && res.data?.tool) {
      setForm(formFromTool(res.data.tool));
      setVersions(res.data.tool.versions ?? []);
      setHistory(res.data.history ?? []);
      setProviders(res.data.provider_catalog ?? []);
      setLogoUrl(res.data.tool.logo_url ?? null);
      setCoverUrl(res.data.tool.cover_url ?? null);
      setMedia(res.data.tool.media ?? []);
    } else setError(res.message || "تعذر تحميل الأداة.");
    setLoading(false);
  };

  useEffect(() => {
    if (toolUuid) {
      load();
      return;
    }

    let cancelled = false;
    const loadProviders = async () => {
      const res = await apiRequest<{ provider_catalog?: any[] }>("/v1/admin/tools?per_page=1");
      if (!cancelled && res.ok) {
        setProviders(res.data?.provider_catalog ?? []);
      }
    };
    void loadProviders();
    return () => {
      cancelled = true;
    };
  }, [toolUuid]);

  const providerOptions = useMemo(
    () => (providers.length ? providers : [{ key: "none", label: "بدون تفعيل" }]),
    [providers]
  );
  const selectedProvider = useMemo(
    () => providerOptions.find((p) => p.key === form.activation.provider),
    [providerOptions, form.activation.provider]
  );
  const caps: string[] = selectedProvider?.capabilities ?? [];

  const uploadImage = async (kind: "logo" | "cover", file: File | null) => {
    if (!file) return;
    if (!toolUuid) return;
    setUploadingImage(kind); setError(null); setNotice(null);
    const fd = new FormData();
    fd.append(kind, file);
    const res = await apiRequest<any>(`/v1/admin/tools/${toolUuid}/images/${kind}`, { method: "POST", body: fd });
    setUploadingImage(null);
    if (!res.ok) { setError(res.message || "تعذر رفع الصورة."); return; }
    setNotice(res.data?.message || (kind === "logo" ? "تم رفع الشعار." : "تم رفع صورة الغلاف."));
    await load();
  };

  const save = async () => {
    setSaving(true); setError(null); setNotice(null); setErrors({});
    const mountedLogo = formRef.current?.querySelector<HTMLInputElement>('input[data-tool-logo]')?.files?.[0] ?? logo;
    const mountedCover = formRef.current?.querySelector<HTMLInputElement>('input[data-tool-cover]')?.files?.[0] ?? cover;
    const fd = formDataForTool(form, { logo: mountedLogo, cover: mountedCover });
    const endpoint = toolUuid ? `/v1/admin/tools/${toolUuid}` : `/v1/admin/tools`;
    const res = await apiRequest<any>(endpoint, { method: toolUuid ? "PUT" : "POST", body: fd });
    setSaving(false);
    if (!res.ok) {
      setError(res.message || "تعذر حفظ الأداة.");
      setErrors(normalizeToolErrors(res.errors ?? res.fieldErrors ?? {}));
      return;
    }
    setNotice("تم حفظ الأداة بنجاح."); setLogo(null); setCover(null);
    // Keep the public navbar dropdown in sync with the published catalogue.
    invalidateToolsNavCache();
    if (!toolUuid && res.data?.tool?.uuid) {
      router.push(`/admin/academy/tools/${res.data.tool.uuid}`);
    } else {
      await load();
    }
  };

  const updateList = (key: keyof ToolEditorForm, index: number, patch: any) => {
    setForm((prev) => ({ ...prev, [key]: (prev[key] as any[]).map((row, i) => i === index ? { ...row, ...patch } : row) }));
  };
  const addRow = (key: keyof ToolEditorForm, row: any) => setForm((prev) => ({ ...prev, [key]: [...(prev[key] as any[]), row] }));
  const removeRow = (key: keyof ToolEditorForm, index: number) => setForm((prev) => ({ ...prev, [key]: (prev[key] as any[]).filter((_, i) => i !== index) }));

  if (loading) return (
    <div className={styles.loadingWrap}>
      <i className="fas fa-spinner fa-spin" />
      <span>جارٍ تحميل الأداة…</span>
    </div>
  );

  return (
    <div ref={formRef} className={styles.editor}>
      {error && (
        <div className={styles.alertDanger}>
          <i className="fas fa-circle-xmark" />
          {Object.keys(errors).length > 0
            ? <ul className={styles.errorList}>{Object.entries(errors).flatMap(([k, vals]) => (Array.isArray(vals) ? vals : [String(vals)]).map((v) => <li key={`${k}-${v}`}>{v}</li>))}</ul>
            : error}
        </div>
      )}
      {notice && (
        <div className={styles.alertSuccess}>
          <i className="fas fa-circle-check" />
          {notice}
        </div>
      )}

      {!toolUuid && (
        <div className={styles.infoBox}>
          <i className="fas fa-circle-info" />
          <div>
            <strong>خطوات إنشاء أداة جديدة:</strong> املأ البيانات الأساسية والمحتوى ثم اضغط «إنشاء الأداة».
            بعد الحفظ ستنتقل تلقائياً لصفحة التحرير لإضافة الإصدارات والوسائط وإعدادات التفعيل.
          </div>
        </div>
      )}

      <div className={styles.tabCard}>
        <div className={styles.tabBar}>
          {tabs.map((item) => (
            <button
              key={item.id}
              type="button"
              className={`${styles.tabBtn}${tab === item.id ? " " + styles.active : ""}`}
              onClick={() => setTab(item.id)}
            >
              <i className={`fas ${item.icon}`} />
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {tab === "basic" && (
        <>
          <SectionCard title="المعلومات الأساسية" icon="fa-solid fa-circle-info">
            <div className="row g-2">
              <div className="col-md-6"><Field label="اسم الأداة بالعربية *" error={errors.name_ar?.[0]}><input className="form-control" value={form.name_ar} onChange={(e) => setForm({ ...form, name_ar: e.target.value })} /></Field></div>
              <div className="col-md-6"><Field label="اسم الأداة بالإنجليزية *" error={errors.name_en?.[0]}><input className="form-control" dir="ltr" value={form.name_en} onChange={(e) => setForm({ ...form, name_en: e.target.value })} /></Field></div>
              <div className="col-md-4"><Field label="الـ Slug الفريد *" hint="أحرف إنجليزية صغيرة وأرقام وشرطات" error={errors.slug?.[0]}><input className="form-control" dir="ltr" value={form.slug} onChange={(e) => setForm({ ...form, slug: e.target.value.toLowerCase() })} /></Field></div>
              <div className="col-md-4"><Field label="الفئة"><input className="form-control" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} /></Field></div>
              <div className="col-md-4"><Field label="شارة الأداة"><input className="form-control" value={form.badge} onChange={(e) => setForm({ ...form, badge: e.target.value })} /></Field></div>
              <div className="col-md-6"><Field label="وصف مختصر بالعربية"><textarea className="form-control" rows={3} value={form.short_description_ar} onChange={(e) => setForm({ ...form, short_description_ar: e.target.value })} /></Field></div>
              <div className="col-md-6"><Field label="وصف مختصر بالإنجليزية"><textarea className="form-control" dir="ltr" rows={3} value={form.short_description_en} onChange={(e) => setForm({ ...form, short_description_en: e.target.value })} /></Field></div>
              <div className="col-md-6"><Field label="الوصف التفصيلي بالعربية"><textarea className="form-control" rows={5} value={form.description_ar} onChange={(e) => setForm({ ...form, description_ar: e.target.value })} /></Field></div>
              <div className="col-md-6"><Field label="الوصف التفصيلي بالإنجليزية"><textarea className="form-control" dir="ltr" rows={5} value={form.description_en} onChange={(e) => setForm({ ...form, description_en: e.target.value })} /></Field></div>
              <div className="col-md-6"><Field label="تعليمات الاستخدام بالعربية"><textarea className="form-control" rows={2} value={form.instructions_ar} onChange={(e) => setForm({ ...form, instructions_ar: e.target.value })} /></Field></div>
              <div className="col-md-6"><Field label="تعليمات الاستخدام بالإنجليزية"><textarea className="form-control" dir="ltr" rows={2} value={form.instructions_en} onChange={(e) => setForm({ ...form, instructions_en: e.target.value })} /></Field></div>
            </div>
          </SectionCard>

          <SectionCard title="الهوية البصرية" icon="fa-solid fa-palette">
            <div className="row g-3 align-items-center">
              <div className="col-md-3 text-center">
                {logoUrl ? <img src={logoUrl} alt="" style={{ maxWidth: 100, maxHeight: 100 }} /> : <div className="text-muted small mb-2">لا يوجد شعار</div>}
                <Field label="شعار الأداة">
                  <input data-tool-logo type="file" className="form-control form-control-sm" accept="image/png,image/jpeg,image/webp" onChange={(e) => { setLogo(e.target.files?.[0] ?? null); uploadImage("logo", e.target.files?.[0] ?? null); }} />
                </Field>
                {uploadingImage === "logo" && <small className="text-muted">جارٍ الرفع…</small>}
              </div>
              <div className="col-md-3 text-center">
                {coverUrl ? <img src={coverUrl} alt="" style={{ maxWidth: "100%", maxHeight: 100 }} /> : <div className="text-muted small mb-2">لا توجد صورة غلاف</div>}
                <Field label="صورة الغلاف">
                  <input data-tool-cover type="file" className="form-control form-control-sm" accept="image/png,image/jpeg,image/webp" onChange={(e) => { setCover(e.target.files?.[0] ?? null); uploadImage("cover", e.target.files?.[0] ?? null); }} />
                </Field>
                {uploadingImage === "cover" && <small className="text-muted">جارٍ الرفع…</small>}
              </div>
              <div className="col-md-3"><Field label="لون الخلفية"><input className="form-control" dir="ltr" value={form.icon_bg} onChange={(e) => setForm({ ...form, icon_bg: e.target.value })} /></Field></div>
              <div className="col-md-3"><Field label="لون الأيقونة"><input className="form-control" dir="ltr" value={form.icon_color} onChange={(e) => setForm({ ...form, icon_color: e.target.value })} /></Field></div>
            </div>
            {!toolUuid && <div className="alert alert-info small mb-0 mt-2">اختر الشعار والغلاف الآن وسيتم رفعهما مع حفظ الأداة.</div>}
          </SectionCard>

          <SectionCard title="النشر والظهور وSEO" icon="fa-solid fa-eye">
            <div className="row g-2">
              <div className="col-md-3"><Field label="الحالة"><select className="form-select" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value as ToolEditorForm["status"] })}><option value="draft">مسودة</option><option value="published">منشورة</option><option value="archived">مؤرشفة</option></select></Field></div>
              <div className="col-md-3"><Field label="ترتيب العرض"><input type="number" className="form-control" value={form.display_order} onChange={(e) => setForm({ ...form, display_order: Number(e.target.value) })} /></Field></div>
              <div className="col-md-3"><Toggle checked={form.is_visible} onChange={(v) => setForm({ ...form, is_visible: v })} label="ظاهرة في الكتالوج" /></div>
              <div className="col-md-3"><Toggle checked={form.is_download_public} onChange={(v) => setForm({ ...form, is_download_public: v })} label="التحميل العام متاح" /></div>
              <div className="col-md-6"><Field label="عنوان SEO"><input className="form-control" value={form.seo_title} onChange={(e) => setForm({ ...form, seo_title: e.target.value })} /></Field></div>
              <div className="col-md-6"><Field label="وصف SEO"><textarea className="form-control" rows={2} value={form.seo_description} onChange={(e) => setForm({ ...form, seo_description: e.target.value })} /></Field></div>
            </div>
          </SectionCard>
        </>
      )}

      {tab === "content" && (
        <>
          <SectionCard title="المواصفات الفنية" icon="fa-solid fa-sliders" actions={<button type="button" className="btn btn-sm btn-outline-success" onClick={() => addRow("specifications", { label_ar: "", value_ar: "", label_en: "", value_en: "", direction: "rtl", display_order: form.specifications.length, is_visible: true })}>إضافة مواصفة</button>}>
            {form.specifications.map((row, i) => (
              <div key={i} className="row g-2 align-items-end border-bottom pb-2 mb-2">
                <div className="col-md-3"><Field label="التسمية"><input className="form-control form-control-sm" value={row.label_ar} onChange={(e) => updateList("specifications", i, { label_ar: e.target.value })} /></Field></div>
                <div className="col-md-3"><Field label="القيمة"><input className="form-control form-control-sm" dir={row.direction} value={row.value_ar} onChange={(e) => updateList("specifications", i, { value_ar: e.target.value })} /></Field></div>
                <div className="col-md-2"><Field label="الاتجاه"><select className="form-select form-select-sm" value={row.direction} onChange={(e) => updateList("specifications", i, { direction: e.target.value })}><option value="rtl">RTL</option><option value="ltr">LTR</option></select></Field></div>
                <div className="col-md-2"><Field label="الترتيب"><input type="number" className="form-control form-control-sm" value={row.display_order} onChange={(e) => updateList("specifications", i, { display_order: Number(e.target.value) })} /></Field></div>
                <div className="col-md-2 d-flex gap-1 pb-3"><button type="button" className="btn btn-sm btn-outline-danger" onClick={() => removeRow("specifications", i)}>حذف</button></div>
              </div>
            ))}
          </SectionCard>
          <SectionCard title="المميزات والقدرات" icon="fa-solid fa-star" actions={<button type="button" className="btn btn-sm btn-outline-success" onClick={() => addRow("features", { title_ar: "", title_en: "", description_ar: "", description_en: "", icon: "", display_order: form.features.length, is_visible: true })}>إضافة ميزة</button>}>
            {form.features.map((row, i) => (
              <div key={i} className="row g-2 align-items-end border-bottom pb-2 mb-2">
                <div className="col-md-4"><Field label="العنوان"><input className="form-control form-control-sm" value={row.title_ar} onChange={(e) => updateList("features", i, { title_ar: e.target.value })} /></Field></div>
                <div className="col-md-4"><Field label="الوصف"><input className="form-control form-control-sm" value={row.description_ar} onChange={(e) => updateList("features", i, { description_ar: e.target.value })} /></Field></div>
                <div className="col-md-2"><Field label="أيقونة"><input className="form-control form-control-sm" dir="ltr" placeholder="fa-check" value={row.icon} onChange={(e) => updateList("features", i, { icon: e.target.value })} /></Field></div>
                <div className="col-md-2 d-flex gap-1 pb-3"><button type="button" className="btn btn-sm btn-outline-danger" onClick={() => removeRow("features", i)}>حذف</button></div>
              </div>
            ))}
          </SectionCard>
          <SectionCard title="خطوات التثبيت والاستخدام" icon="fa-solid fa-list-ol" actions={<button type="button" className="btn btn-sm btn-outline-success" onClick={() => addRow("installation_steps", { title_ar: "", title_en: "", instructions_ar: "", instructions_en: "", image_path: "", video_path: "", video_url: "", display_order: form.installation_steps.length, is_visible: true })}>إضافة خطوة</button>}>
            {form.installation_steps.map((row, i) => (
              <div key={i} className="row g-2 align-items-end border-bottom pb-2 mb-2">
                <div className="col-md-3"><Field label="عنوان الخطوة"><input className="form-control form-control-sm" value={row.title_ar} onChange={(e) => updateList("installation_steps", i, { title_ar: e.target.value })} /></Field></div>
                <div className="col-md-5"><Field label="التعليمات"><textarea className="form-control form-control-sm" rows={2} value={row.instructions_ar} onChange={(e) => updateList("installation_steps", i, { instructions_ar: e.target.value })} /></Field></div>
                <div className="col-md-2"><Field label="رابط فيديو"><input className="form-control form-control-sm" dir="ltr" value={row.video_url} onChange={(e) => updateList("installation_steps", i, { video_url: e.target.value })} /></Field></div>
                <div className="col-md-2 d-flex gap-1 pb-3"><button type="button" className="btn btn-sm btn-outline-danger" onClick={() => removeRow("installation_steps", i)}>حذف</button></div>
              </div>
            ))}
          </SectionCard>
          <SectionCard title="الأسئلة الشائعة" icon="fa-solid fa-circle-question" actions={<button type="button" className="btn btn-sm btn-outline-success" onClick={() => addRow("faqs", { question_ar: "", question_en: "", answer_ar: "", answer_en: "", display_order: form.faqs.length, is_visible: true })}>إضافة سؤال</button>}>
            {form.faqs.map((row, i) => (
              <div key={i} className="row g-2 align-items-end border-bottom pb-2 mb-2">
                <div className="col-md-4"><Field label="السؤال"><input className="form-control form-control-sm" value={row.question_ar} onChange={(e) => updateList("faqs", i, { question_ar: e.target.value })} /></Field></div>
                <div className="col-md-6"><Field label="الإجابة"><textarea className="form-control form-control-sm" rows={2} value={row.answer_ar} onChange={(e) => updateList("faqs", i, { answer_ar: e.target.value })} /></Field></div>
                <div className="col-md-2 d-flex gap-1 pb-3"><button type="button" className="btn btn-sm btn-outline-danger" onClick={() => removeRow("faqs", i)}>حذف</button></div>
              </div>
            ))}
          </SectionCard>
          <SectionCard title="أقسام محتوى إضافية" icon="fa-solid fa-rectangle-list" actions={<button type="button" className="btn btn-sm btn-outline-success" onClick={() => addRow("content_sections", { section_key: `section_${form.content_sections.length + 1}`, title_ar: "", title_en: "", body_ar: "", body_en: "", icon: "", display_order: form.content_sections.length, is_visible: true })}>إضافة قسم</button>}>
            {form.content_sections.map((row, i) => (
              <div key={i} className="row g-2 align-items-end border-bottom pb-2 mb-2">
                <div className="col-md-2"><Field label="المفتاح"><input className="form-control form-control-sm" dir="ltr" value={row.section_key} onChange={(e) => updateList("content_sections", i, { section_key: e.target.value })} /></Field></div>
                <div className="col-md-3"><Field label="العنوان"><input className="form-control form-control-sm" value={row.title_ar} onChange={(e) => updateList("content_sections", i, { title_ar: e.target.value })} /></Field></div>
                <div className="col-md-5"><Field label="المحتوى"><textarea className="form-control form-control-sm" rows={2} value={row.body_ar} onChange={(e) => updateList("content_sections", i, { body_ar: e.target.value })} /></Field></div>
                <div className="col-md-2 d-flex gap-1 pb-3"><button type="button" className="btn btn-sm btn-outline-danger" onClick={() => removeRow("content_sections", i)}>حذف</button></div>
              </div>
            ))}
          </SectionCard>
        </>
      )}

      {tab === "versions" && toolUuid && <ToolVersionManager toolUuid={toolUuid} versions={versions} onChange={load} />}
      {tab === "versions" && !toolUuid && (
        <div className={styles.infoBox}>
          <i className="fas fa-circle-info" />
          احفظ الأداة أولاً قبل رفع الإصدارات.
        </div>
      )}

      {tab === "activation" && (
        <SectionCard title="إعدادات التفعيل والترخيص" icon="fa-solid fa-key">
          <div className={styles.infoBox}>
            <i className="fas fa-shield-halved" />
            هذه الإعدادات تحدد مزوّد التفعيل الفعلي. لا تُخزّن أسرار أو مفاتيح توقيع في هذه الحقول.
          </div>
          <div className="row g-2">
            <div className="col-md-4"><Field label="مزوّد التفعيل"><select className="form-select" value={form.activation.provider} onChange={(e) => setForm({ ...form, activation: { ...form.activation, provider: e.target.value } })}>{providerOptions.map((p) => <option key={p.key} value={p.key}>{p.label}</option>)}</select></Field></div>
            <div className="col-md-4"><Toggle checked={form.activation.activation_enabled} onChange={(v) => setForm({ ...form, activation: { ...form.activation, activation_enabled: v } })} label="التفعيل مفعّل" /></div>
            <div className="col-md-4"><Field label="الحد الأقصى للأجهزة"><input type="number" min={1} className="form-control" value={form.activation.max_devices} onChange={(e) => setForm({ ...form, activation: { ...form.activation, max_devices: e.target.value === "" ? "" : Number(e.target.value) } })} /></Field></div>
            <div className="col-md-4"><Toggle checked={form.activation.requires_admin_approval} onChange={(v) => setForm({ ...form, activation: { ...form.activation, requires_admin_approval: v } })} label="يتطلب موافقة إدارية" /></div>
            <div className="col-md-4"><Toggle checked={form.activation.supports_expiration} onChange={(v) => setForm({ ...form, activation: { ...form.activation, supports_expiration: v } })} label="يدعم تاريخ الانتهاء" /></div>
            <div className="col-md-4"><Toggle checked={form.activation.supports_renewal} onChange={(v) => setForm({ ...form, activation: { ...form.activation, supports_renewal: v } })} label="يدعم التجديد" /></div>
            <div className="col-md-4"><Toggle checked={form.activation.supports_device_revocation} onChange={(v) => setForm({ ...form, activation: { ...form.activation, supports_device_revocation: v } })} label="يدعم إلغاء ربط الأجهزة" /></div>
          </div>
          <div className="mb-2 small text-muted">القدرات الفعلية للمزوّد: {caps.length ? caps.join(" · ") : "لا توجد"}</div>
          {(["activation_requirements", "license_requirements", "device_limitations", "activation_instructions", "renewal_information", "troubleshooting", "support_information"] as const).map((field) => (
            <Field key={field} label={{ activation_requirements: "متطلبات التفعيل", license_requirements: "متطلبات الترخيص", device_limitations: "قيود الأجهزة", activation_instructions: "تعليمات التفعيل", renewal_information: "معلومات التجديد", troubleshooting: "استكشاف الأخطاء", support_information: "معلومات الدعم" }[field]}>
              <textarea className="form-control" rows={2} value={(form.activation as any)[`${field}_ar`]} onChange={(e) => setForm({ ...form, activation: { ...form.activation, [`${field}_ar`]: e.target.value } })} />
            </Field>
          ))}
        </SectionCard>
      )}

      {tab === "media" && toolUuid && (
        <ToolMediaManager toolUuid={toolUuid} media={media} onChange={load} />
      )}
      {tab === "media" && !toolUuid && (
        <div className={styles.infoBox}>
          <i className="fas fa-circle-info" />
          احفظ الأداة أولاً، ثم أضف الصور والفيديوهات والروابط من هذه الصفحة بعد الانتقال التلقائي لتحرير الأداة.
        </div>
      )}

      {tab === "preview" && !toolUuid && (
        <div className={styles.infoBox}>
          <i className="fas fa-circle-info" />
          احفظ الأداة أولاً لتتمكن من معاينتها وإدارة تفعيلها.
        </div>
      )}
      {tab === "preview" && toolUuid && (
        <SectionCard title="معاينة الصفحة العامة" icon="fa-solid fa-eye">
          <p className={styles.hintText}>افتح الصفحة العامة الفعلية للمحتوى المنشور أو المسودة.</p>
          <div className={styles.previewActions}>
            <Link href={`/admin/academy/tools/${toolUuid}/preview`} target="_blank" className={styles.previewBtn}>
              <i className="fas fa-eye" /> فتح معاينة المسودة
            </Link>
            {form.status === "published" && (
              <Link href={`/tools/${form.slug}`} target="_blank" className={`${styles.previewBtn} ${styles.previewBtnSecondary}`}>
                <i className="fas fa-arrow-up-right-from-square" /> فتح الصفحة العامة
              </Link>
            )}
            <Link href={`/admin/academy/tools/${toolUuid}/activation`} className={`${styles.previewBtn} ${styles.previewBtnSecondary}`}>
              <i className="fas fa-key" /> إدارة التفعيل
            </Link>
          </div>
        </SectionCard>
      )}

      {tab === "history" && !toolUuid && (
        <div className={styles.infoBox}>
          <i className="fas fa-circle-info" />
          سيظهر سجل التغييرات بعد إنشاء الأداة وحفظ أول تعديل عليها.
        </div>
      )}
      {tab === "history" && toolUuid && (
        <SectionCard title="سجل التغييرات" icon="fa-solid fa-clock-rotate-left">
          {history.length === 0 ? (
            <div className={styles.emptyMedia}>
              <i className="fas fa-clock-rotate-left" />
              <span>لا توجد تغييرات مسجلة بعد.</span>
            </div>
          ) : (
            <div className={styles.historyTable}>
              <table>
                <thead>
                  <tr><th>الإجراء</th><th>المستخدم</th><th>التاريخ</th></tr>
                </thead>
                <tbody>
                  {history.map((h) => (
                    <tr key={h.uuid}>
                      <td>{h.action}</td>
                      <td>{h.admin?.name || "—"}</td>
                      <td className={styles.historyDate}>{h.created_at ? new Date(h.created_at).toLocaleString("ar-EG") : "—"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </SectionCard>
      )}

      <div className={styles.formFooter}>
        <Link href="/admin/academy/tools" className={styles.backBtn}>
          <i className="fas fa-arrow-right" /> العودة للقائمة
        </Link>
        <button type="button" className={styles.saveBtn} onClick={save} disabled={saving}>
          {saving
            ? <><i className="fas fa-spinner fa-spin" /> جارٍ الحفظ…</>
            : <><i className={toolUuid ? "fas fa-floppy-disk" : "fas fa-plus"} /> {toolUuid ? "حفظ التغييرات" : "إنشاء الأداة"}</>
          }
        </button>
      </div>
    </div>
  );
}
