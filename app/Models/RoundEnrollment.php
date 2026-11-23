<?php

namespace App\Models;

use App\Models\Concerns\HasPublicUuid;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasOne;

class RoundEnrollment extends Model
{
    use HasFactory, HasPublicUuid;

    protected $fillable = [
        'uuid',
        'round_id',
        'user_id',
        'invitation_link_id',
        'enrollment_type',
        'enrolled_by_admin_id',
        'status',
        'individual_deadline_extension',
        'extended_by_admin_id',
        'extension_reason',
        'enrolled_at',
        'cancelled_at',
        'cancelled_by_admin_id',
        'cancellation_reason',
    ];

    protected function casts(): array
    {
        return [
            'individual_deadline_extension' => 'datetime',
            'enrolled_at' => 'datetime',
            'cancelled_at' => 'datetime',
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

    public function invitationLink(): BelongsTo
    {
        return $this->belongsTo(RoundInvitationLink::class, 'invitation_link_id');
    }

    public function enrolledByAdmin(): BelongsTo
    {
        return $this->belongsTo(User::class, 'enrolled_by_admin_id');
    }

    public function extendedByAdmin(): BelongsTo
    {
        return $this->belongsTo(User::class, 'extended_by_admin_id');
    }

    public function cancelledByAdmin(): BelongsTo
    {
        return $this->belongsTo(User::class, 'cancelled_by_admin_id');
    }

    public function projectSubmission(): HasOne
    {
        return $this->hasOne(StudentProjectSubmission::class, 'user_id', 'user_id')
            ->whereColumn('student_project_submissions.round_id', 'round_enrollments.round_id');
    }

    public function certificateRequest(): HasOne
    {
        return $this->hasOne(CertificateRequest::class, 'round_enrollment_id');
    }

    public function isActive(): bool
    {
        return $this->status === 'active';
    }

    public function isCancelled(): bool
    {
        return $this->status === 'cancelled';
    }

    public function isCompleted(): bool
    {
        return $this->status === 'completed';
    }

    public function cancel(?User $admin = null, ?string $reason = null): void
    {
        $this->update([
            'status' => 'cancelled',
            'cancelled_at' => now(),
            'cancelled_by_admin_id' => $admin?->id,
            'cancellation_reason' => $reason,
        ]);
    }

    public function reactivate(?User $admin = null): void
    {
        $this->update([
            'status' => 'active',
            'cancelled_at' => null,
            'cancelled_by_admin_id' => null,
            'cancellation_reason' => null,
        ]);
    }

    public function scopeActive($query)
    {
        return $query->where('status', 'active');
    }
}
