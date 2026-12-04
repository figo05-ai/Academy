<?php

namespace App\Services\Tools;

use App\Models\AuditLog;
use App\Models\Tool;
use App\Models\User;
use Illuminate\Support\Arr;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class ToolContentService
{
    private const COLLECTIONS = [
        'specifications' => [
            'model' => \App\Models\ToolSpecification::class,
            'fields' => ['label_ar', 'label_en', 'value_ar', 'value_en', 'direction', 'display_order', 'is_visible'],
            'required' => ['label_ar', 'value_ar'],
        ],
        'features' => [
            'model' => \App\Models\ToolFeature::class,
            'fields' => ['title_ar', 'title_en', 'description_ar', 'description_en', 'icon', 'display_order', 'is_visible'],
            'required' => ['title_ar'],
        ],
        'installation_steps' => [
            'model' => \App\Models\ToolInstallationStep::class,
            'fields' => ['title_ar', 'title_en', 'instructions_ar', 'instructions_en', 'image_path', 'video_path', 'video_url', 'display_order', 'is_visible'],
            'required' => ['title_ar', 'instructions_ar'],
        ],
        'faqs' => [
            'model' => \App\Models\ToolFaq::class,
            'fields' => ['question_ar', 'question_en', 'answer_ar', 'answer_en', 'display_order', 'is_visible'],
            'required' => ['question_ar', 'answer_ar'],
        ],
        'content_sections' => [
            'model' => \App\Models\ToolContentSection::class,
            'fields' => ['section_key', 'title_ar', 'title_en', 'body_ar', 'body_en', 'icon', 'display_order', 'is_visible'],
            'required' => ['section_key', 'title_ar'],
        ],
    ];

    public function create(array $data, User $actor): Tool
    {
        return DB::transaction(function () use ($data, $actor) {
            $tool = Tool::create([
                ...Arr::only($data, [
                    'slug', 'name_ar', 'name_en', 'category', 'badge', 'short_description_ar',
                    'short_description_en', 'description_ar', 'description_en', 'instructions_ar',
                    'instructions_en', 'icon_bg', 'icon_color', 'status', 'display_order',
                    'is_download_public', 'is_visible', 'seo_title', 'seo_description', 'legacy_key',
                ]),
                'slug' => Str::slug($data['slug']),
                'created_by_id' => $actor->id,
                'updated_by_id' => $actor->id,
                'published_at' => ($data['status'] ?? 'draft') === 'published' ? now() : null,
            ]);

            $this->syncCollections($tool, $data);
            $this->syncActivation($tool, $data['activation'] ?? []);

            AuditLog::record($actor, 'tool_created', $tool, null, $tool->only(['slug', 'name_ar', 'name_en', 'status']));

            return $tool->fresh($this->relations());
        });
    }

    public function update(Tool $tool, array $data, User $actor): Tool
    {
        return DB::transaction(function () use ($tool, $data, $actor) {
            $old = $tool->only(['slug', 'name_ar', 'name_en', 'status', 'is_visible', 'display_order']);
            $status = $data['status'] ?? $tool->status;
            $tool->fill(Arr::only($data, [
                'name_ar', 'name_en', 'category', 'badge', 'short_description_ar',
                'short_description_en', 'description_ar', 'description_en', 'instructions_ar',
                'instructions_en', 'icon_bg', 'icon_color', 'status', 'display_order',
                'is_download_public', 'is_visible', 'seo_title', 'seo_description',
            ]));

            if (isset($data['slug'])) {
                $tool->slug = Str::slug($data['slug']);
            }

            if ($status === Tool::STATUS_PUBLISHED && $tool->status !== Tool::STATUS_PUBLISHED) {
                $tool->published_at = now();
            }
            if ($status === Tool::STATUS_ARCHIVED) {
                $tool->archived_at = now();
            }
            if ($status === Tool::STATUS_PUBLISHED) {
                $tool->archived_at = null;
            }

            $tool->updated_by_id = $actor->id;
            $tool->save();

            $this->syncCollections($tool, $data);
            if (isset($data['activation'])) {
                $this->syncActivation($tool, $data['activation']);
            }

            AuditLog::record($actor, 'tool_updated', $tool, $old, $tool->only(['slug', 'name_ar', 'name_en', 'status', 'is_visible', 'display_order']));

            return $tool->fresh($this->relations());
        });
    }

    public function setStatus(Tool $tool, string $status, User $actor): Tool
    {
        abort_unless(in_array($status, [Tool::STATUS_DRAFT, Tool::STATUS_PUBLISHED, Tool::STATUS_ARCHIVED], true), 422, 'حالة النشر غير صالحة.');

        $old = $tool->only(['status', 'is_visible', 'published_at', 'archived_at']);
        $tool->status = $status;
        if ($status === Tool::STATUS_PUBLISHED) {
            $tool->published_at ??= now();
            $tool->archived_at = null;
            $tool->is_visible = true;
        } elseif ($status === Tool::STATUS_ARCHIVED) {
            $tool->archived_at = now();
        }
        $tool->updated_by_id = $actor->id;
        $tool->save();

        AuditLog::record($actor, "tool_{$status}", $tool, $old, $tool->only(['status', 'is_visible', 'published_at', 'archived_at']));

        return $tool->fresh();
    }

    public function delete(Tool $tool, User $actor): void
    {
        abort(422, 'الأدوات لا تُحذف نهائياً. استخدم الأرشفة للحفاظ على السجلات.');
    }

    public function relations(): array
    {
        return [
            'versions', 'specifications', 'features', 'installationSteps', 'faqs',
            'media', 'contentSections', 'activationConfig',
        ];
    }

    private function syncCollections(Tool $tool, array $data): void
    {
        foreach (self::COLLECTIONS as $key => $config) {
            if (! array_key_exists($key, $data)) {
                continue;
            }

            $tool->{$this->relationFor($key)}()->delete();
            foreach (array_values($data[$key] ?? []) as $index => $row) {
                $payload = Arr::only($row, $config['fields']);
                foreach ($config['required'] as $required) {
                    if (empty($payload[$required])) {
                        continue 2;
                    }
                }
                $payload['display_order'] = $row['display_order'] ?? $index;
                $payload['is_visible'] = (bool) ($row['is_visible'] ?? true);
                $tool->{$this->relationFor($key)}()->create($payload);
            }
        }
    }

    private function syncActivation(Tool $tool, array $activation): void
    {
        if ($activation === []) {
            return;
        }

        $tool->activationConfig()->updateOrCreate(['tool_id' => $tool->id], [
            ...Arr::only($activation, [
                'activation_enabled', 'provider', 'max_devices', 'requires_admin_approval',
                'supports_expiration', 'supports_renewal', 'supports_device_revocation',
                'activation_requirements_ar', 'activation_requirements_en',
                'license_requirements_ar', 'license_requirements_en',
                'device_limitations_ar', 'device_limitations_en',
                'activation_instructions_ar', 'activation_instructions_en',
                'renewal_information_ar', 'renewal_information_en',
                'troubleshooting_ar', 'troubleshooting_en',
                'support_information_ar', 'support_information_en',
            ]),
            'activation_enabled' => (bool) ($activation['activation_enabled'] ?? false),
            'provider' => $activation['provider'] ?? 'none',
            'requires_admin_approval' => (bool) ($activation['requires_admin_approval'] ?? false),
            'supports_expiration' => (bool) ($activation['supports_expiration'] ?? false),
            'supports_renewal' => (bool) ($activation['supports_renewal'] ?? false),
            'supports_device_revocation' => (bool) ($activation['supports_device_revocation'] ?? false),
        ]);
    }

    private function relationFor(string $key): string
    {
        return match ($key) {
            'specifications' => 'specifications',
            'features' => 'features',
            'installation_steps' => 'installationSteps',
            'faqs' => 'faqs',
            'content_sections' => 'contentSections',
        };
    }
}
