<?php

namespace App\Models;

use App\Models\Concerns\HasPublicUuid;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class ToolMedia extends Model
{
    use HasPublicUuid;

    protected $fillable = [
        'uuid', 'tool_id', 'type', 'title', 'path', 'url', 'disk', 'mime_type',
        'size', 'display_order', 'is_visible', 'uploaded_by_id',
    ];

    protected function casts(): array
    {
        return [
            'is_visible' => 'boolean',
            'size' => 'integer',
        ];
    }

    public function tool(): BelongsTo
    {
        return $this->belongsTo(Tool::class);
    }

    public function resolveRouteBinding($value, $field = null)
    {
        if ($field) {
            return parent::resolveRouteBinding($value, $field);
        }

        return $this->where(is_string($value) && \Illuminate\Support\Str::isUuid($value) ? 'uuid' : 'id', $value)->first();
    }
}
