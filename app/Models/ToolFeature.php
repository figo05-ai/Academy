<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class ToolFeature extends Model
{
    protected $fillable = ['tool_id', 'title_ar', 'title_en', 'description_ar', 'description_en', 'icon', 'display_order', 'is_visible'];
    protected function casts(): array { return ['is_visible' => 'boolean']; }
    public function tool(): BelongsTo { return $this->belongsTo(Tool::class); }
}
