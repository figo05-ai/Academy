<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->char('uuid', 36)->nullable()->unique()->after('id');
            $table->string('official_english_name')->nullable()->after('name')->index();
        });

        Schema::table('courses', function (Blueprint $table) {
            $table->char('uuid', 36)->nullable()->unique()->after('id');
            $table->string('certificate_template')->default('default')->after('image_path');
        });

        // Safe backfill for existing users lacking a UUID
        \Illuminate\Support\Facades\DB::table('users')->whereNull('uuid')->cursor()->each(function ($user) {
            \Illuminate\Support\Facades\DB::table('users')->where('id', $user->id)->update([
                'uuid' => (string) \Illuminate\Support\Str::uuid(),
            ]);
        });

        // Safe backfill for existing courses lacking a UUID
        \Illuminate\Support\Facades\DB::table('courses')->whereNull('uuid')->cursor()->each(function ($course) {
            \Illuminate\Support\Facades\DB::table('courses')->where('id', $course->id)->update([
                'uuid' => (string) \Illuminate\Support\Str::uuid(),
            ]);
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('courses', function (Blueprint $table) {
            $table->dropColumn(['uuid', 'certificate_template']);
        });

        Schema::table('users', function (Blueprint $table) {
            $table->dropIndex(['official_english_name']);
            $table->dropColumn(['uuid', 'official_english_name']);
        });
    }
};
