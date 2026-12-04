<?php

namespace App\Policies;

use App\Models\Certificate;
use App\Models\Course;
use App\Models\User;

class CertificatePolicy
{
    public function view(User $user, Certificate $certificate): bool
    {
        // Global supervisor
        if ($user->isSupervisor()) {
            return true;
        }

        // Assigned course admin
        if ($user->is_admin && $certificate->course_id && $user->canManageCourse($certificate->course_id)) {
            return true;
        }

        // Student owner
        if ($user->id === $certificate->user_id) {
            return true;
        }

        return false;
    }

    public function manageCourse(User $user, Course $course): bool
    {
        return $user->is_admin && $user->canManageCourse($course->id);
    }

    public function reviewClaim(User $user, Certificate $certificate): bool
    {
        if ($user->isSupervisor()) {
            return true;
        }

        return $user->is_admin && $certificate->course_id && $user->canManageCourse($certificate->course_id);
    }

    public function reopenDownload(User $user, Certificate $certificate): bool
    {
        if ($user->isSupervisor()) {
            return true;
        }

        return $user->is_admin && $certificate->course_id && $user->canManageCourse($certificate->course_id);
    }

    public function correctEnglishName(User $user): bool
    {
        return $user->is_admin && $user->isSupervisor();
    }

    public function importHistorical(User $user): bool
    {
        return $user->is_admin && $user->isSupervisor();
    }

    public function toggleStatus(User $user, Certificate $certificate): bool
    {
        if ($user->isSupervisor()) {
            return true;
        }

        return $user->is_admin && $certificate->course_id && $user->canManageCourse($certificate->course_id);
    }
}
