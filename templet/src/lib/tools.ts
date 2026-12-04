export interface ToolSpec {
  label: string;
  value: string;
  dir?: "ltr" | "rtl";
}

export interface ToolInstallStep {
  step: number;
  title: string;
  description: string;
  image_url?: string | null;
  video_url?: string | null;
}

export interface ToolFeature {
  id?: number;
  title: string;
  description?: string | null;
  icon?: string | null;
}

export interface ToolVersionSummary {
  uuid: string;
  version_number: string;
  release_date?: string | null;
  file_size?: number | null;
  checksum_sha256?: string | null;
  download_url?: string | null;
}

export interface ToolItem {
  id: string;
  slug: string;
  anchorId: string;
  href: string;
  title: string;
  subtitle: string;
  badge: string;
  category: string;
  version: string;
  fileName: string;
  fileSize: string;
  fileType: string;
  compatibility: string;
  description: string;
  detailedDescription: string;
  instructions: string;
  licenseRequirement: string;
  ctaText: string;
  ctaType: "download" | "launch" | "details";
  downloadUrl: string | null;
  authorizeUrl?: string;
  logoUrl?: string | null;
  coverUrl?: string | null;
  iconBg: string;
  iconColor: string;
  features: ToolFeature[];
  specs: ToolSpec[];
  installationSteps: ToolInstallStep[];
  licensingGuide: string[];
  activationProvider?: string;
  activationEnabled?: boolean;
  versions?: ToolVersionSummary[];
  faqs?: { question: string; answer: string }[];
  sections?: { key: string; title: string; body: string; icon?: string | null }[];
  media?: { uuid: string; type: string; title?: string | null; url?: string | null }[];
  seo?: { title?: string | null; description?: string | null };
}

export interface ToolsCatalogResponse {
  tools: ToolItem[];
  meta: { count: number };
}

const BACKEND_URL = (process.env.BACKEND_INTERNAL_URL || process.env.LARAVEL_API_URL || "http://127.0.0.1:8000").replace(/\/+$/, "");

export async function fetchPublicTools(): Promise<ToolItem[]> {
  try {
    const res = await fetch(`${BACKEND_URL}/api/v1/tools`, { cache: "no-store" });
    if (!res.ok) return [];
    const data = (await res.json()) as ToolsCatalogResponse;
    return data.tools ?? [];
  } catch {
    return [];
  }
}

export async function fetchPublicTool(slug: string): Promise<ToolItem | null> {
  try {
    const res = await fetch(`${BACKEND_URL}/api/v1/tools/${encodeURIComponent(slug)}`, { cache: "no-store" });
    if (!res.ok) return null;
    const data = (await res.json()) as { tool: ToolItem };
    return data.tool ?? null;
  } catch {
    return null;
  }
}

export function activationPath(tool: ToolItem): string {
  return tool.activationProvider === "autocad" ? "/autocad/authorize" : tool.activationProvider === "sketchup" ? "/sketchup/authorize" : `/tools/${tool.slug}/authorize`;
}
