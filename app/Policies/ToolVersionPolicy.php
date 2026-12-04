<?php

namespace App\Policies;

use App\Models\ToolVersion;
use App\Models\User;

class ToolVersionPolicy
{
    public function create(User $user): bool
    {
        return $user->isSupervisor();
    }

    public function update(User $user, ToolVersion $version): bool
    {
        return $user->isSupervisor();
    }

    public function delete(User $user, ToolVersion $version): bool
    {
        return $user->isSupervisor();
    }
}
