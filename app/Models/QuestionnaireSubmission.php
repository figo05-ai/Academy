<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class QuestionnaireSubmission extends Model
{
    use HasFactory;

    protected $fillable = [
        'certificate_id',
        'course_id',
        'user_id',
        'submitted_at',
    ];

    protected function casts(): array
    {
        return [
            'submitted_at' => 'datetime',
        ];
    }

    public function certificate(): BelongsTo
    {
        return $this->belongsTo(Certificate::class);
    }

    public function course(): BelongsTo
    {
        return $this->belongsTo(Course::class);
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function answers(): HasMany
    {
        return $this->hasMany(QuestionnaireAnswer::class, 'submission_id');
    }

    /**
     * Record an immutable answer for a question.
     * Automatically captures the question text and type at this moment.
     */
    public function recordAnswer(QuestionnaireQuestion $question, array $payload): QuestionnaireAnswer
    {
        return $this->answers()->create([
            'question_id' => $question->id,
            'question_text_snapshot' => $question->question_text,
            'question_type_snapshot' => $question->question_type,
            'rating_value' => $payload['rating_value'] ?? null,
            'selected_option' => $payload['selected_option'] ?? null,
            'text_answer' => $payload['text_answer'] ?? null,
        ]);
    }
}
