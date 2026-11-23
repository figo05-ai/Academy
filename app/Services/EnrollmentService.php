<?php

namespace App\Services;

use App\Models\AuditLog;
use App\Models\Round;
use App\Models\RoundEnrollment;
use App\Models\RoundInvitationLink;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class EnrollmentService
{
    /**
     * Inspect and validate an invitation token from the student perspective.
     * Safe for public exposure without exposing internal database IDs or token hashes.
     */
    public function getInvitationInfo(string $rawToken, ?User $student = null): array
    {
        $tokenHash = hash('sha256', $rawToken);
        $link = RoundInvitationLink::where('token_hash', $tokenHash)->first();

        if (! $link) {
            throw ValidationException::withMessages([
                'token' => 'Invalid or unrecognized invitation link.',
            ]);
        }

        $round = $link->round;
        if (! $round) {
            throw ValidationException::withMessages([
                'token' => 'Associated round could not be found.',
            ]);
        }

        $course = $round->course;

        // Determine if student is already enrolled
        $isAlreadyEnrolled = false;
        $existingEnrollmentStatus = null;
        if ($student) {
            $existing = RoundEnrollment::where('round_id', $round->id)
                ->where('user_id', $student->id)
                ->first();
            if ($existing) {
                $isAlreadyEnrolled = ($existing->status === 'active');
                $existingEnrollmentStatus = $existing->status;
            }
        }

        $isLinkValid = $link->isValid();
        $isRoundArchived = $round->isArchived();
        $isRoundFull = ($round->enrolled_count >= $round->capacity);

        // Formulate notice for Draft rounds
        $statusNotice = null;
        if ($round->isDraft()) {
            $statusNotice = 'هذا الفوج قيد الإعداد (مسودة). يمكنك التسجيل الآن لحجز مقعدك، وستتاح المواد والدروس فور تفعيل الفوج رسمياً.';
        } elseif ($round->isClosed()) {
            $statusNotice = 'هذا الفوج مغلق ومكتمل المحاضرات.';
        } elseif ($isRoundArchived) {
            $statusNotice = 'هذا الفوج مؤرشف وغير متاح لأي نشاط.';
        }

        return [
            'valid' => $isLinkValid && ! $isRoundArchived && ! $isRoundFull,
            'link_name' => $link->name,
            'expires_at' => $link->expires_at?->toIso8601String(),
            'is_expired' => $link->isExpired(),
            'is_revoked' => $link->is_revoked,
            'is_suspended' => $link->is_suspended,
            'is_round_full' => $isRoundFull,
            'course' => [
                'uuid' => $course?->uuid,
                'title' => $course?->title,
                'description' => $course?->description,
            ],
            'round' => [
                'uuid' => $round->uuid,
                'round_number' => $round->round_number,
                'title' => $round->title,
                'type' => $round->type,
                'status' => $round->status,
                'start_date' => $round->start_date?->toIso8601String(),
                'end_date' => $round->end_date?->toIso8601String(),
                'capacity' => $round->capacity,
                'enrolled_count' => $round->enrolled_count,
                'remaining_seats' => $round->remainingCapacity(),
                'status_notice' => $statusNotice,
            ],
            'student' => [
                'is_enrolled' => $isAlreadyEnrolled,
                'enrollment_status' => $existingEnrollmentStatus,
            ],
        ];
    }

    /**
     * Complete enrollment transaction via an invitation link.
     * Uses row-level locks on both Round and Link to prevent concurrent oversubscription.
     */
    public function enrollViaLink(User $student, string $rawToken): RoundEnrollment
    {
        return DB::transaction(function () use ($student, $rawToken) {
            $tokenHash = hash('sha256', $rawToken);

            // Lock the invitation link
            $link = RoundInvitationLink::where('token_hash', $tokenHash)
                ->lockForUpdate()
                ->first();

            if (! $link) {
                throw ValidationException::withMessages([
                    'token' => 'Invalid or unrecognized invitation link.',
                ]);
            }

            // Lock the round
            $round = Round::where('id', $link->round_id)
                ->lockForUpdate()
                ->first();

            if (! $round) {
                throw ValidationException::withMessages([
                    'round' => 'Associated round does not exist.',
                ]);
            }

            // 1. Check existing enrollment (Idempotency)
            $existing = RoundEnrollment::where('round_id', $round->id)
                ->where('user_id', $student->id)
                ->lockForUpdate()
                ->first();

            if ($existing) {
                if ($existing->status === 'active') {
                    // Already actively enrolled: idempotent return without consuming seat or link quota
                    return $existing;
                }

                if ($existing->status === 'cancelled') {
                    throw ValidationException::withMessages([
                        'student' => 'Your previous enrollment in this round was cancelled. Please contact an administrator to reactivate your enrollment.',
                    ]);
                }
            }

            // 2. Validate round status
            if ($round->isArchived()) {
                throw ValidationException::withMessages([
                    'round' => 'This round is archived and cannot accept any enrollments.',
                ]);
            }

            // 3. Validate invitation link
            if ($link->is_revoked) {
                throw ValidationException::withMessages([
                    'token' => 'This invitation link has been permanently revoked.',
                ]);
            }

            if ($link->is_suspended) {
                throw ValidationException::withMessages([
                    'token' => 'This invitation link is currently suspended.',
                ]);
            }

            if ($link->isExpired()) {
                throw ValidationException::withMessages([
                    'token' => 'This invitation link has expired.',
                ]);
            }

            if ($link->isExhausted()) {
                throw ValidationException::withMessages([
                    'token' => 'This invitation link has reached its maximum usage limit.',
                ]);
            }

            // 4. Validate round capacity
            if (! $round->hasAvailableCapacity()) {
                throw ValidationException::withMessages([
                    'round' => 'This round is full. Maximum capacity has been reached.',
                ]);
            }

            // 5. Create enrollment record
            $enrollment = RoundEnrollment::create([
                'round_id' => $round->id,
                'user_id' => $student->id,
                'invitation_link_id' => $link->id,
                'enrollment_type' => 'link',
                'status' => 'active',
                'enrolled_at' => now(),
            ]);

            // 6. Atomically update occupancy and usage counts
            $round->increment('enrolled_count');
            $link->increment('used_count');

            // 7. Attach student to course pivot if not already attached
            $courseStatus = $round->isActive() ? 'active' : 'pending';
            $student->courses()->syncWithoutDetaching([
                $round->course_id => ['status' => $courseStatus],
            ]);

            AuditLog::record(null, 'student_enrolled_via_link', $enrollment, null, [
                'student_uuid' => $student->uuid,
                'round_uuid' => $round->uuid,
                'link_uuid' => $link->uuid,
                'enrollment_type' => 'link',
            ]);

            return $enrollment;
        });
    }

    /**
     * Manually enroll a student by an authorized administrator.
     * Does NOT consume invitation link quota.
     */
    public function enrollManually(User $admin, Round $round, User $student): RoundEnrollment
    {
        return DB::transaction(function () use ($admin, $round, $student) {
            $round = Round::where('id', $round->id)->lockForUpdate()->first();

            // 1. Check existing enrollment
            $existing = RoundEnrollment::where('round_id', $round->id)
                ->where('user_id', $student->id)
                ->lockForUpdate()
                ->first();

            if ($existing) {
                if ($existing->status === 'active') {
                    return $existing;
                }

                // If existing is cancelled, reactivate it directly
                return $this->reactivateEnrollment($admin, $existing);
            }

            // 2. Validate round status
            if ($round->isArchived()) {
                throw ValidationException::withMessages([
                    'round' => 'Cannot enroll students into an archived round.',
                ]);
            }

            // 3. Validate round capacity
            if (! $round->hasAvailableCapacity()) {
                throw ValidationException::withMessages([
                    'round' => 'Round has reached maximum capacity.',
                ]);
            }

            // 4. Create enrollment record
            $enrollment = RoundEnrollment::create([
                'round_id' => $round->id,
                'user_id' => $student->id,
                'invitation_link_id' => null,
                'enrollment_type' => 'manual_admin',
                'enrolled_by_admin_id' => $admin->id,
                'status' => 'active',
                'enrolled_at' => now(),
            ]);

            // 5. Update round occupancy
            $round->increment('enrolled_count');

            // 6. Attach student to course pivot
            $courseStatus = $round->isActive() ? 'active' : 'pending';
            $student->courses()->syncWithoutDetaching([
                $round->course_id => ['status' => $courseStatus],
            ]);

            AuditLog::record($admin, 'student_enrolled_manually', $enrollment, null, [
                'student_uuid' => $student->uuid,
                'round_uuid' => $round->uuid,
                'enrollment_type' => 'manual_admin',
            ]);

            return $enrollment;
        });
    }

    /**
     * Cancel an enrollment and release seats and link quotas.
     */
    public function cancelEnrollment(User $actor, RoundEnrollment $enrollment, ?string $reason = null): RoundEnrollment
    {
        return DB::transaction(function () use ($actor, $enrollment, $reason) {
            $enrollment = RoundEnrollment::where('id', $enrollment->id)->lockForUpdate()->first();
            $round = Round::where('id', $enrollment->round_id)->lockForUpdate()->first();
            $link = $enrollment->invitation_link_id
                ? RoundInvitationLink::where('id', $enrollment->invitation_link_id)->lockForUpdate()->first()
                : null;

            if ($enrollment->status === 'cancelled') {
                return $enrollment;
            }

            $oldStatus = $enrollment->status;

            // Mark cancelled
            $enrollment->cancel($actor, $reason);

            // Release occupied round seat
            if ($round->enrolled_count > 0) {
                $round->decrement('enrolled_count');
            }

            // Release link quota if link enrollment
            if ($link && $link->used_count > 0) {
                $link->decrement('used_count');
            }

            // Update course pivot status if student has no other active enrollment in this course
            $hasOtherActive = RoundEnrollment::where('user_id', $enrollment->user_id)
                ->where('id', '!=', $enrollment->id)
                ->whereHas('round', function ($q) use ($round) {
                    $q->where('course_id', $round->course_id)
                      ->whereIn('status', ['active', 'closed']);
                })
                ->where('status', 'active')
                ->exists();

            if (! $hasOtherActive) {
                $enrollment->user->courses()->updateExistingPivot($round->course_id, ['status' => 'cancelled']);
            }

            AuditLog::record($actor, 'enrollment_cancelled', $enrollment, ['status' => $oldStatus], [
                'status' => 'cancelled',
                'reason' => $reason,
                'round_uuid' => $round->uuid,
            ]);

            return $enrollment;
        });
    }

    /**
     * Reactivate a cancelled enrollment.
     * Only authorized administrators can perform this action.
     * Enforces round capacity and invitation link quota checks.
     */
    public function reactivateEnrollment(User $admin, RoundEnrollment $enrollment): RoundEnrollment
    {
        return DB::transaction(function () use ($admin, $enrollment) {
            $enrollment = RoundEnrollment::where('id', $enrollment->id)->lockForUpdate()->first();
            $round = Round::where('id', $enrollment->round_id)->lockForUpdate()->first();

            if ($enrollment->status === 'active') {
                return $enrollment;
            }

            if ($round->isArchived()) {
                throw ValidationException::withMessages([
                    'round' => 'Cannot reactivate enrollment in an archived round.',
                ]);
            }

            if (! $round->hasAvailableCapacity()) {
                throw ValidationException::withMessages([
                    'round' => 'Round has reached maximum capacity. Cannot reactivate enrollment.',
                ]);
            }

            // Check invitation link quota if it was a link-based enrollment
            $link = null;
            if ($enrollment->invitation_link_id) {
                $link = RoundInvitationLink::where('id', $enrollment->invitation_link_id)->lockForUpdate()->first();
                if ($link) {
                    if ($link->is_revoked) {
                        // Switch enrollment to manual admin if the original link was revoked
                        $enrollment->enrollment_type = 'manual_admin';
                        $enrollment->invitation_link_id = null;
                    } elseif ($link->isExhausted()) {
                        throw ValidationException::withMessages([
                            'invitation_link' => 'Original invitation link quota is exhausted. Increase link quota or convert to manual enrollment.',
                        ]);
                    } else {
                        $link->increment('used_count');
                    }
                }
            }

            // Reactivate
            $enrollment->reactivate($admin);

            // Re-occupy seat
            $round->increment('enrolled_count');

            // Restore active course pivot status if round is active or closed
            if ($round->isActive() || $round->isClosed()) {
                $enrollment->user->courses()->syncWithoutDetaching([
                    $round->course_id => ['status' => 'active'],
                ]);
            }

            AuditLog::record($admin, 'enrollment_reactivated', $enrollment, ['status' => 'cancelled'], [
                'status' => 'active',
                'round_uuid' => $round->uuid,
            ]);

            return $enrollment;
        });
    }
}
