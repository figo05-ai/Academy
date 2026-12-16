<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use App\Models\User;
use Illuminate\Support\Facades\Hash;

class AdminUserSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        // أولاً، نتأكد من أن لا يوجد أي مستخدم آخر لديه صلاحيات الأدمن
        foreach (User::where('is_admin', true)->get() as $existingAdmin) {
            $existingAdmin->setPrivilegeFlags(false, false, false, (bool) $existingAdmin->is_active);
        }

        // Now create or update admin user using environment configuration
        $adminPassword = env('ADMIN_DEFAULT_PASSWORD', 'SecureAdminPass!' . rand(1000, 9999));

        $admin = User::firstOrNew(['email' => env('ADMIN_DEFAULT_EMAIL', 'gorge@gmail.com')]);
        $admin->forceFill([
            'name' => 'Gorge Admin',
            'password' => Hash::make($adminPassword),
            'is_admin' => true,
            'is_supervisor' => true,
            'can_manage_tools' => true,
            'is_active' => true,
        ])->save();
    }
}
