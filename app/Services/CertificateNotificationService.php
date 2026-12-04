<?php

namespace App\Services;

use App\Models\CertificateRequest;
use App\Models\User;
use App\Notifications\CertificateEligibleNotification;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Str;

class CertificateNotificationService
{
    /**
     * Persist an in-app notification for a newly eligible certificate.
     *
     * Storage format matches Laravel's DatabaseNotification channel so the
     * standard `$user->notifications()` / `unreadNotifications()` APIs and the
     * read/unread lifecycle keep working. Insertion uses insertOrIgnore against
     * the unique `dedupe_key`, which makes the whole operation idempotent even
     * when two requests approve the same project concurrently.
     *
     * @return bool true when a new notification row was created
     */
    public function notifyEligibleRequest(CertificateRequest $request): bool
    {
        try {
            $request->loadMissing('round.course');
            $user = $request->user()->first();

            if (! $user) {
                return false;
            }

            return $this->notify($user, $request);
        } catch (\Throwable $e) {
            // Notifications must never block eligibility or issuance.
            Log::warning('Failed to store certificate eligibility notification.', [
                'certificate_request_uuid' => $request->uuid,
                'error' => $e->getMessage(),
            ]);

            return false;
        }
    }

    public function notify(User $user, CertificateRequest $request): bool
    {
        $notification = new CertificateEligibleNotification($request);
        $payload = $notification->toArray($user);

        $inserted = DB::table('notifications')->insertOrIgnore([
            'id' => (string) Str::uuid(),
            'type' => CertificateEligibleNotification::class,
            'notifiable_type' => $user->getMorphClass(),
            'notifiable_id' => $user->getKey(),
            'data' => json_encode($payload, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES),
            'dedupe_key' => $notification->dedupeKey(),
            'read_at' => null,
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        return $inserted > 0;
    }
}
