<?php

namespace App\Models;

use App\Models\Concerns\HasPublicUuid;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasOne;

class CertificateRequest extends Model
{
    use HasFactory, HasPublicUuid;

    protected $fillable = [
        'uuid',
        'round_enrollment_id',
        'user_id',
        'round_id',
        'eligibility_source',
        'status',
        'is_exception',
        'exception_reason',
        'approved_by_admin_id',
        'approved_at',
        'notes',
    ];

    protected function casts(): array
    {
        return [
            'is_exception' => 'boolean',
            'approved_at' => 'datetime',
        ];
    }

    public function enrollment(): BelongsTo
    {
        return $this->belongsTo(RoundEnrollment::class, 'round_enrollment_id');
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function round(): BelongsTo
    {
        return $this->belongsTo(Round::class);
    }

    public function approvedByAdmin(): BelongsTo
    {
        return $this->belongsTo(User::class, 'approved_by_admin_id');
    }

    public function certificate(): HasOne
    {
        return $this->hasOne(Certificate::class);
    }

    public function scopeApproved($query)
    {
        return $query->where('status', 'approved');
    }

    public function scopeAwaitingEnglishName($query)
    {
        return $query->where('status', 'awaiting_english_name');
    }
}
