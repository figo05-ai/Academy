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
        Schema::table('courses', function (Blueprint $table) {
            $table->foreignId('default_certificate_template_id')
                ->nullable()
                ->after('certificate_template')
                ->constrained('certificate_templates')
                ->nullOnDelete();
        });

        Schema::table('certificates', function (Blueprint $table) {
            $table->foreignId('certificate_template_id')
                ->nullable()
                ->after('round_title')
                ->constrained('certificate_templates')
                ->nullOnDelete();
            $table->string('template_version', 32)->nullable()->after('certificate_template_id');
            $table->string('template_name_snapshot', 128)->nullable()->after('template_version');
            $table->json('template_layout_snapshot')->nullable()->after('template_name_snapshot');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('certificates', function (Blueprint $table) {
            $table->dropForeign(['certificate_template_id']);
            $table->dropColumn(['certificate_template_id', 'template_version', 'template_name_snapshot', 'template_layout_snapshot']);
        });

        Schema::table('courses', function (Blueprint $table) {
            $table->dropForeign(['default_certificate_template_id']);
            $table->dropColumn(['default_certificate_template_id']);
        });
    }
};
