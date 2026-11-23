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
        Schema::create('certificate_templates', function (Blueprint $table) {
            $table->id();
            $table->char('uuid', 36)->unique();
            $table->foreignId('course_id')->nullable()->constrained('courses')->cascadeOnDelete();
            $table->string('name', 128);
            $table->string('version', 32)->default('1.0');
            $table->string('view_path', 255);
            $table->json('layout_config')->nullable();
            $table->string('background_image_path', 512)->nullable();
            $table->string('uploaded_template_path', 512)->nullable(); // Uploaded PDF or design template
            $table->string('storage_disk', 32)->default('contabo_s3');
            $table->boolean('is_active')->default(true)->index();
            $table->foreignId('created_by_admin_id')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();

            $table->index(['course_id', 'is_active']);
            $table->unique(['course_id', 'name', 'version']);
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('certificate_templates');
    }
};
