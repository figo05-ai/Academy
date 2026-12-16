<?php

use App\Models\User;
use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    /**
     * Mirror the existing server-side boolean roles into Spatie's role tables.
     * This does not change any account's privileges or active status.
     */
    public function up(): void
    {
        $tableNames = config('permission.table_names');
        $columnNames = config('permission.column_names');
        $now = now();

        $roles = [
            User::ROLE_STUDENT,
            User::ROLE_COURSE_ADMIN,
            User::ROLE_SUPERVISOR,
        ];

        $permissions = [
            User::PERMISSION_MANAGE_TOOLS,
            User::PERMISSION_MANAGE_USERS,
            User::PERMISSION_MANAGE_LICENSING,
            User::PERMISSION_MANAGE_COURSES,
        ];

        foreach ($roles as $role) {
            DB::table($tableNames['roles'])->insertOrIgnore([
                'name' => $role,
                'guard_name' => 'web',
                'created_at' => $now,
                'updated_at' => $now,
            ]);
        }

        foreach ($permissions as $permission) {
            DB::table($tableNames['permissions'])->insertOrIgnore([
                'name' => $permission,
                'guard_name' => 'web',
                'created_at' => $now,
                'updated_at' => $now,
            ]);
        }

        $roleIds = DB::table($tableNames['roles'])
            ->where('guard_name', 'web')
            ->whereIn('name', $roles)
            ->pluck('id', 'name');

        $permissionIds = DB::table($tableNames['permissions'])
            ->where('guard_name', 'web')
            ->whereIn('name', $permissions)
            ->pluck('id', 'name');

        $supervisorPermissionIds = collect($permissions)
            ->map(fn (string $name) => $permissionIds[$name] ?? null)
            ->filter()
            ->values()
            ->all();

        foreach ($supervisorPermissionIds as $permissionId) {
            DB::table($tableNames['role_has_permissions'])->insertOrIgnore([
                $columnNames['role_pivot_key'] ?? 'role_id' => $roleIds[User::ROLE_SUPERVISOR],
                $columnNames['permission_pivot_key'] ?? 'permission_id' => $permissionId,
            ]);
        }

        $manageToolsPermissionId = $permissionIds[User::PERMISSION_MANAGE_TOOLS] ?? null;

        DB::table('users')
            ->select(['id', 'is_admin', 'is_supervisor', 'can_manage_tools'])
            ->orderBy('id')
            ->chunkById(500, function ($users) use ($tableNames, $columnNames, $roleIds, $manageToolsPermissionId) {
                foreach ($users as $user) {
                    $roleName = match (true) {
                        ! $user->is_admin => User::ROLE_STUDENT,
                        (bool) $user->is_supervisor => User::ROLE_SUPERVISOR,
                        default => User::ROLE_COURSE_ADMIN,
                    };

                    DB::table($tableNames['model_has_roles'])->insertOrIgnore([
                        $columnNames['role_pivot_key'] ?? 'role_id' => $roleIds[$roleName],
                        'model_type' => User::class,
                        'model_id' => $user->id,
                    ]);

                    if (
                        $manageToolsPermissionId
                        && $user->is_admin
                        && ! (bool) $user->is_supervisor
                        && (bool) $user->can_manage_tools
                    ) {
                        DB::table($tableNames['model_has_permissions'])->insertOrIgnore([
                            $columnNames['permission_pivot_key'] ?? 'permission_id' => $manageToolsPermissionId,
                            'model_type' => User::class,
                            'model_id' => $user->id,
                        ]);
                    }
                }
            });
    }

    public function down(): void
    {
        $tableNames = config('permission.table_names');

        // Delete only the seeded records; pivot rows are removed by the
        // package foreign-key cascades, preserving any unrelated role data.
        DB::table($tableNames['roles'])
            ->where('guard_name', 'web')
            ->whereIn('name', [
                User::ROLE_STUDENT,
                User::ROLE_COURSE_ADMIN,
                User::ROLE_SUPERVISOR,
            ])
            ->delete();

        DB::table($tableNames['permissions'])
            ->where('guard_name', 'web')
            ->whereIn('name', [
                User::PERMISSION_MANAGE_TOOLS,
                User::PERMISSION_MANAGE_USERS,
                User::PERMISSION_MANAGE_LICENSING,
                User::PERMISSION_MANAGE_COURSES,
            ])
            ->delete();
    }
};
