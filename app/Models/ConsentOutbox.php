<?php

namespace App\Models;

use App\Models\Concerns\HasPublicUuid;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class ConsentOutbox extends Model
{
    use HasFactory, HasPublicUuid;

    protected $table = 'consent_outbox';

    protected $fillable = [
        'uuid',
        'user_id',
        'consent_type',
        'ip_address',
        'user_agent',
        'payload',
        'status',
        'attempts',
        'max_attempts',
        'last_attempt_at',
        'processed_at',
        'last_error',
    ];

    protected function casts(): array
    {
        return [
            'payload' => 'array',
            'attempts' => 'integer',
            'max_attempts' => 'integer',
            'last_attempt_at' => 'datetime',
            'processed_at' => 'datetime',
        ];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function scopePending(Builder $query): Builder
    {
        return $query->where('status', 'pending');
    }

    public function scopeFailed(Builder $query): Builder
    {
        return $query->where('status', 'failed');
    }

    public function scopeReadyForProcessing(Builder $query): Builder
    {
        return $query->where(function ($q) {
            $q->where('status', 'pending')
              ->orWhere(function ($sub) {
                  $sub->where('status', 'failed')
                      ->whereColumn('attempts', '<', 'max_attempts');
              });
        });
    }

    public function markProcessed(): void
    {
        $this->update([
            'status' => 'processed',
            'processed_at' => now(),
            'last_error' => null,
        ]);
    }

    public function markFailed(string $errorMessage): void
    {
        $attempts = $this->attempts + 1;
        $status = $attempts >= $this->max_attempts ? 'failed' : 'pending';

        $this->update([
            'status' => $status,
            'attempts' => $attempts,
            'last_attempt_at' => now(),
            'last_error' => $errorMessage,
        ]);
    }
}
