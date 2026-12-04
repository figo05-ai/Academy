<?php

namespace App\Policies;

use App\Models\Tool;
use App\Models\User;

class ToolPolicy
{
    /**
     * Any authenticated administrator can open the Tools area.
     * Course Admins remain scoped by their course assignments and must not
     * automatically receive global CMS mutation or activation permissions.
     */
    public function viewAny(User $user): bool
    {
        return $user->canManageTools();
    }

    public function view(User $user, Tool $tool): bool
    {
        return $user->canManageTools();
    }

    public function create(User $user): bool
    {
        return $user->canManageTools();
    }

    public function update(User $user, Tool $tool): bool
    {
        return $user->canManageTools();
    }

    public function publish(User $user, Tool $tool): bool
    {
        return $user->canManageTools();
    }

    public function archive(User $user, Tool $tool): bool
    {
        return $user->canManageTools();
    }

    public function restore(User $user, Tool $tool): bool
    {
        return $user->canManageTools();
    }

    public function manageFiles(User $user, Tool $tool): bool
    {
        return $user->canManageTools();
    }

    public function manageActivation(User $user, Tool $tool): bool
    {
        return $user->canManageTools();
    }

    public function viewSensitiveLicensing(User $user): bool
    {
        return $user->canManageTools();
    }

    public function operateActivation(User $user, Tool $tool): bool
    {
        return $user->canManageTools();
    }
}
