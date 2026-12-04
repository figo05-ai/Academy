<?php

namespace App\Http\Controllers\Api\V1;

use App\Models\Tool;
use App\Models\ToolVersion;
use App\Services\Tools\ToolFileService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Routing\Controller;
use Illuminate\Support\Facades\Storage;

class ToolsPublicController extends Controller
{
    public function __construct(private ToolFileService $files) {}

    public function index(): JsonResponse
    {
        $tools = Tool::query()->publiclyVisible()
            ->with(['currentVersion', 'specifications', 'features', 'activationConfig'])
            ->ordered()->get();

        return response()->json([
            'tools' => $tools->map(fn (Tool $tool) => $this->card($tool))->values(),
            'meta' => ['count' => $tools->count()],
        ])->header('Cache-Control', 'no-store');
    }

    public function show(string $slug): JsonResponse
    {
        $tool = Tool::query()->publiclyVisible()
            ->with(['currentVersion', 'versions' => fn ($q) => $q->where('status', 'published')->where('is_download_available', true), 'specifications', 'features', 'installationSteps', 'faqs', 'media', 'contentSections', 'activationConfig'])
            ->where('slug', $this->normalizeSlug($slug))->first();

        abort_unless($tool, 404, 'الأداة غير موجودة.');

        return response()->json(['tool' => $this->detail($tool)])->header('Cache-Control', 'no-store');
    }

    public function preview(string $slug): JsonResponse
    {
        $tool = Tool::query()->where('slug', $this->normalizeSlug($slug))->first();
        abort_unless($tool, 404);
        abort_unless($tool->status !== Tool::STATUS_ARCHIVED, 404);
        $tool->load(['currentVersion', 'versions', 'specifications', 'features', 'installationSteps', 'faqs', 'media', 'contentSections', 'activationConfig']);

        return response()->json(['tool' => $this->detail($tool), 'preview' => true])->header('Cache-Control', 'no-store');
    }

    public function download(Request $request, string $slug, ToolVersion $version)
    {
        $tool = Tool::query()->publiclyVisible()->where('slug', $this->normalizeSlug($slug))->first();
        abort_unless($tool && $version->tool_id === $tool->id, 404);
        abort_unless($version->isPublicDownloadable(), 404);
        abort_unless($tool->is_download_public, 404);

        $absolute = null;
        try {
            $absolute = Storage::disk($version->installer_disk)->path($version->installer_path);
        } catch (\Throwable) {
            if (! Storage::disk($version->installer_disk)->exists($version->installer_path)) {
                abort(404, 'ملف التثبيت غير متاح حالياً.');
            }
            $download = Storage::disk($version->installer_disk)->download($version->installer_path, $version->installer_filename);
        }

        $tool->downloadEvents()->create([
            'tool_version_id' => $version->id,
            'user_id' => $request->user()?->id,
            'ip_address' => $request->ip(),
            'user_agent' => $request->userAgent(),
            'created_at' => now(),
        ]);

        if (isset($download)) {
            return $download;
        }

        return response()->download($absolute, $version->installer_filename, [
            'Content-Type' => 'application/vnd.microsoft.portable-executable',
            'Cache-Control' => 'no-cache, private',
            'X-Checksum-Sha256' => $version->checksum_sha256 ?? '',
        ]);
    }

    private function card(Tool $tool): array
    {
        $version = $tool->currentVersion;
        return [
            'id' => $tool->uuid,
            'anchorId' => $tool->slug,
            'uuid' => $tool->uuid,
            'slug' => $tool->slug,
            'title' => $tool->name_en,
            'subtitle' => $tool->name_ar,
            'badge' => $tool->badge,
            'category' => $tool->category,
            'description' => $tool->short_description_ar,
            'version' => $version?->version_number,
            'fileName' => $version?->installer_filename,
            'fileSize' => $version ? $this->humanSize($version->file_size) : null,
            'fileType' => $version?->architecture,
            'compatibility' => $version?->compatible_versions,
            'href' => "/tools/{$tool->slug}",
            'features' => $tool->features->where('is_visible', true)->take(5)->map(fn ($f) => [
                'id' => $f->id, 'title' => $f->title_ar, 'description' => $f->description_ar, 'icon' => $f->icon,
            ])->values(),
            'instructions' => $tool->instructions_ar,
            'licenseRequirement' => $tool->activationConfig?->license_requirements_ar,
            'ctaText' => 'تحميل الأداة',
            'ctaType' => 'download',
            'downloadUrl' => $version && $version->isPublicDownloadable() ? "/api/v1/tools/{$tool->slug}/versions/{$version->uuid}/download" : null,
            'logo_url' => $this->files->publicUrl($tool->logo_path),
            'cover_url' => $this->files->publicUrl($tool->cover_path),
            'icon_bg' => $tool->icon_bg ?: 'rgba(21, 74, 48, 0.1)',
            'icon_color' => $tool->icon_color ?: '#154a30',
            'specs' => $tool->specifications->where('is_visible', true)->take(2)->map(fn ($s) => [
                'label' => $s->label_ar, 'value' => $s->value_ar, 'dir' => $s->direction,
            ])->values(),
        ];
    }

    private function detail(Tool $tool): array
    {
        $version = $tool->currentVersion;
        $config = $tool->activationConfig;
        $guide = array_values(array_filter([
            $config?->activation_requirements_ar,
            $config?->license_requirements_ar,
            $config?->device_limitations_ar,
            $config?->activation_instructions_ar,
            $config?->renewal_information_ar,
            $config?->troubleshooting_ar,
            $config?->support_information_ar,
        ]));

        return [
            ...$this->card($tool),
            'id' => $tool->uuid,
            'anchorId' => $tool->slug,
            'detailedDescription' => $tool->description_ar,
            'description_en' => $tool->short_description_en,
            'detailedDescription_en' => $tool->description_en,
            'instructions' => $tool->instructions_ar,
            'fileType' => $version?->architecture,
            'licenseRequirement' => $config?->license_requirements_ar,
            'features' => $tool->features->where('is_visible', true)->map(fn ($f) => [
                'id' => $f->id,
                'title' => $f->title_ar,
                'description' => $f->description_ar,
                'icon' => $f->icon,
            ])->values(),
            'installationSteps' => $tool->installationSteps->where('is_visible', true)->values()->map(fn ($s, $i) => [
                'step' => $i + 1,
                'title' => $s->title_ar,
                'description' => $s->instructions_ar,
                'image_url' => $this->files->publicUrl($s->image_path),
                'video_url' => $s->video_url,
            ])->values(),
            'licensingGuide' => $guide,
            'activation' => $config ? [
                'enabled' => (bool) $config->activation_enabled,
                'provider' => $config->provider,
                'activation_requirements' => $config->activation_requirements_ar,
                'license_requirements' => $config->license_requirements_ar,
                'device_limitations' => $config->device_limitations_ar,
                'activation_instructions' => $config->activation_instructions_ar,
                'renewal_information' => $config->renewal_information_ar,
                'troubleshooting' => $config->troubleshooting_ar,
                'support_information' => $config->support_information_ar,
                'max_devices' => $config->max_devices,
            ] : null,
            'faqs' => $tool->faqs->where('is_visible', true)->map(fn ($f) => [
                'question' => $f->question_ar, 'answer' => $f->answer_ar,
            ])->values(),
            'sections' => $tool->contentSections->where('is_visible', true)->map(fn ($s) => [
                'key' => $s->section_key, 'title' => $s->title_ar, 'body' => $s->body_ar, 'icon' => $s->icon,
            ])->values(),
            'media' => $tool->media->where('is_visible', true)->map(fn ($m) => [
                'uuid' => $m->uuid, 'type' => $m->type, 'title' => $m->title,
                'url' => $m->url ?: $this->files->publicUrl($m->path),
            ])->values(),
            'versions' => $tool->versions->map(fn (ToolVersion $v) => [
                'uuid' => $v->uuid,
                'version_number' => $v->version_number,
                'release_date' => $v->release_date?->format('Y-m-d'),
                'file_size' => $v->file_size,
                'checksum_sha256' => $v->checksum_sha256,
                'download_url' => "/api/v1/tools/{$tool->slug}/versions/{$v->uuid}/download",
            ])->values(),
            'downloadUrl' => $version && $version->isPublicDownloadable() ? "/api/v1/tools/{$tool->slug}/versions/{$version->uuid}/download" : null,
            'seo' => [
                'title' => $tool->seo_title,
                'description' => $tool->seo_description,
            ],
        ];
    }

    private function normalizeSlug(string $slug): string
    {
        $slug = strtolower(str_replace('_', '-', trim($slug)));
        return $slug === '3dsmax' ? '3ds-max' : $slug;
    }

    private function humanSize(int $bytes): string
    {
        if ($bytes <= 0) return '0 B';
        $units = ['B', 'KB', 'MB', 'GB'];
        $power = min((int) floor(log($bytes, 1024)), count($units) - 1);
        return number_format($bytes / (1024 ** $power), 1) . ' ' . $units[$power];
    }
}
