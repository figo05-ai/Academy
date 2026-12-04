<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class ToolInstallationStep extends Model
{
    protected $fillable = ['tool_id', 'title_ar', 'title_en', 'instructions_ar', 'instructions_en', 'image_path', 'video_path', 'video_url', 'display_order', 'is_visible'];
    protected function casts(): array { return ['is_visible' => 'boolean']; }
    public function tool(): BelongsTo { return $this->belongsTo(Tool::class); }
}
