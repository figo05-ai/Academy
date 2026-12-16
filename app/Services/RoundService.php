<?php

namespace App\Services;

use App\Models\AdminCourseAssignment;
use App\Models\AuditLog;
use App\Models\Course;
use App\Models\Round;
use App\Models\RoundProjectRequirement;
use App\Models\User;
use Carbon\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class RoundService
{
    public const BUSINESS_TIMEZONE = 'Africa/Cairo';

    /**
     * Create a new round for a course.
     */
    public function createRound(User $admin, Course $course, array $data): Round
    {
        return DB::transaction(function () use ($admin, $course, $data) {
            // Lock the parent course row to serialize round creation and guarantee safe round-number allocation
            $course = Course::where('id', $course->id)->lockForUpdate()->first();

            // Determine round_number if not provided
            $roundNumber = $data['round_number'] ?? null;
            if (empty($roundNumber)) {
                $maxRoundNumber = Round::where('course_id', $course->id)->lockForUpdate()->max('round_number') ?? 0;
                $roundNumber = $maxRoundNumber + 1;
            } else {
                $exists = Round::where('course_id', $course->id)->where('round_number', $roundNumber)->exists();
                if ($exists) {
                    throw ValidationException::withMessages([
                        'round_number' => "Round number {$roundNumber} already exists for this course.",
                    ]);
                }
            }

            // Convert and validate dates in Africa/Cairo
            $startDate = Carbon::parse($data['start_date'], self::BUSINESS_TIMEZONE);
            $endDate = Carbon::parse($data['end_date'], self::BUSINESS_TIMEZONE);

            if ($endDate->lte($startDate)) {
                throw ValidationException::withMessages([
                    'end_date' => 'The round end datetime must be after the start datetime.',
                ]);
            }

            $round = Round::create([
                'course_id' => $course->id,
                'round_number' => $roundNumber,
                'title' => $data['title'] ?? ($course->title . ' - فوج ' . $roundNumber),
                'type' => $data['type'],
                'status' => $data['status'] ?? 'draft',
                'capacity' => (int) $data['capacity'],
                'enrolled_count' => 0,
                'start_date' => $startDate,
                'end_date' => $endDate,
                'is_project_required' => (bool) $data['is_project_required'],
                'created_by_admin_id' => $admin->id,
            ]);

            // If project is required and requirement parameters are provided, create RoundProjectRequirement
            if ($round->is_project_required && ! empty($data['project_requirements'])) {
                $reqData = $data['project_requirements'];
                RoundProjectRequirement::create([
                    'round_id' => $round->id,
                    'title' => $reqData['title'] ?? 'Graduation Project Requirements',
                    'description' => $reqData['description'] ?? null,
                    'required_images_count' => (int) $reqData['required_images_count'],
                    'max_optional_images_count' => (int) $reqData['max_optional_images_count'],
                    'max_resubmissions' => (int) $reqData['max_resubmissions'],
                    'grace_period_days' => (int) ($reqData['grace_period_days'] ?? 0),
                    'grace_period_ends_at' => ! empty($reqData['grace_period_ends_at'])
                        ? Carbon::parse($reqData['grace_period_ends_at'], self::BUSINESS_TIMEZONE)
                        : null,
                    'submissions_open_at' => ! empty($reqData['submissions_open_at'])
                        ? Carbon::parse($reqData['submissions_open_at'], self::BUSINESS_TIMEZONE)
                        : $startDate,
                    'submissions_close_at' => ! empty($reqData['submissions_close_at'])
                        ? Carbon::parse($reqData['submissions_close_at'], self::BUSINESS_TIMEZONE)
                        : $endDate,
                ]);
            }

            AuditLog::record($admin, 'round_created', $round, null, $round->toArray());

            return $round;
        });
    }

    /**
     * Update an existing round.
     */
    public function updateRound(User $admin, Round $round, array $data): Round
    {
        return DB::transaction(function () use ($admin, $round, $data) {
            $round = Round::where('id', $round->id)->lockForUpdate()->first();
            $oldValues = $round->toArray();

            // Validate course_id and type cannot change
            if (isset($data['course_id']) && (int) $data['course_id'] !== $round->course_id) {
                throw new \DomainException('Course cannot be changed after round creation.');
            }
            if (isset($data['type']) && $data['type'] !== $round->type) {
                throw new \DomainException('Round type cannot be changed after creation.');
            }

            // Validate capacity
            if (isset($data['capacity'])) {
                $newCapacity = (int) $data['capacity'];
                if ($newCapacity < $round->enrolled_count) {
                    throw ValidationException::withMessages([
                        'capacity' => "Capacity ({$newCapacity}) cannot be less than currently enrolled seats ({$round->enrolled_count}).",
                    ]);
                }
                $round->capacity = $newCapacity;
            }

            // Validate is_project_required
            if (isset($data['is_project_required'])) {
                $newChoice = (bool) $data['is_project_required'];
                if ($newChoice !== $round->is_project_required && $round->enrollments()->exists()) {
                    throw ValidationException::withMessages([
                        'is_project_required' => 'Project-required setting cannot be changed after student enrollments exist.',
                    ]);
                }
                $round->is_project_required = $newChoice;
            }

            // Dates
            if (isset($data['start_date'])) {
                $round->start_date = Carbon::parse($data['start_date'], self::BUSINESS_TIMEZONE);
            }
            if (isset($data['end_date'])) {
                $round->end_date = Carbon::parse($data['end_date'], self::BUSINESS_TIMEZONE);
            }
            if ($round->end_date->lte($round->start_date)) {
                throw ValidationException::withMessages([
                    'end_date' => 'The round end datetime must be after the start datetime.',
                ]);
            }

            if (isset($data['title'])) {
                $round->title = $data['title'];
            }

            $round->save();

            // Update project requirements if provided
            if (! empty($data['project_requirements'])) {
                $reqData = $data['project_requirements'];
                $req = $round->projectRequirement()->first();
                if ($req) {
                    $hasSubmissions = $round->projectSubmissions()->exists();
                    if ($hasSubmissions) {
                        if (isset($reqData['required_images_count']) && (int) $reqData['required_images_count'] !== $req->required_images_count) {
                            throw ValidationException::withMessages([
                                'project_requirements.required_images_count' => 'Project image count requirements are frozen after the first submission and cannot be modified.',
                            ]);
                        }
                        if (isset($reqData['max_optional_images_count']) && (int) $reqData['max_optional_images_count'] !== $req->max_optional_images_count) {
                            throw ValidationException::withMessages([
                                'project_requirements.max_optional_images_count' => 'Project image count requirements are frozen after the first submission and cannot be modified.',
                            ]);
                        }
                    }

                    $req->update([
                        'title' => $reqData['title'] ?? $req->title,
                        'description' => array_key_exists('description', $reqData) ? $reqData['description'] : $req->description,
                        'required_images_count' => $reqData['required_images_count'] ?? $req->required_images_count,
                        'max_optional_images_count' => $reqData['max_optional_images_count'] ?? $req->max_optional_images_count,
                        'max_resubmissions' => $reqData['max_resubmissions'] ?? $req->max_resubmissions,
                        'grace_period_days' => $reqData['grace_period_days'] ?? $req->grace_period_days,
                        'grace_period_ends_at' => ! empty($reqData['grace_period_ends_at'])
                            ? Carbon::parse($reqData['grace_period_ends_at'], self::BUSINESS_TIMEZONE)
                            : $req->grace_period_ends_at,
                    ]);
                }
            }

            AuditLog::record($admin, 'round_updated', $round, $oldValues, $round->fresh()->toArray());

            return $round;
        });
    }

    /**
     * Activate a round.
     */
    public function activateRound(User $admin, Round $round): Round
    {
        return DB::transaction(function () use ($admin, $round) {
            $round = Round::where('id', $round->id)->lockForUpdate()->first();
            $oldValues = ['status' => $round->status];

            $round->activate($admin);

            // Activate course access for actively enrolled students in this round
            foreach ($round->enrollments()->where('status', 'active')->with('user')->get() as $enr) {
                if ($enr->user) {
                    $enr->user->courses()->syncWithoutDetaching([
                        $round->course_id => ['status' => 'active'],
                    ]);
                }
            }

            AuditLog::record($admin, 'round_activated', $round, $oldValues, ['status' => 'active']);

            return $round;
        });
    }

    /**
     * Close a round early or manually.
     */
    public function closeRound(User $admin, Round $round, ?string $reason = null): Round
    {
        return DB::transaction(function () use ($admin, $round, $reason) {
            $round = Round::where('id', $round->id)->lockForUpdate()->first();
            $oldValues = ['status' => $round->status, 'closed_at' => $round->closed_at];

            $round->close($admin);

            AuditLog::record($admin, 'round_closed', $round, $oldValues, [
                'status' => 'closed',
                'closed_at' => $round->closed_at,
                'reason' => $reason,
            ]);

            return $round;
        });
    }

    /**
     * Reopen a closed round.
     */
    public function reopenRound(User $admin, Round $round, ?Carbon $newEndDate = null): Round
    {
        return DB::transaction(function () use ($admin, $round, $newEndDate) {
            $round = Round::where('id', $round->id)->lockForUpdate()->first();
            $oldValues = ['status' => $round->status, 'end_date' => $round->end_date];

            $round->reopen($newEndDate, $admin);

            AuditLog::record($admin, 'round_reopened', $round, $oldValues, [
                'status' => 'active',
                'end_date' => $round->end_date,
            ]);

            return $round;
        });
    }

    /**
     * Archive a round.
     */
    public function archiveRound(User $admin, Round $round): Round
    {
        return DB::transaction(function () use ($admin, $round) {
            $round = Round::where('id', $round->id)->lockForUpdate()->first();
            $oldValues = ['status' => $round->status];

            $round->archive($admin);

            // Revoke active course access if student has no other active/closed round in this course
            foreach ($round->enrollments()->where('status', 'active')->with('user')->get() as $enr) {
                if ($enr->user) {
                    $hasOther = \App\Models\RoundEnrollment::where('user_id', $enr->user_id)
                        ->where('id', '!=', $enr->id)
                        ->whereHas('round', function ($q) use ($round) {
                            $q->where('course_id', $round->course_id)
                              ->whereIn('status', ['active', 'closed']);
                        })
                        ->where('status', 'active')
                        ->exists();

                    if (! $hasOther) {
                        $enr->user->courses()->updateExistingPivot($round->course_id, ['status' => 'archived']);
                    }
                }
            }

            AuditLog::record($admin, 'round_archived', $round, $oldValues, ['status' => 'archived']);

            return $round;
        });
    }

    /**
     * Restore an archived round to Closed.
     */
    public function restoreRound(User $admin, Round $round): Round
    {
        return DB::transaction(function () use ($admin, $round) {
            $round = Round::where('id', $round->id)->lockForUpdate()->first();
            $oldValues = ['status' => $round->status];

            $round->restoreToClosed($admin);

            // Restore active course access for students in the restored round
            foreach ($round->enrollments()->where('status', 'active')->with('user')->get() as $enr) {
                if ($enr->user) {
                    $enr->user->courses()->syncWithoutDetaching([
                        $round->course_id => ['status' => 'active'],
                    ]);
                }
            }

            AuditLog::record($admin, 'round_restored_to_closed', $round, $oldValues, ['status' => 'closed']);

            return $round;
        });
    }

    /**
     * Delete an empty Draft round.
     */
    public function deleteDraftRound(User $admin, Round $round): bool
    {
        return DB::transaction(function () use ($admin, $round) {
            $round = Round::where('id', $round->id)->lockForUpdate()->first();

            if (! $round->canBeDeleted()) {
                throw new \DomainException('Only completely empty Draft rounds with no enrollments or invitation links can be deleted.');
            }

            AuditLog::record($admin, 'round_deleted', $round, $round->toArray(), null);

            $round->delete();

            return true;
        });
    }

    /**
     * Assign an administrator to a course.
     */
    public function assignCourseAdmin(User $actor, Course $course, User $targetAdmin): AdminCourseAssignment
    {
        if (! $targetAdmin->is_admin) {
            throw ValidationException::withMessages([
                'user_id' => 'Target user must have administrator status.',
            ]);
        }

        $assignment = AdminCourseAssignment::firstOrCreate([
            'user_id' => $targetAdmin->id,
            'course_id' => $course->id,
        ], [
            'assigned_by_admin_id' => $actor->id,
        ]);

        // A user with a scoped assignment is explicitly a Course Admin, never a
        // global supervisor by virtue of having no assignment.
        if ($targetAdmin->is_supervisor) {
            $targetAdmin->setPrivilegeFlags(
                (bool) $targetAdmin->is_admin,
                false,
                (bool) $targetAdmin->can_manage_tools,
                (bool) $targetAdmin->is_active
            );
        }

        AuditLog::record($actor, 'course_admin_assigned', $assignment, null, [
            'user_id' => $targetAdmin->id,
            'course_id' => $course->id,
        ]);

        return $assignment;
    }

    /**
     * Remove an administrator assignment from a course.
     */
    public function removeCourseAdmin(User $actor, Course $course, User $targetAdmin): bool
    {
        $assignment = AdminCourseAssignment::where('user_id', $targetAdmin->id)
            ->where('course_id', $course->id)
            ->first();

        if ($assignment) {
            AuditLog::record($actor, 'course_admin_removed', $assignment, $assignment->toArray(), null);
            $assignment->delete();
            return true;
        }

        return false;
    }

    /**
     * Automatically close active rounds that have reached their end datetime in Africa/Cairo.
     */
    public function autoCloseExpiredRounds(?Carbon $now = null): int
    {
        $currentTime = $now ?? Carbon::now(self::BUSINESS_TIMEZONE);

        $expiredRounds = Round::where('status', 'active')
            ->where('end_date', '<=', $currentTime)
            ->get();

        $closedCount = 0;
        foreach ($expiredRounds as $round) {
            DB::transaction(function () use ($round, &$closedCount) {
                $lockedRound = Round::where('id', $round->id)->lockForUpdate()->first();
                if ($lockedRound && $lockedRound->status === 'active') {
                    $lockedRound->update([
                        'status' => 'closed',
                        'closed_at' => now(),
                    ]);
                    AuditLog::record(null, 'round_auto_closed', $lockedRound, ['status' => 'active'], ['status' => 'closed']);
                    $closedCount++;
                }
            });
        }

        return $closedCount;
    }
}
