<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class ProjectSubmissionRevision extends Model
{
    use HasFactory;

    protected $fillable = [
        'submission_id',
        'revision_number',
        'student_notes',
        'submitted_at',
    ];

    protected function casts(): array
    {
        return [
            'revision_number' => 'integer',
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
