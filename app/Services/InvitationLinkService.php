<?php

namespace App\Services;

use App\Models\AuditLog;
use App\Models\Round;
use App\Models\RoundInvitationLink;
use App\Models\User;
use Carbon\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

class InvitationLinkService
{
    public const BUSINESS_TIMEZONE = 'Africa/Cairo';

    /**
     * Create a secure invitation link for a round.
     * Generates a 40-character cryptographically secure token, hashes it with SHA-256 for storage,
     * and returns both the link model and the raw token.
     *
     * @return array{link: RoundInvitationLink, raw_token: string}
     */
    public function createLink(User $admin, Round $round, array $data): array
    {
        return DB::transaction(function () use ($admin, $round, $data) {
            $maxUses = (int) ($data['max_uses'] ?? 0);
            if ($maxUses <= 0) {
                throw ValidationException::withMessages([
                    'max_uses' => 'Maximum uses must be a positive integer greater than zero.',
                ]);
            }

            if (empty($data['expires_at'])) {
                throw ValidationException::withMessages([
                    'expires_at' => 'Expiration datetime is mandatory for all invitation links.',
                ]);
            }

            $expiresAt = Carbon::parse($data['expires_at'], self::BUSINESS_TIMEZONE);
            if ($expiresAt->lte(Carbon::now(self::BUSINESS_TIMEZONE))) {
                throw ValidationException::withMessages([
                    'expires_at' => 'Expiration datetime must be in the future.',
                ]);
            }

            $rawToken = Str::random(40);
            $tokenHash = hash('sha256', $rawToken);

            $link = RoundInvitationLink::create([
                'round_id' => $round->id,
                'token_hash' => $tokenHash,
                'name' => $data['name'] ?? null,
                'max_uses' => $maxUses,
                'used_count' => 0,
                'expires_at' => $expiresAt,
                'is_revoked' => false,
                'is_suspended' => false,
                'created_by_admin_id' => $admin->id,
            ]);

            AuditLog::record($admin, 'invitation_link_created', $link, null, [
                'round_uuid' => $round->uuid,
                'max_uses' => $maxUses,
                'expires_at' => $expiresAt->toIso8601String(),
                'name' => $link->name,
            ]);

            return [
                'link' => $link,
                'raw_token' => $rawToken,
            ];
        });
    }

    /**
     * Update the usage limit of an invitation link.
     * The limit cannot be decreased below current consumption.
     */
    public function updateUsageLimit(User $admin, RoundInvitationLink $link, int $newMaxUses, ?string $name = null): RoundInvitationLink
    {
        return DB::transaction(function () use ($admin, $link, $newMaxUses, $name) {
            $link = RoundInvitationLink::where('id', $link->id)->lockForUpdate()->first();
            $oldValues = [
                'max_uses' => $link->max_uses,
                'name' => $link->name,
            ];

            if ($newMaxUses < $link->used_count) {
                throw ValidationException::withMessages([
                    'max_uses' => "Cannot reduce maximum usage ({$newMaxUses}) below already consumed seats ({$link->used_count}).",
                ]);
            }

            $link->max_uses = $newMaxUses;
            if ($name !== null) {
                $link->name = $name;
            }
            $link->save();

            AuditLog::record($admin, 'invitation_link_limit_updated', $link, $oldValues, [
                'max_uses' => $newMaxUses,
                'name' => $link->name,
            ]);

            return $link;
        });
    }

    /**
     * Temporarily suspend an invitation link.
     */
    public function suspendLink(User $admin, RoundInvitationLink $link): RoundInvitationLink
    {
        return DB::transaction(function () use ($admin, $link) {
            $link = RoundInvitationLink::where('id', $link->id)->lockForUpdate()->first();
            $oldValues = ['is_suspended' => $link->is_suspended];

            $link->suspend($admin);

            AuditLog::record($admin, 'invitation_link_suspended', $link, $oldValues, ['is_suspended' => true]);

            return $link;
        });
    }

    /**
     * Reactivate a suspended invitation link.
     */
    public function reactivateLink(User $admin, RoundInvitationLink $link): RoundInvitationLink
    {
        return DB::transaction(function () use ($admin, $link) {
            $link = RoundInvitationLink::where('id', $link->id)->lockForUpdate()->first();
            $oldValues = ['is_suspended' => $link->is_suspended];

            $link->reactivate($admin);

            AuditLog::record($admin, 'invitation_link_reactivated', $link, $oldValues, ['is_suspended' => false]);

            return $link;
        });
    }

    /**
     * Permanently revoke an invitation link.
     */
    public function revokeLink(User $admin, RoundInvitationLink $link): RoundInvitationLink
    {
        return DB::transaction(function () use ($admin, $link) {
            $link = RoundInvitationLink::where('id', $link->id)->lockForUpdate()->first();
            $oldValues = [
                'is_revoked' => $link->is_revoked,
                'revoked_at' => $link->revoked_at,
            ];

            $link->revoke($admin);

            AuditLog::record($admin, 'invitation_link_revoked', $link, $oldValues, [
                'is_revoked' => true,
                'revoked_at' => $link->revoked_at,
            ]);

            return $link;
        });
    }

    /**
     * Generate a usage and performance report for an invitation link.
     */
    public function getLinkUsageReport(RoundInvitationLink $link): array
    {
        $link->loadMissing(['round.course', 'createdByAdmin', 'revokedByAdmin']);

        $enrollments = $link->enrollments()
            ->with('user')
            ->orderBy('created_at', 'desc')
            ->get();

        $activeEnrollmentsCount = $enrollments->where('status', 'active')->count();
        $cancelledEnrollmentsCount = $enrollments->where('status', 'cancelled')->count();

        return [
            'uuid' => $link->uuid,
            'name' => $link->name,
            'round_uuid' => $link->round?->uuid,
            'course_title' => $link->round?->course?->title,
            'max_uses' => $link->max_uses,
            'used_count' => $link->used_count,
            'remaining_uses' => $link->remainingUses(),
            'active_enrollments_count' => $activeEnrollmentsCount,
            'cancelled_enrollments_count' => $cancelledEnrollmentsCount,
            'is_valid' => $link->isValid(),
            'is_revoked' => $link->is_revoked,
            'is_suspended' => $link->is_suspended,
            'is_expired' => $link->isExpired(),
            'expires_at' => $link->expires_at?->toIso8601String(),
            'created_at' => $link->created_at?->toIso8601String(),
            'recent_students' => $enrollments->take(20)->map(function ($enr) {
                return [
                    'enrollment_uuid' => $enr->uuid,
                    'student_uuid' => $enr->user?->uuid,
                    'student_name' => $enr->user?->name,
                    'student_email' => $enr->user?->email,
                    'status' => $enr->status,
                    'enrolled_at' => $enr->enrolled_at?->toIso8601String(),
                ];
            })->values()->all(),
        ];
    }
}
