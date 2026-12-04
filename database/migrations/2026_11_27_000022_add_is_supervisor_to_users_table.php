<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->boolean('is_supervisor')->default(false)->after('is_admin')->index();
        });

        // Preserve existing global supervisors, but never infer supervisor status
        // from the absence of a course assignment after this migration.
        DB::table('users')
            ->where('is_admin', true)
            ->whereNotExists(function ($query) {
                $query->select(DB::raw(1))
                    ->from('admin_course_assignments')
                    ->whereColumn('admin_course_assignments.user_id', 'users.id');
            })
            ->update(['is_supervisor' => true]);
    }

    public function down(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->dropIndex(['is_supervisor']);
            $table->dropColumn('is_supervisor');
        });
    }
};
