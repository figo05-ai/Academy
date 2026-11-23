<?php

namespace App\Policies;

use App\Models\StudentProjectSubmission;
use App\Models\User;

class StudentProjectSubmissionPolicy
{
    /**
     * Determine whether the user can view the submission.
     */
    public function view(User $user, StudentProjectSubmission $submission): bool
    {
        // Course administrator
        if ($user->is_admin && $user->canManageCourse($submission->round->course_id)) {
            return true;
        }

        // Student owner
        if ($user->id === $submission->user_id) {
            return true;
        }

        // Published to works gallery
        if ($submission->is_published_to_works) {
            return true;
        }

        return false;
    }

    /**
     * Determine whether the user can review the submission.
     */
    public function review(User $user, StudentProjectSubmission $submission): bool
    {
        return $user->is_admin && $user->canManageCourse($submission->round->course_id);
    }

    /**
     * Determine whether the user can grant an individual extension.
     */
    public function extend(User $user, StudentProjectSubmission $submission): bool
    {
        return $user->is_admin && $user->canManageCourse($submission->round->course_id);
    }

    /**
     * Determine whether the user can reopen the submission for resubmission.
     */
    public function reopen(User $user, StudentProjectSubmission $submission): bool
    {
        return $user->is_admin && $user->canManageCourse($submission->round->course_id);
    }
}
