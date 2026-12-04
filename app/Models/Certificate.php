<?php

namespace App\Models;

use Carbon\Carbon;
use App\Models\Concerns\HasPublicUuid;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;

class Certificate extends Model
{
    use HasFactory, HasPublicUuid;

    protected static function booted(): void
    {
        static::creating(function (Certificate $certificate) {
            if (empty($certificate->issue_date)) {
                $certificate->issue_date = now()->toDateString();
            }
            if (empty($certificate->issuance_year)) {
                $certificate->issuance_year = (int) ($certificate->issue_date ? Carbon::parse($certificate->issue_date)->format('Y') : now()->format('Y'));
            }
        });
        static::updating(function (Certificate $certificate) {
            // Preserve issue_date_precision on update
            if (! empty($certificate->issue_date_precision)) {
                return;
            }
        });
    }

    protected $fillable = [
        'certificate_request_id',
        'user_id',
        'round_id',
        'course_id',
        'uuid',
        'certificate_number',
        'numeric_sequence',
        'issue_date',
        'issuance_year',
        'student_name_arabic',
        'student_name_english',
        'course_title',
        'round_title',
        'certificate_template_id',
        'template_version',
        'template_name_snapshot',
        'template_layout_snapshot',
        'pdf_storage_disk',
        'pdf_storage_path',
        'pdf_file_hash',
        'pdf_generated_at',
        'is_historical',
        'historical_reference',
        'recipient_email',
        'claim_status',
        'claimed_by_user_id',
        'claim_requested_at',
        'claim_request_notes',
        'claim_reviewed_by_admin_id',
        'claim_reviewed_at',
        'claim_rejection_reason',
        'claim_admin_notes',
        'claim_token_hash',
        'claim_token_expires_at',
        'ownership_linked_at',
        'ownership_linked_by_user_id',
        'is_active',
        'deactivated_at',
        'deactivated_by_admin_id',
        'deactivation_reason',
    ];

    protected function casts(): array
    {
        return [
            'numeric_sequence' => 'integer',
            'issue_date' => 'date',
            'issuance_year' => 'integer',
            'issue_date_precision' => 'string',
            'template_layout_snapshot' => 'array',
            'pdf_generated_at' => 'datetime',
            'is_historical' => 'boolean',
            'claim_requested_at' => 'datetime',
            'claim_reviewed_at' => 'datetime',
            'claim_token_expires_at' => 'datetime',
            'ownership_linked_at' => 'datetime',
            'is_active' => 'boolean',
            'deactivated_at' => 'datetime',
        ];
    }

    public function certificateRequest(): BelongsTo
    {
        return $this->belongsTo(CertificateRequest::class);
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function round(): BelongsTo
    {
        return $this->belongsTo(Round::class);
    }

    public function course(): BelongsTo
    {
        return $this->belongsTo(Course::class);
    }

    public function claimedByUser(): BelongsTo
    {
        return $this->belongsTo(User::class, 'claimed_by_user_id');
    }

    public function claimReviewedByAdmin(): BelongsTo
    {
        return $this->belongsTo(User::class, 'claim_reviewed_by_admin_id');
    }

    public function ownershipLinkedByUser(): BelongsTo
    {
        return $this->belongsTo(User::class, 'ownership_linked_by_user_id');
    }

    public function submitClaim(User $user, ?string $notes = null): void
    {
        $this->update([
            'claim_status' => 'pending_approval',
            'claimed_by_user_id' => $user->id,
            'claim_requested_at' => now(),
            'claim_request_notes' => $notes,
            'issue_date_precision' => null,
        ]);
    }

    public function approveClaim(User $admin, ?string $notes = null): void
    {
        $oldValues = [
            'user_id' => $this->user_id,
            'claim_status' => $this->claim_status,
        ];

        $claimedUserId = $this->claimed_by_user_id;

        $this->update([
            'user_id' => $claimedUserId,
            'claim_status' => 'approved',
            'claim_reviewed_by_admin_id' => $admin->id,
            'claim_reviewed_at' => now(),
            'claim_admin_notes' => $notes,
            'ownership_linked_at' => now(),
            'ownership_linked_by_user_id' => $admin->id,
        ]);

        AuditLog::create([
            'admin_id' => $admin->id,
            'action' => 'certificate_claim_approved',
            'entity_type' => 'Certificate',
            'entity_id' => $this->id,
            'old_values' => $oldValues,
            'new_values' => [
                'user_id' => $claimedUserId,
                'claim_status' => 'approved',
            ],
            'ip_address' => request()->ip() ?? '127.0.0.1',
            'user_agent' => request()->userAgent() ?? 'CLI',
            'created_at' => now(),
        ]);
    }

    public function rejectClaim(User $admin, string $reason, ?string $notes = null): void
    {
        $oldStatus = $this->claim_status;

        $this->update([
            'claim_status' => 'rejected',
            'claim_reviewed_by_admin_id' => $admin->id,
            'claim_reviewed_at' => now(),
            'claim_rejection_reason' => $reason,
            'claim_admin_notes' => $notes,
        ]);

        AuditLog::create([
            'admin_id' => $admin->id,
            'action' => 'certificate_claim_rejected',
            'entity_type' => 'Certificate',
            'entity_id' => $this->id,
            'old_values' => ['claim_status' => $oldStatus],
            'new_values' => [
                'claim_status' => 'rejected',
                'rejection_reason' => $reason,
            ],
            'ip_address' => request()->ip() ?? '127.0.0.1',
            'user_agent' => request()->userAgent() ?? 'CLI',
            'created_at' => now(),
        ]);
    }

    public function deactivatedByAdmin(): BelongsTo
    {
        return $this->belongsTo(User::class, 'deactivated_by_admin_id');
    }

    public function template(): BelongsTo
    {
        return $this->belongsTo(CertificateTemplate::class, 'certificate_template_id');
    }

    public function evaluation(): HasOne
    {
        return $this->hasOne(CourseEvaluation::class);
    }

    public function questionnaireSubmission(): HasOne
    {
        return $this->hasOne(QuestionnaireSubmission::class);
    }

    public function downloadGrants(): HasMany
    {
        return $this->hasMany(CertificateDownloadGrant::class);
    }

    public function scopeActive($query)
    {
        return $query->where('is_active', true);
    }

    public function scopeInactive($query)
    {
        return $query->where('is_active', false);
    }

    /** 
     * Generate the next monotonic certificate number and sequence for an issuance year. 
     * The sequence is global and never resets across calendar years. 
     * 
     * @return array{certificate_number: string, numeric_sequence: int, issuance_year: int} 
     */
    public static function generateNextCertificateNumber(?int $year = null): array
    {
        $issuanceYear = $year ?? (int) now()->format('Y');
        $seq = CertificateSequence::getNextGlobalNumber();
        $minDigits = config('academy.certificates.min_digits', 4);
        $padded = str_pad((string) $seq, $minDigits, '0', STR_PAD_LEFT);
        $certNumber = sprintf('%04d-%s', $issuanceYear, $padded);

        return [
            'certificate_number' => $certNumber,
            'numeric_sequence' => $seq,
            'issuance_year' => $issuanceYear,
        ];
    }
}