<?php

namespace App\Models;

use App\Models\Concerns\HasPublicUuid;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class QuestionnaireSubmission extends Model
{
    use HasFactory, HasPublicUuid;

    protected $fillable = [
        'uuid',
        'certificate_id',
        'course_id',
        'round_id',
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

    public function round(): BelongsTo
    {
        return $this->belongsTo(Round::class);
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
     * Automatically captures the question text, type, version, and options at this moment.
     */
    public function recordAnswer(QuestionnaireQuestion $question, array $payload): QuestionnaireAnswer
    {
        return $this->answers()->create([
            'question_id' => $question->id,
            'question_text_snapshot' => $question->question_text,
            'question_type_snapshot' => $question->question_type,
            'question_version_snapshot' => $question->version ?? '1.0',
            'options_snapshot' => $question->options,
            'rating_value' => $payload['rating_value'] ?? null,
            'selected_option' => $payload['selected_option'] ?? null,
            'text_answer' => $payload['text_answer'] ?? null,
        ]);
    }
}
