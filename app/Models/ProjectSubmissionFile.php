<?php

namespace App\Models;

use App\Models\Concerns\HasPublicUuid;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class ProjectSubmissionFile extends Model
{
    use HasFactory, HasPublicUuid;

    protected $fillable = [
        'uuid',
        'revision_id',
        'file_type',
        'slot_type',
        'storage_disk',
        'storage_path',
        'original_filename',
        'mime_type',
        'file_size_bytes',
        'width',
        'height',
        'display_order',
        'is_cover',
        'is_approved_for_public',
        'public_display_order',
    ];

    protected function casts(): array
    {
        return [
            'file_size_bytes' => 'integer',
            'width' => 'integer',
            'height' => 'integer',
            'display_order' => 'integer',
            'is_cover' => 'boolean',
            'is_approved_for_public' => 'boolean',
            'public_display_order' => 'integer',
        ];
    }

    public function revision(): BelongsTo
    {
        return $this->belongsTo(ProjectSubmissionRevision::class, 'revision_id');
    }
}
