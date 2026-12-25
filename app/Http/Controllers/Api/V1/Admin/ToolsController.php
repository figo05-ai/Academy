<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Requests\Admin\Tools\SaveToolRequest;
use App\Models\AuditLog;
use App\Models\Tool;
use App\Models\ToolActivationConfig;
use App\Models\ToolVersion;
use App\Services\Tools\ActivationProviderRegistry;
use App\Services\Tools\LegacyToolImporter;
use App\Services\Tools\ToolContentService;
use App\Services\Tools\ToolFileService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Routing\Controller;
use Illuminate\Foundation\Auth\Access\AuthorizesRequests;
use Illuminate\Support\Arr;
use Illuminate\Support\Str;

class ToolsController extends Controller
{
    use AuthorizesRequests;

    public function __construct(
        private ToolContentService $content,
        private ToolFileService $files,
        private ActivationProviderRegistry $providers,
    ) {}

    public function index(Request $request): JsonResponse
    {
        $this->authorize('viewAny', Tool::class);
        abort_unless($request->user()->canManageTools(), 403, 'لا تملك صلاحية إدارة الأدوات.');
        $validated = $request->validate([
            'search' => 'nullable|string|max:120',
            'status' => 'nullable|in:all,draft,published,archived',
            'per_page' => 'nullable|integer|min:1|max:100',
        ]);

        $query = Tool::query()->with('activationConfig')->withCount('versions');
        if ($search = trim($validated['search'] ?? '')) {
            $query->where(fn ($q) => $q->where('name_ar', 'like', "%{$search}%")
                ->orWhere('name_en', 'like', "%{$search}%")
                ->orWhere('slug', 'like', "%{$search}%")
                ->orWhere('category', 'like', "%{$search}%"));
        }
        if (($validated['status'] ?? 'all') !== 'all') {
            $query->where('status', $validated['status']);
        }

        $paginator = $query->ordered()->paginate((int) ($validated['per_page'] ?? 20));

        return response()->json([
            'tools' => collect($paginator->items())->map(fn (Tool $tool) => $this->summary($tool))->values(),
            'meta' => [
                'current_page' => $paginator->currentPage(),
                'last_page' => $paginator->lastPage(),
                'per_page' => $paginator->perPage(),
                'total' => $paginator->total(),
            ],
            'provider_catalog' => $this->providers->catalog(),
            'stats' => [
                'total' => Tool::count(),
                'draft' => Tool::where('status', 'draft')->count(),
                'published' => Tool::where('status', 'published')->count(),
                'archived' => Tool::where('status', 'archived')->count(),
            ],
        ]);
    }

    public function show(Tool $tool): JsonResponse
    {
        $this->authorize('view', $tool);
        $tool->load($this->content->relations());

        return response()->json([
            'tool' => $this->detail($tool),
            'provider_catalog' => $this->providers->catalog(),
            'history' => $this->history($tool),
        ]);
    }

    public function store(SaveToolRequest $request): JsonResponse
    {
        $tool = $this->content->create($this->payload($request), $request->user());

        return response()->json([
            'message' => 'تم إنشاء الأداة بنجاح.',
            'tool' => $this->detail($tool->load($this->content->relations())),
        ], 201);
    }

    public function update(SaveToolRequest $request, Tool $tool): JsonResponse
    {
        $tool = $this->content->update($tool, $this->payload($request, $tool), $request->user());

        return response()->json([
            'message' => 'تم تحديث الأداة بنجاح.',
            'tool' => $this->detail($tool->load($this->content->relations())),
        ]);
    }

    public function publish(Request $request, Tool $tool): JsonResponse
    {
        $this->authorize('publish', $tool);
        return $this->statusResponse($tool, Tool::STATUS_PUBLISHED, $request);
    }

    public function unpublish(Request $request, Tool $tool): JsonResponse
    {
        $this->authorize('publish', $tool);
        return $this->statusResponse($tool, Tool::STATUS_DRAFT, $request);
    }

    public function archive(Request $request, Tool $tool): JsonResponse
    {
        $this->authorize('archive', $tool);
        return $this->statusResponse($tool, Tool::STATUS_ARCHIVED, $request);
    }

    public function restore(Request $request, Tool $tool): JsonResponse
    {
        $this->authorize('restore', $tool);
        return $this->statusResponse($tool, Tool::STATUS_DRAFT, $request);
    }

    public function reorder(Request $request): JsonResponse
    {
        $this->authorize('viewAny', Tool::class);
        $validated = $request->validate([
            'tools' => ['required', 'array'],
            'tools.*.uuid' => ['required', 'uuid', 'exists:tools,uuid'],
            'tools.*.display_order' => ['required', 'integer', 'min:0'],
        ]);

        foreach ($validated['tools'] as $row) {
            $tool = Tool::where('uuid', $row['uuid'])->firstOrFail();
            $old = $tool->display_order;
            $tool->update(['display_order' => $row['display_order'], 'updated_by_id' => $request->user()->id]);
            if ($old !== (int) $row['display_order']) {
                AuditLog::record($request->user(), 'tool_reordered', $tool, ['display_order' => $old], ['display_order' => (int) $row['display_order']]);
            }
        }

        return response()->json(['message' => 'تم تحديث ترتيب الأدوات.']);
    }

    public function preview(Tool $tool): JsonResponse
    {
        $this->authorize('view', $tool);
        $tool->load($this->content->relations());

        return response()->json(['tool' => $this->publicDetail($tool, true), 'preview' => true]);
    }

    public function importLegacy(Request $request): JsonResponse
    {
        $this->authorize('viewAny', Tool::class);
        $result = app(LegacyToolImporter::class)->import($request->boolean('dry_run'));

        return response()->json(['message' => 'تمت معالجة بيانات الأدوات الحالية.', 'result' => $result]);
    }

    private function statusResponse(Tool $tool, string $status, Request $request): JsonResponse
    {
        $tool = $this->content->setStatus($tool, $status, $request->user());
        return response()->json(['message' => 'تم تحديث حالة الأداة.', 'tool' => $this->summary($tool->loadCount('versions'))]);
    }

    private function payload(SaveToolRequest $request, ?Tool $tool = null): array
    {
        $data = $request->validated();
        unset($data['logo'], $data['cover']);

        if ($request->hasFile('logo')) {
            $data['logo_path'] = $this->files->storeImage($request->file('logo'), $tool ?? new Tool(), 'logo');
        } elseif ($tool?->logo_path) {
            $data['logo_path'] = $tool->logo_path;
        }
        if ($request->hasFile('cover')) {
            $data['cover_path'] = $this->files->storeImage($request->file('cover'), $tool ?? new Tool(), 'cover');
        } elseif ($tool?->cover_path) {
            $data['cover_path'] = $tool->cover_path;
        }

        return $data;
    }

    private function summary(Tool $tool): array
    {
        $current = $tool->versions->firstWhere('is_current', true);
        return [
            'uuid' => $tool->uuid,
            'slug' => $tool->slug,
            'name_ar' => $tool->name_ar,
            'name_en' => $tool->name_en,
            'category' => $tool->category,
            'badge' => $tool->badge,
            'status' => $tool->status,
            'is_visible' => (bool) $tool->is_visible,
            'is_download_public' => (bool) $tool->is_download_public,
            'display_order' => $tool->display_order,
            'versions_count' => $tool->versions_count ?? $tool->versions->count(),
            'current_version' => $current?->version_number,
            'activation_provider' => $tool->activationConfig?->provider ?? 'none',
            'activation_enabled' => (bool) ($tool->activationConfig?->activation_enabled ?? false),
            'logo_url' => $this->files->publicUrl($tool->logo_path),
            'cover_url' => $this->files->publicUrl($tool->cover_path),
            'published_at' => $tool->published_at?->toIso8601String(),
            'updated_at' => $tool->updated_at?->toIso8601String(),
        ];
    }

    private function detail(Tool $tool): array
    {
        return [
            ...$this->summary($tool),
            'short_description_ar' => $tool->short_description_ar,
            'short_description_en' => $tool->short_description_en,
            'description_ar' => $tool->description_ar,
            'description_en' => $tool->description_en,
            'instructions_ar' => $tool->instructions_ar,
            'instructions_en' => $tool->instructions_en,
            'icon_bg' => $tool->icon_bg,
            'icon_color' => $tool->icon_color,
            'seo_title' => $tool->seo_title,
            'seo_description' => $tool->seo_description,
            'logo_path' => $tool->logo_path,
            'cover_path' => $tool->cover_path,
            'specifications' => $tool->specifications->map(fn ($s) => $s->only(['label_ar', 'label_en', 'value_ar', 'value_en', 'direction', 'display_order', 'is_visible']))->values(),
            'features' => $tool->features->map(fn ($f) => $f->only(['title_ar', 'title_en', 'description_ar', 'description_en', 'icon', 'display_order', 'is_visible']))->values(),
            'installation_steps' => $tool->installationSteps->map(fn ($s) => $s->only(['title_ar', 'title_en', 'instructions_ar', 'instructions_en', 'image_path', 'video_path', 'video_url', 'display_order', 'is_visible']))->values(),
            'faqs' => $tool->faqs->map(fn ($f) => $f->only(['question_ar', 'question_en', 'answer_ar', 'answer_en', 'display_order', 'is_visible']))->values(),
            'content_sections' => $tool->contentSections->map(fn ($s) => $s->only(['section_key', 'title_ar', 'title_en', 'body_ar', 'body_en', 'icon', 'display_order', 'is_visible']))->values(),
            'media' => $tool->media->map(fn ($m) => [
                'uuid' => $m->uuid,
                'type' => $m->type,
                'title' => $m->title,
                'url' => $m->url ?: $this->files->publicUrl($m->path),
                'path' => $m->path,
                'mime_type' => $m->mime_type,
                'size' => $m->size,
                'display_order' => $m->display_order,
                'is_visible' => (bool) $m->is_visible,
            ])->values(),
            'activation' => $tool->activationConfig?->only([
                'activation_enabled', 'provider', 'max_devices', 'requires_admin_approval', 'supports_expiration',
                'supports_renewal', 'supports_device_revocation', 'activation_requirements_ar', 'activation_requirements_en',
                'license_requirements_ar', 'license_requirements_en', 'device_limitations_ar', 'device_limitations_en',
                'activation_instructions_ar', 'activation_instructions_en', 'renewal_information_ar', 'renewal_information_en',
                'troubleshooting_ar', 'troubleshooting_en', 'support_information_ar', 'support_information_en',
            ]),
            'versions' => $tool->versions->map(fn (ToolVersion $v) => $this->version($v))->values(),
        ];
    }

    private function version(ToolVersion $version): array
    {
        return [
            'uuid' => $version->uuid,
            'version_number' => $version->version_number,
            'release_date' => $version->release_date?->format('Y-m-d'),
            'release_notes' => $version->release_notes,
            'supported_os' => $version->supported_os,
            'compatible_versions' => $version->compatible_versions,
            'architecture' => $version->architecture,
            'installer_filename' => $version->installer_filename,
            'file_size' => $version->file_size,
            'checksum_sha256' => $version->checksum_sha256,
            'is_download_available' => (bool) $version->is_download_available,
            'status' => $version->status,
            'is_current' => (bool) $version->is_current,
            'download_url' => $version->isPublicDownloadable() ? "/api/v1/tools/{$version->tool->slug}/versions/{$version->uuid}/download" : null,
        ];
    }

    private function history(Tool $tool): array
    {
        return AuditLog::where('entity_type', 'Tool')->where('entity_id', $tool->id)
            ->with('admin:id,name,email')->latest('created_at')->limit(100)->get()
            ->map(fn (AuditLog $log) => [
                'uuid' => $log->uuid,
                'action' => $log->action,
                'admin' => $log->admin?->only(['name', 'email']),
                'old_values' => $log->old_values,
                'new_values' => $log->new_values,
                'created_at' => $log->created_at?->toIso8601String(),
            ])->values()->all();
    }

    private function publicDetail(Tool $tool, bool $preview = false): array
    {
        return [
            'id' => $tool->uuid,
            'slug' => $tool->slug,
            'title' => $tool->name_en,
            'subtitle' => $tool->name_ar,
            'badge' => $tool->badge,
            'category' => $tool->category,
            'version' => $tool->currentVersion?->version_number,
            'fileName' => $tool->currentVersion?->installer_filename,
            'fileSize' => $tool->currentVersion ? $this->humanSize($tool->currentVersion->file_size) : null,
            'fileType' => $tool->currentVersion?->architecture,
            'compatibility' => $tool->currentVersion?->compatible_versions,
            'description' => $tool->short_description_ar,
            'detailedDescription' => $tool->description_ar,
            'instructions' => $tool->instructions_ar,
            'licenseRequirement' => $tool->activationConfig?->license_requirements_ar,
            'features' => $tool->features->where('is_visible', true)->pluck('title_ar')->values(),
            'specs' => $tool->specifications->where('is_visible', true)->map(fn ($s) => ['label' => $s->label_ar, 'value' => $s->value_ar, 'dir' => $s->direction])->values(),
            'installationSteps' => $tool->installationSteps->where('is_visible', true)->values()->map(fn ($s, $i) => ['step' => $i + 1, 'title' => $s->title_ar, 'description' => $s->instructions_ar])->values(),
            'licensingGuide' => array_values(array_filter([
                $tool->activationConfig?->activation_requirements_ar,
                $tool->activationConfig?->device_limitations_ar,
                $tool->activationConfig?->activation_instructions_ar,
                $tool->activationConfig?->renewal_information_ar,
                $tool->activationConfig?->troubleshooting_ar,
            ])),
            'downloadUrl' => $tool->currentVersion?->isPublicDownloadable() ? "/api/v1/tools/{$tool->slug}/versions/{$tool->currentVersion->uuid}/download" : null,
            'isPreview' => $preview,
        ];
    }

    private function humanSize(int $bytes): string
    {
        if ($bytes <= 0) return '0 B';
        $units = ['B', 'KB', 'MB', 'GB'];
        $power = min((int) floor(log($bytes, 1024)), count($units) - 1);
        return number_format($bytes / (1024 ** $power), 1) . ' ' . $units[$power];
    }
}
