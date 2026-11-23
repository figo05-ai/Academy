<?php

namespace App\Models;

use App\Models\Concerns\HasPublicUuid;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;

class StudentProjectSubmission extends Model
{
    use HasFactory, HasPublicUuid;

    protected $fillable = [
        'uuid',
        'round_id',
        'user_id',
        'status',
        'individual_deadline_extension',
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
            'individual_deadline_extension' => 'datetime',
            'current_revision_number' => 'integer',
            'is_published_to_works' => 'boolean',
            'published_at' => 'datetime',
            'first_submitted_at' => 'datetime',
            'last_submitted_at' => 'datetime',
        ];
    }

    public function getExtendedDeadlineAtAttribute()
    {
        return $this->individual_deadline_extension;
    }

    public function setExtendedDeadlineAtAttribute($value)
    {
        $this->attributes['individual_deadline_extension'] = $value;
    }

    public function maxAllowedRevisions(): int
    {
        $maxResubmissions = $this->round?->projectRequirement?->max_resubmissions ?? 2;
        return 1 + $maxResubmissions;
    }

    public function remainingResubmissions(): int
    {
        $maxResubmissions = $this->round?->projectRequirement?->max_resubmissions ?? 2;
        $resubmissionsMade = max(0, $this->current_revision_number - 1);
        return max(0, $maxResubmissions - $resubmissionsMade);
    }

    public function canResubmit(): bool
    {
        return $this->remainingResubmissions() > 0;
    }

    /**
     * Check if the student can submit a new revision at the given timestamp.
     * Takes into account round archive status, configured resubmission limits,
     * submission open window, grace periods, and individual deadline extensions.
     */
    public function canSubmitRevision(?\Carbon\CarbonInterface $now = null): bool
    {
        if ($this->round?->isArchived()) {
            return false;
        }

        if (! $this->canResubmit()) {
            return false;
        }

        if ($this->round && ! $this->round->allowsProjectSubmissions($this->user, $now)) {
            return false;
        }

        return true;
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
