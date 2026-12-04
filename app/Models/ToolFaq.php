<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class ToolFaq extends Model
{
    protected $fillable = ['tool_id', 'question_ar', 'question_en', 'answer_ar', 'answer_en', 'display_order', 'is_visible'];
    protected function casts(): array { return ['is_visible' => 'boolean']; }
    public function tool(): BelongsTo { return $this->belongsTo(Tool::class); }
}
