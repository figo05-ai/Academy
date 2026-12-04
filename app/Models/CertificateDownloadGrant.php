<?php

namespace App\Models;

use App\Models\Concerns\HasPublicUuid;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Str;

class CertificateDownloadGrant extends Model
{
    use HasFactory, HasPublicUuid;

    protected $fillable = [
        'uuid',
        'certificate_id',
        'user_id',
        'token_hash',
        'grant_type',
        'granted_by_admin_id',
        'max_downloads',
        'download_count',
        'is_used',
        'status',
        'bytes_streamed',
        'completed_at',
        'is_perpetual',
        'expires_at',
        'first_downloaded_at',
        'last_downloaded_at',
        'last_download_ip',
        'last_download_user_agent',
    ];

    protected $attributes = [
        'max_downloads' => 1,
        'download_count' => 0,
        'is_used' => false,
        'is_perpetual' => false,
        'status' => 'granted',
        'bytes_streamed' => 0,
    ];

    protected function casts(): array
    {
        return [
            'max_downloads' => 'integer',
            'download_count' => 'integer',
            'is_used' => 'boolean',
            'is_perpetual' => 'boolean',
            'bytes_streamed' => 'integer',
            'completed_at' => 'datetime',
            'expires_at' => 'datetime',
            'first_downloaded_at' => 'datetime',
            'last_downloaded_at' => 'datetime',
        ];
    }

    /**
     * Create a download grant and store only the SHA-256 hash.
     *
     * @param array $attributes
     * @return array{grant: CertificateDownloadGrant, raw_token: string}
     */
    public static function createWithRawToken(array $attributes): array
    {
        $rawToken = Str::random(40);
        $attributes['token_hash'] = hash('sha256', $rawToken);

        $grant = static::create($attributes);

        return [
            'grant' => $grant,
            'raw_token' => $rawToken,
        ];
    }

    /**
     * Scope a query to find a grant by its raw unhashed token.
     */
    public function scopeFindByRawToken($query, string $rawToken)
    {
        return $query->where('token_hash', hash('sha256', $rawToken));
    }

    public function canDownload(): bool
    {
        if ($this->is_used || $this->status === 'completed') {
            return false;
        }

        if (! $this->is_perpetual && $this->expires_at && $this->expires_at->isPast()) {
            return false;
        }

        $max = $this->max_downloads ?? 1;
        $count = $this->download_count ?? 0;

        if ($count >= $max) {
            return false;
        }

        return true;
    }

    /**
     * Mark the start of streaming without consuming the grant.
     */
    public function markStreamingStarted(?string $ip = null, ?string $userAgent = null): void
    {
        $now = now();
        $this->status = 'streaming';
        $this->last_download_ip = $ip;
        $this->last_download_user_agent = $userAgent;
        $this->last_downloaded_at = $now;

        if (! $this->first_downloaded_at) {
            $this->first_downloaded_at = $now;
        }

        $this->save();
    }

    /**
     * Mark the download as completed only after the server completes streaming the file.
     * Consumes the grant.
     */
    public function markCompleted(int $bytesStreamed): void
    {
        // streamPdf() counts the download when it atomically consumes the
        // grant. Direct/legacy callers start from zero, so ensure completion
        // records at least one without double-counting the streaming path.
        if ($this->download_count < 1) {
            $this->download_count = 1;
        }
        $this->status = 'completed';
        $this->is_used = true;
        $this->bytes_streamed = $bytesStreamed;
        $this->completed_at = now();
        $this->save();
    }

    public function certificate(): BelongsTo
    {
        return $this->belongsTo(Certificate::class);
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function grantedByAdmin(): BelongsTo
    {
        return $this->belongsTo(User::class, 'granted_by_admin_id');
    }
}
