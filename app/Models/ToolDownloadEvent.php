<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class ToolDownloadEvent extends Model
{
    public $timestamps = false;

    protected $fillable = [
        'tool_id', 'tool_version_id', 'user_id', 'ip_address', 'user_agent', 'created_at',
    ];

    protected function casts(): array
    {
        return ['created_at' => 'datetime'];
    }

    public function tool(): BelongsTo
    {
        return $this->belongsTo(Tool::class);
    }

    public function version(): BelongsTo
    {
        return $this->belongsTo(ToolVersion::class, 'tool_version_id');
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }
}
