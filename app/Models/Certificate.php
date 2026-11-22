<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;

class Certificate extends Model
{
    use HasFactory;

    protected $fillable = [
        'certificate_request_id',
        'user_id',
        'round_id',
        'uuid',
        'certificate_number',
        'numeric_sequence',
        'issuance_year',
        'student_name_arabic',
        'student_name_english',
        'course_title',
        'round_title',
        'certificate_template_id',
        'template_version',
        'template_name_snapshot',
        'pdf_storage_disk',
        'pdf_storage_path',
        'pdf_file_hash',
        'pdf_generated_at',
        'is_active',
        'deactivated_at',
        'deactivated_by_admin_id',
        'deactivation_reason',
    ];

    protected function casts(): array
    {
        return [
            'numeric_sequence' => 'integer',
            'issuance_year' => 'integer',
            'pdf_generated_at' => 'datetime',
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
}
