<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class CourseEvaluation extends Model
{
    use HasFactory;

    protected $table = 'legacy_course_evaluations';

    protected $fillable = [
        'certificate_id',
        'user_id',
        'content_rating',
        'instructor_rating',
        'organization_rating',
        'improvement_suggestions',
        'submitted_at',
    ];

    protected function casts(): array
    {
        return [
            'content_rating' => 'integer',
            'instructor_rating' => 'integer',
            'organization_rating' => 'integer',
            'submitted_at' => 'datetime',
        ];
    }

    public function certificate(): BelongsTo
    {
        return $this->belongsTo(Certificate::class);
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }
}
