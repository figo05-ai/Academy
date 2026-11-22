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
            $table->string('official_english_name')->nullable()->after('name')->index();
        });

        Schema::table('courses', function (Blueprint $table) {
            $table->string('certificate_template')->default('default')->after('image_path');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('courses', function (Blueprint $table) {
            $table->dropColumn('certificate_template');
        });

        Schema::table('users', function (Blueprint $table) {
            $table->dropIndex(['official_english_name']);
            $table->dropColumn('official_english_name');
        });
    }
};
