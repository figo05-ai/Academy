<?php

namespace App\Policies;

use App\Models\Course;
use App\Models\Round;
use App\Models\User;

class RoundPolicy
{
    /**
     * Determine whether the user can view any rounds for a course.
     */
    public function viewAny(User $user, Course $course): bool
    {
        return $user->is_admin && $user->canManageCourse($course);
    }

    /**
     * Determine whether the user can view the round.
     */
    public function view(User $user, Round $round): bool
    {
        return $user->is_admin && $user->canManageCourse($round->course_id);
    }

    /**
     * Determine whether the user can create rounds for a course.
     */
    public function create(User $user, Course $course): bool
    {
        return $user->is_admin && $user->canManageCourse($course);
    }

    /**
     * Determine whether the user can update the round.
     */
    public function update(User $user, Round $round): bool
    {
        return $user->is_admin && $user->canManageCourse($round->course_id);
    }

    /**
     * Determine whether the user can delete the round.
     */
    public function delete(User $user, Round $round): bool
    {
        return $user->is_admin && $user->canManageCourse($round->course_id);
    }

    /**
     * Determine whether the user can activate the round.
     */
    public function activate(User $user, Round $round): bool
    {
        return $user->is_admin && $user->canManageCourse($round->course_id);
    }

    /**
     * Determine whether the user can close the round.
     */
    public function close(User $user, Round $round): bool
    {
        return $user->is_admin && $user->canManageCourse($round->course_id);
    }

    /**
     * Determine whether the user can reopen the round.
     */
    public function reopen(User $user, Round $round): bool
    {
        return $user->is_admin && $user->canManageCourse($round->course_id);
    }

    /**
     * Determine whether the user can archive the round.
     */
    public function archive(User $user, Round $round): bool
    {
        return $user->is_admin && $user->canManageCourse($round->course_id);
    }

    /**
     * Determine whether the user can restore the round.
     */
    public function restore(User $user, Round $round): bool
    {
        return $user->is_admin && $user->canManageCourse($round->course_id);
    }

    /**
     * Only Global Supervisor can assign/remove course administrators.
     */
    public function assignAdmin(User $user): bool
    {
        return $user->isSupervisor();
    }
}
