<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class ToolContentSection extends Model
{
    protected $fillable = ['tool_id', 'section_key', 'title_ar', 'title_en', 'body_ar', 'body_en', 'icon', 'display_order', 'is_visible'];
    protected function casts(): array { return ['is_visible' => 'boolean']; }
    public function tool(): BelongsTo { return $this->belongsTo(Tool::class); }
}
