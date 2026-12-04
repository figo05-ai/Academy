<?php

namespace App\Models;

use App\Models\Concerns\HasPublicUuid;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class ToolVersion extends Model
{
    use HasPublicUuid;

    protected $fillable = [
        'uuid', 'tool_id', 'version_number', 'release_date', 'release_notes',
        'supported_os', 'compatible_versions', 'architecture', 'installer_filename',
        'installer_path', 'installer_disk', 'file_size', 'checksum_sha256',
        'is_download_available', 'status', 'is_current', 'created_by_id',
    ];

    protected function casts(): array
    {
        return [
            'release_date' => 'date',
            'is_download_available' => 'boolean',
            'is_current' => 'boolean',
            'file_size' => 'integer',
        ];
    }

    public function tool(): BelongsTo
    {
        return $this->belongsTo(Tool::class);
    }

    public function downloadEvents(): HasMany
    {
        return $this->hasMany(ToolDownloadEvent::class);
    }

    public function isPublicDownloadable(): bool
    {
        return $this->status === 'published'
            && $this->is_download_available
            && $this->installer_path !== null;
    }

    public function resolveRouteBinding($value, $field = null)
    {
        if ($field) {
            return parent::resolveRouteBinding($value, $field);
        }

        return $this->where(is_string($value) && \Illuminate\Support\Str::isUuid($value) ? 'uuid' : 'id', $value)->first();
    }
}
