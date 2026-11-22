<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;

class Round extends Model
{
    use HasFactory;

    protected $fillable = [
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
            'start_date' => 'date',
            'end_date' => 'date',
            'closed_at' => 'datetime',
            'is_project_required' => 'boolean',
            'capacity' => 'integer',
            'enrolled_count' => 'integer',
        ];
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

    public function scopeActive($query)
    {
        return $query->where('status', 'active');
    }

    public function scopeClosed($query)
    {
        return $query->where('status', 'closed');
    }
}
