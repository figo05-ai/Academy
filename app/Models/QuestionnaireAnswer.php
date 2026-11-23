<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class QuestionnaireAnswer extends Model
{
    use HasFactory;

    protected $fillable = [
        'submission_id',
        'question_id',
        'question_text_snapshot',
        'question_type_snapshot',
        'question_version_snapshot',
        'options_snapshot',
        'rating_value',
        'selected_option',
        'text_answer',
    ];

    protected function casts(): array
    {
        return [
            'options_snapshot' => 'array',
            'rating_value' => 'integer',
        ];
    }

    public function submission(): BelongsTo
    {
        return $this->belongsTo(QuestionnaireSubmission::class, 'submission_id');
    }

    public function question(): BelongsTo
    {
        return $this->belongsTo(QuestionnaireQuestion::class, 'question_id');
    }
}
