<?php

namespace App\Services\UserServices;

use App\Models\User;
use Illuminate\Auth\Access\AuthorizationException;

class AuthService
{
    public function handleGoogleCallback($googleUser)
    {
        $email = strtolower(trim((string) $googleUser->email));
        $user = User::whereRaw('LOWER(email) = ?', [$email])->first();

        if (! $user) {
            return User::forceCreate([
                'name' => $googleUser->name,
                'email' => $email,
                'google_id' => $googleUser->id,
                'password' => null,
                'is_admin' => false,
                'is_supervisor' => false,
                'can_manage_tools' => false,
                'is_active' => true,
            ]);
        }

        if (! $user->is_active) {
            throw new AuthorizationException('Your account is disabled.');
        }

        if (empty($user->google_id)) {
            $user->forceFill(['google_id' => $googleUser->id])->save();
        } elseif (! hash_equals((string) $user->google_id, (string) $googleUser->id)) {
            throw new AuthorizationException('This email is already linked to another Google account.');
        }

        return $user;
    }
}
