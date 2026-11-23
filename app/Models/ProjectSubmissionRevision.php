<?php

namespace App\Models;

use App\Models\Concerns\HasPublicUuid;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class ProjectSubmissionRevision extends Model
{
    use HasFactory, HasPublicUuid;

    protected $fillable = [
        'uuid',
        'submission_id',
        'revision_number',
        'project_title',
        'student_notes',
        'is_late',
        'submitted_at',
    ];

    protected function casts(): array
    {
        return [
            'revision_number' => 'integer',
            'is_late' => 'boolean',
            'submitted_at' => 'datetime',
        ];
    }

    public function submission(): BelongsTo
    {
        return $this->belongsTo(StudentProjectSubmission::class, 'submission_id');
    }

    public function files(): HasMany
    {
        return $this->hasMany(ProjectSubmissionFile::class, 'revision_id');
    }

    public function reviewLogs(): HasMany
    {
        return $this->hasMany(ProjectReviewLog::class, 'revision_id');
    }
}
