<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class ProjectReviewLog extends Model
{
    use HasFactory;

    protected $fillable = [
        'submission_id',
        'revision_id',
        'admin_id',
        'decision',
        'admin_feedback', // Optional per Correction 1
        'reviewed_at',
    ];

    protected function casts(): array
    {
        return [
            'reviewed_at' => 'datetime',
        ];
    }

    public function submission(): BelongsTo
    {
        return $this->belongsTo(StudentProjectSubmission::class, 'submission_id');
    }

    public function revision(): BelongsTo
    {
        return $this->belongsTo(ProjectSubmissionRevision::class, 'revision_id');
    }

    public function admin(): BelongsTo
    {
        return $this->belongsTo(User::class, 'admin_id');
    }
}
