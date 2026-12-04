<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class ToolSpecification extends Model
{
    protected $fillable = ['tool_id', 'label_ar', 'label_en', 'value_ar', 'value_en', 'direction', 'display_order', 'is_visible'];
    protected function casts(): array { return ['is_visible' => 'boolean']; }
    public function tool(): BelongsTo { return $this->belongsTo(Tool::class); }
}
