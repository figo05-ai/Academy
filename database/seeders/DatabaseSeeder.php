<?php

namespace Database\Seeders;

use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class DatabaseSeeder extends Seeder
{
    /**
     * Seed the application's database.
     *
     * @return void
     */
    public function run()
    {
        // Create Admin User
        $admin = User::firstOrNew(['email' => env('ADMIN_DEFAULT_EMAIL', 'admin@academy.com')]);
        if (! $admin->exists) {
            $admin->forceFill([
                'name' => 'System Administrator',
                'password' => Hash::make(env('ADMIN_DEFAULT_PASSWORD', 'SecureAdminPass!' . rand(1000, 9999))),
                'is_admin' => true,
                'is_supervisor' => true,
                'can_manage_tools' => true,
                'is_active' => true,
            ])->save();
        }

        // Create Regular User
        $student = User::firstOrNew(['email' => env('USER_DEFAULT_EMAIL', 'user@academy.com')]);
        if (! $student->exists) {
            $student->forceFill([
                'name' => 'Regular Student',
                'password' => Hash::make(env('USER_DEFAULT_PASSWORD', 'SecureUserPass!' . rand(1000, 9999))),
                'is_admin' => false,
                'is_supervisor' => false,
                'can_manage_tools' => false,
                'is_active' => true,
            ])->save();
        }
    }
}
