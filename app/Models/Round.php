<?php

namespace App\Models;

use App\Models\Concerns\HasPublicUuid;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;

class Round extends Model
{
    use HasFactory, HasPublicUuid;

    protected static function booted(): void
    {
        static::updating(function (Round $round) {
            if ($round->isDirty('course_id')) {
                throw new \DomainException('Course cannot be changed after round creation.');
            }
            if ($round->isDirty('type')) {
                throw new \DomainException('Round type cannot be changed after creation.');
            }
            if ($round->isDirty('capacity') && $round->capacity < $round->enrolled_count) {
                throw new \DomainException('Round capacity cannot be reduced below current occupied seats.');
            }
            if ($round->isDirty('is_project_required') && $round->enrollments()->exists()) {
                throw new \DomainException('Project-required setting cannot be changed after student enrollments exist.');
            }
        });
    }

    protected $fillable = [
        'uuid',
        'course_id',
        'round_number',
        'title',
        'type',
        'status',
        'capacity',
        'enrolled_count',
        'start_date',
        'end_date',
        'is_project_required',
        'closed_at',
        'created_by_admin_id',
    ];

    protected function casts(): array
    {
        return [
            'start_date' => 'datetime',
            'end_date' => 'datetime',
            'closed_at' => 'datetime',
            'is_project_required' => 'boolean',
            'capacity' => 'integer',
            'enrolled_count' => 'integer',
        ];
    }

    public function getStartsAtAttribute()
    {
        return $this->start_date;
    }

    public function getEndsAtAttribute()
    {
        return $this->end_date;
    }

    public function getProjectSubmissionDeadlineAttribute()
    {
        return $this->projectRequirement?->submissions_close_at;
    }

    public function getGracePeriodDaysAttribute(): int
    {
        return $this->projectRequirement?->grace_period_days ?? 0;
    }

    public function course(): BelongsTo
    {
        return $this->belongsTo(Course::class);
    }

    public function createdByAdmin(): BelongsTo
    {
        return $this->belongsTo(User::class, 'created_by_admin_id');
    }

    public function projectRequirement(): HasOne
    {
        return $this->hasOne(RoundProjectRequirement::class);
    }

    public function invitationLinks(): HasMany
    {
        return $this->hasMany(RoundInvitationLink::class);
    }

    public function enrollments(): HasMany
    {
        return $this->hasMany(RoundEnrollment::class);
    }

    public function projectSubmissions(): HasMany
    {
        return $this->hasMany(StudentProjectSubmission::class);
    }

    public function certificateRequests(): HasMany
    {
        return $this->hasMany(CertificateRequest::class);
    }

    public function certificates(): HasMany
    {
        return $this->hasMany(Certificate::class);
    }

    public function isArchived(): bool
    {
        return $this->status === 'archived';
    }

    public function isClosed(): bool
    {
        return $this->status === 'closed';
    }

    public function isActive(): bool
    {
        return $this->status === 'active';
    }

    public function isDraft(): bool
    {
        return $this->status === 'draft';
    }

    public function getGracePeriodEndsAtAttribute(): ?\Carbon\Carbon
    {
        return $this->projectRequirement?->grace_period_ends_at;
    }

    public function hasAvailableCapacity(): bool
    {
        return $this->enrolled_count < $this->capacity;
    }

    public function remainingCapacity(): int
    {
        return max(0, $this->capacity - $this->enrolled_count);
    }

    public function activate(?User $admin = null): void
    {
        if ($this->isArchived()) {
            throw new \DomainException('Cannot activate an archived round.');
        }

        $this->update([
            'status' => 'active',
            'closed_at' => null,
        ]);
    }

    public function close(?User $admin = null): void
    {
        if ($this->isArchived()) {
            throw new \DomainException('Cannot close an archived round.');
        }

        $this->update([
            'status' => 'closed',
            'closed_at' => now(),
        ]);
    }

    public function reopen(?\Carbon\CarbonInterface $newEndDate = null, ?User $admin = null): void
    {
        if ($this->isArchived()) {
            throw new \DomainException('Cannot reopen an archived round directly. Restore it to closed first.');
        }

        $updates = [
            'status' => 'active',
            'closed_at' => null,
        ];

        if ($newEndDate) {
            $updates['end_date'] = $newEndDate;
        }

        $this->update($updates);
    }

    public function archive(?User $admin = null): void
    {
        $this->update([
            'status' => 'archived',
        ]);
    }

    public function restoreToClosed(?User $admin = null): void
    {
        if (! $this->isArchived()) {
            throw new \DomainException('Only archived rounds can be restored to closed.');
        }

        $this->update([
            'status' => 'closed',
            'closed_at' => $this->closed_at ?? now(),
        ]);
    }

    public function canBeDeleted(): bool
    {
        return $this->isDraft()
            && $this->enrolled_count === 0
            && $this->enrollments()->count() === 0
            && $this->invitationLinks()->count() === 0
            && $this->projectSubmissions()->count() === 0;
    }

    /**
     * Determine if student workflows (enrollments, submissions, requests) are permitted.
     * Archived rounds strictly block all student workflows.
     */
    public function allowsStudentWorkflows(): bool
    {
        return ! $this->isArchived();
    }

    /**
     * Determine if project submissions are currently allowed for this round.
     * Archived rounds strictly block submissions.
     * Closed rounds permit submissions if within open window, grace period, or individual student extension.
     */
    public function allowsProjectSubmissions(?User $student = null, ?\Carbon\CarbonInterface $now = null): bool
    {
        if ($this->isArchived()) {
            return false;
        }

        if (! $this->is_project_required || $this->status === 'draft') {
            return false;
        }

        $requirement = $this->projectRequirement;
        if (! $requirement) {
            return false;
        }

        $now = $now ?? now();

        // 1. Check individual student deadline extension (on enrollment or existing submission)
        if ($student) {
            $enrollment = $this->enrollments()->where('user_id', $student->id)->where('status', 'active')->first();
            if ($enrollment && $enrollment->individual_deadline_extension && $now->lte($enrollment->individual_deadline_extension)) {
                return true;
            }

            $submission = $this->projectSubmissions()->where('user_id', $student->id)->first();
            if ($submission && $submission->individual_deadline_extension && $now->lte($submission->individual_deadline_extension)) {
                return true;
            }
        }

        // 2. Check open window
        if ($requirement->isOpen($now)) {
            return true;
        }

        // 3. Check grace period (explicit datetime or configured days)
        if ($requirement->isInGracePeriod($now)) {
            return true;
        }

        return false;
    }

    public function scopeActive($query)
    {
        return $query->where('status', 'active');
    }

    public function scopeClosed($query)
    {
        return $query->where('status', 'closed');
    }

    public function scopeArchived($query)
    {
        return $query->where('status', 'archived');
    }
}
