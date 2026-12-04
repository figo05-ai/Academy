<?php

namespace App\Models;

use App\Models\Concerns\HasPublicUuid;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;

class Tool extends Model
{
    use HasFactory, HasPublicUuid;

    public const STATUS_DRAFT = 'draft';
    public const STATUS_PUBLISHED = 'published';
    public const STATUS_ARCHIVED = 'archived';

    protected $fillable = [
        'uuid', 'slug', 'name_ar', 'name_en', 'category', 'badge',
        'short_description_ar', 'short_description_en', 'description_ar', 'description_en',
        'instructions_ar', 'instructions_en', 'logo_path', 'cover_path', 'icon_bg', 'icon_color',
        'status', 'display_order', 'is_download_public', 'is_visible', 'seo_title',
        'seo_description', 'legacy_key', 'published_at', 'archived_at',
        'created_by_id', 'updated_by_id',
    ];

    protected function casts(): array
    {
        return [
            'is_download_public' => 'boolean',
            'is_visible' => 'boolean',
            'published_at' => 'datetime',
            'archived_at' => 'datetime',
        ];
    }

    public function versions(): HasMany
    {
        return $this->hasMany(ToolVersion::class)->orderByDesc('is_current')->orderByDesc('release_date')->orderByDesc('id');
    }

    public function specifications(): HasMany
    {
        return $this->hasMany(ToolSpecification::class)->orderBy('display_order')->orderBy('id');
    }

    public function features(): HasMany
    {
        return $this->hasMany(ToolFeature::class)->orderBy('display_order')->orderBy('id');
    }

    public function installationSteps(): HasMany
    {
        return $this->hasMany(ToolInstallationStep::class)->orderBy('display_order')->orderBy('id');
    }

    public function faqs(): HasMany
    {
        return $this->hasMany(ToolFaq::class)->orderBy('display_order')->orderBy('id');
    }

    public function media(): HasMany
    {
        return $this->hasMany(ToolMedia::class)->orderBy('display_order')->orderBy('id');
    }

    public function contentSections(): HasMany
    {
        return $this->hasMany(ToolContentSection::class)->orderBy('display_order')->orderBy('id');
    }

    public function activationConfig(): HasOne
    {
        return $this->hasOne(ToolActivationConfig::class);
    }

    public function activationEvents(): HasMany
    {
        return $this->hasMany(ToolActivationEvent::class)->latest('created_at');
    }

    public function downloadEvents(): HasMany
    {
        return $this->hasMany(ToolDownloadEvent::class)->latest('created_at');
    }

    public function currentVersion(): HasOne
    {
        return $this->hasOne(ToolVersion::class)
            ->where('is_current', true)
            ->where('status', 'published');
    }

    public function scopePubliclyVisible(Builder $query): Builder
    {
        return $query->where('status', self::STATUS_PUBLISHED)
            ->where('is_visible', true)
            ->whereNull('archived_at');
    }

    public function scopeOrdered(Builder $query): Builder
    {
        return $query->orderBy('display_order')->orderBy('name_ar');
    }

    public function isPublished(): bool
    {
        return $this->status === self::STATUS_PUBLISHED && $this->is_visible && $this->archived_at === null;
    }

    public function resolveRouteBinding($value, $field = null)
    {
        if ($field) {
            return parent::resolveRouteBinding($value, $field);
        }

        return $this->where(is_string($value) && \Illuminate\Support\Str::isUuid($value) ? 'uuid' : 'slug', $value)->first();
    }
}
