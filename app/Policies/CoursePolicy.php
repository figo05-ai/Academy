<?php

namespace App\Policies;

use App\Models\Course;
use App\Models\User;

class CoursePolicy
{
    /**
     * Determine whether the user can view any courses in admin.
     */
    public function viewAny(User $user): bool
    {
        return (bool) $user->is_admin;
    }

    /**
     * Determine whether the user can view a specific course.
     */
    public function view(User $user, Course $course): bool
    {
        return $user->is_admin && $user->canManageCourse($course);
    }

    /**
     * Only Global Supervisor can create courses.
     */
    public function create(User $user): bool
    {
        return $user->is_admin && $user->isSupervisor();
    }

    /**
     * Determine whether the user can update the course.
     */
    public function update(User $user, Course $course): bool
    {
        return $user->is_admin && $user->canManageCourse($course);
    }

    /**
     * Only Global Supervisor can delete courses, and only when safe.
     */
    public function delete(User $user, Course $course): bool
    {
        return $user->is_admin && $user->isSupervisor();
    }

    /**
     * Determine whether the user can manage course sessions and content.
     */
    public function manageSessions(User $user, Course $course): bool
    {
        return $user->is_admin && $user->canManageCourse($course);
    }
}
