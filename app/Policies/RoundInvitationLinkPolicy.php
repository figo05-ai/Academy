<?php

namespace App\Policies;

use App\Models\Round;
use App\Models\RoundInvitationLink;
use App\Models\User;

class RoundInvitationLinkPolicy
{
    public function viewAny(User $user, Round $round): bool
    {
        return $user->is_admin && $user->canManageCourse($round->course_id);
    }

    public function view(User $user, RoundInvitationLink $link): bool
    {
        return $user->is_admin && $user->canManageCourse($link->round->course_id);
    }

    public function create(User $user, Round $round): bool
    {
        return $user->is_admin && $user->canManageCourse($round->course_id);
    }

    public function update(User $user, RoundInvitationLink $link): bool
    {
        return $user->is_admin && $user->canManageCourse($link->round->course_id);
    }

    public function suspend(User $user, RoundInvitationLink $link): bool
    {
        return $user->is_admin && $user->canManageCourse($link->round->course_id);
    }

    public function reactivate(User $user, RoundInvitationLink $link): bool
    {
        return $user->is_admin && $user->canManageCourse($link->round->course_id);
    }

    public function revoke(User $user, RoundInvitationLink $link): bool
    {
        return $user->is_admin && $user->canManageCourse($link->round->course_id);
    }
}
