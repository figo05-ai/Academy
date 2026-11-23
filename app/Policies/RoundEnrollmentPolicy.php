<?php

namespace App\Policies;

use App\Models\Round;
use App\Models\RoundEnrollment;
use App\Models\User;

class RoundEnrollmentPolicy
{
    public function viewAny(User $user, Round $round): bool
    {
        return $user->is_admin && $user->canManageCourse($round->course_id);
    }

    public function create(User $user, Round $round): bool
    {
        return $user->is_admin && $user->canManageCourse($round->course_id);
    }

    public function cancel(User $user, RoundEnrollment $enrollment): bool
    {
        return $user->is_admin && $user->canManageCourse($enrollment->round->course_id);
    }

    public function reactivate(User $user, RoundEnrollment $enrollment): bool
    {
        return $user->is_admin && $user->canManageCourse($enrollment->round->course_id);
    }
}
