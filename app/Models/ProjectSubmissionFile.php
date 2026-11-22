<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class ProjectSubmissionFile extends Model
{
    use HasFactory;

    protected $fillable = [
        'revision_id',
        'file_type',
        'storage_disk',
        'storage_path',
        'original_filename',
        'mime_type',
        'file_size_bytes',
        'width',
        'height',
        'display_order',
        'is_cover',
    ];

    protected function casts(): array
    {
        return [
            'file_size_bytes' => 'integer',
            'width' => 'integer',
            'height' => 'integer',
            'display_order' => 'integer',
            'is_cover' => 'boolean',
        ];
    }

    public function revision(): BelongsTo
    {
        return $this->belongsTo(ProjectSubmissionRevision::class, 'revision_id');
    }
}
