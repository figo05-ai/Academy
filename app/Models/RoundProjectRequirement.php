<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class RoundProjectRequirement extends Model
{
    use HasFactory;

    protected $fillable = [
        'round_id',
        'title',
        'description',
        'min_images',
        'max_images',
        'submissions_open_at',
        'submissions_close_at',
    ];

    protected function casts(): array
    {
        return [
            'min_images' => 'integer',
            'max_images' => 'integer',
            'submissions_open_at' => 'datetime',
            'submissions_close_at' => 'datetime',
        ];
    }

    public function round(): BelongsTo
    {
        return $this->belongsTo(Round::class);
    }
}
