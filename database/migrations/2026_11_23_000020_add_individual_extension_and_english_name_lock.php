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
        Schema::table('round_enrollments', function (Blueprint $table) {
            $table->timestamp('individual_deadline_extension')->nullable()->after('status');
            $table->foreignId('extended_by_admin_id')->nullable()->after('individual_deadline_extension')->constrained('users')->nullOnDelete();
            $table->string('extension_reason')->nullable()->after('extended_by_admin_id');
        });

        Schema::table('users', function (Blueprint $table) {
            $table->boolean('is_english_name_locked')->default(false)->after('official_english_name')->index();
            $table->timestamp('english_name_locked_at')->nullable()->after('is_english_name_locked');
            $table->foreignId('english_name_locked_by_admin_id')->nullable()->after('english_name_locked_at')->constrained('users')->nullOnDelete();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->dropForeign(['english_name_locked_by_admin_id']);
            $table->dropColumn(['is_english_name_locked', 'english_name_locked_at', 'english_name_locked_by_admin_id']);
        });

        Schema::table('round_enrollments', function (Blueprint $table) {
            $table->dropForeign(['extended_by_admin_id']);
            $table->dropColumn(['individual_deadline_extension', 'extended_by_admin_id', 'extension_reason']);
        });
    }
};
