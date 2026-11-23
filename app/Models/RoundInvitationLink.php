<?php

namespace App\Models;

use App\Models\Concerns\HasPublicUuid;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Str;

class RoundInvitationLink extends Model
{
    use HasFactory, HasPublicUuid;

    protected $fillable = [
        'uuid',
        'round_id',
        'token_hash',
        'name',
        'max_uses',
        'used_count',
        'expires_at',
        'is_revoked',
        'revoked_at',
        'revoked_by_admin_id',
        'created_by_admin_id',
    ];

    protected function casts(): array
    {
        return [
            'max_uses' => 'integer',
            'used_count' => 'integer',
            'expires_at' => 'datetime',
            'is_revoked' => 'boolean',
            'revoked_at' => 'datetime',
        ];
    }

    /**
     * Create an invitation link and store only the SHA-256 hash.
     *
     * @param array $attributes
     * @return array{link: RoundInvitationLink, raw_token: string}
     */
    public static function createWithRawToken(array $attributes): array
    {
        $rawToken = Str::random(40);
        $attributes['token_hash'] = hash('sha256', $rawToken);

        $link = static::create($attributes);

        return [
            'link' => $link,
            'raw_token' => $rawToken,
        ];
    }

    /**
     * Scope a query to find a link by its raw unhashed token.
     */
    public function scopeFindByRawToken($query, string $rawToken)
    {
        return $query->where('token_hash', hash('sha256', $rawToken));
    }

    public function isValid(): bool
    {
        if ($this->is_revoked) {
            return false;
        }

        if ($this->round?->isArchived()) {
            return false;
        }

        if ($this->expires_at && $this->expires_at->isPast()) {
            return false;
        }

        if ($this->max_uses !== null && $this->used_count >= $this->max_uses) {
            return false;
        }

        return true;
    }

    public function round(): BelongsTo
    {
        return $this->belongsTo(Round::class);
    }

    public function createdByAdmin(): BelongsTo
    {
        return $this->belongsTo(User::class, 'created_by_admin_id');
    }

    public function revokedByAdmin(): BelongsTo
    {
        return $this->belongsTo(User::class, 'revoked_by_admin_id');
    }

    public function enrollments(): HasMany
    {
        return $this->hasMany(RoundEnrollment::class, 'invitation_link_id');
    }
}
