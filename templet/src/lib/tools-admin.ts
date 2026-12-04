export interface ToolActivationForm {
  activation_enabled: boolean;
  provider: string;
  max_devices: number | "";
  requires_admin_approval: boolean;
  supports_expiration: boolean;
  supports_renewal: boolean;
  supports_device_revocation: boolean;
  activation_requirements_ar: string;
  activation_requirements_en: string;
  license_requirements_ar: string;
  license_requirements_en: string;
  device_limitations_ar: string;
  device_limitations_en: string;
  activation_instructions_ar: string;
  activation_instructions_en: string;
  renewal_information_ar: string;
  renewal_information_en: string;
  troubleshooting_ar: string;
  troubleshooting_en: string;
  support_information_ar: string;
  support_information_en: string;
}

export interface ToolEditorForm {
  slug: string;
  name_ar: string;
  name_en: string;
  category: string;
  badge: string;
  short_description_ar: string;
  short_description_en: string;
  description_ar: string;
  description_en: string;
  instructions_ar: string;
  instructions_en: string;
  icon_bg: string;
  icon_color: string;
  status: "draft" | "published" | "archived";
  display_order: number;
  is_download_public: boolean;
  is_visible: boolean;
  seo_title: string;
  seo_description: string;
  specifications: Array<{ label_ar: string; value_ar: string; label_en: string; value_en: string; direction: "rtl" | "ltr"; display_order: number; is_visible: boolean }>;
  features: Array<{ title_ar: string; title_en: string; description_ar: string; description_en: string; icon: string; display_order: number; is_visible: boolean }>;
  installation_steps: Array<{ title_ar: string; title_en: string; instructions_ar: string; instructions_en: string; image_path: string; video_path: string; video_url: string; display_order: number; is_visible: boolean }>;
  faqs: Array<{ question_ar: string; question_en: string; answer_ar: string; answer_en: string; display_order: number; is_visible: boolean }>;
  content_sections: Array<{ section_key: string; title_ar: string; title_en: string; body_ar: string; body_en: string; icon: string; display_order: number; is_visible: boolean }>;
  activation: ToolActivationForm;
}

export const emptyActivation: ToolActivationForm = {
  activation_enabled: false,
  provider: "none",
  max_devices: "",
  requires_admin_approval: false,
  supports_expiration: false,
  supports_renewal: false,
  supports_device_revocation: false,
  activation_requirements_ar: "",
  activation_requirements_en: "",
  license_requirements_ar: "",
  license_requirements_en: "",
  device_limitations_ar: "",
  device_limitations_en: "",
  activation_instructions_ar: "",
  activation_instructions_en: "",
  renewal_information_ar: "",
  renewal_information_en: "",
  troubleshooting_ar: "",
  troubleshooting_en: "",
  support_information_ar: "",
  support_information_en: "",
};

export const emptyToolForm: ToolEditorForm = {
  slug: "",
  name_ar: "",
  name_en: "",
  category: "",
  badge: "",
  short_description_ar: "",
  short_description_en: "",
  description_ar: "",
  description_en: "",
  instructions_ar: "",
  instructions_en: "",
  icon_bg: "rgba(21, 74, 48, 0.1)",
  icon_color: "#154a30",
  status: "draft",
  display_order: 0,
  is_download_public: true,
  is_visible: true,
  seo_title: "",
  seo_description: "",
  specifications: [],
  features: [],
  installation_steps: [],
  faqs: [],
  content_sections: [],
  activation: { ...emptyActivation },
};

export function formFromTool(tool: any): ToolEditorForm {
  const source = { ...tool };
  delete source.logo_path;
  delete source.cover_path;
  return {
    ...emptyToolForm,
    ...Object.fromEntries(Object.keys(emptyToolForm).map((k) => [k, source[k] ?? (emptyToolForm as any)[k]])),
    specifications: tool.specifications ?? [],
    features: tool.features ?? [],
    installation_steps: tool.installation_steps ?? [],
    faqs: tool.faqs ?? [],
    content_sections: tool.content_sections ?? [],
    activation: { ...emptyActivation, ...(tool.activation ?? {}) },
  };
}

export function formDataForTool(form: ToolEditorForm, files?: { logo?: File | null; cover?: File | null }): FormData {
  const fd = new FormData();
  Object.entries(form).forEach(([key, value]) => {
    if (key === "activation" || key === "logo_path" || key === "cover_path") return;
    if (Array.isArray(value)) {
      value.forEach((row, index) => {
        Object.entries(row).forEach(([field, fieldValue]) => {
          fd.append(`${key}[${index}][${field}]`, fieldValue === true ? "1" : fieldValue === false ? "0" : String(fieldValue ?? ""));
        });
      });
    } else if (typeof value === "boolean") {
      fd.append(key, value ? "1" : "0");
    } else {
      fd.append(key, String(value ?? ""));
    }
  });
  Object.entries(form.activation).forEach(([field, value]) => {
    fd.append(`activation[${field}]`, typeof value === "boolean" ? (value ? "1" : "0") : String(value ?? ""));
  });
  if (files?.logo) fd.append("logo", files.logo);
  if (files?.cover) fd.append("cover", files.cover);
  return fd;
}
