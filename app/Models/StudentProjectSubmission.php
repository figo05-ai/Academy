<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;

class StudentProjectSubmission extends Model
{
    use HasFactory;

    protected $fillable = [
        'round_id',
        'user_id',
        'status',
        'extended_deadline_at',
        'extended_by_admin_id',
        'extension_reason',
        'current_revision_number',
        'is_published_to_works',
        'published_at',
        'first_submitted_at',
        'last_submitted_at',
    ];

    protected function casts(): array
    {
        return [
            'extended_deadline_at' => 'datetime',
            'current_revision_number' => 'integer',
            'is_published_to_works' => 'boolean',
            'published_at' => 'datetime',
            'first_submitted_at' => 'datetime',
            'last_submitted_at' => 'datetime',
        ];
    }

    public function round(): BelongsTo
    {
        return $this->belongsTo(Round::class);
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function extendedByAdmin(): BelongsTo
    {
        return $this->belongsTo(User::class, 'extended_by_admin_id');
    }

    public function revisions(): HasMany
    {
        return $this->hasMany(ProjectSubmissionRevision::class, 'submission_id');
    }

    public function latestRevision(): HasOne
    {
        return $this->hasOne(ProjectSubmissionRevision::class, 'submission_id')
            ->latestOfMany('revision_number');
    }

    public function reviewLogs(): HasMany
    {
        return $this->hasMany(ProjectReviewLog::class, 'submission_id');
    }

    public function scopePublished($query)
    {
        return $query->where('is_published_to_works', true);
    }
}
