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
        Schema::create('certificates', function (Blueprint $table) {
            $table->id();
            $table->foreignId('certificate_request_id')->unique()->constrained('certificate_requests')->restrictOnDelete();
            $table->foreignId('user_id')->constrained('users')->restrictOnDelete();
            $table->foreignId('round_id')->constrained('rounds')->restrictOnDelete();
            $table->char('uuid', 36)->unique();
            $table->string('certificate_number', 32)->unique();
            $table->unsignedBigInteger('numeric_sequence')->unique();
            $table->unsignedSmallInteger('issuance_year');
            $table->string('student_name_arabic', 255);
            $table->string('student_name_english', 255);
            $table->string('course_title', 255);
            $table->string('round_title', 255);
            $table->string('pdf_storage_disk', 32)->default('contabo_s3');
            $table->string('pdf_storage_path', 512)->nullable();
            $table->char('pdf_file_hash', 64)->nullable();
            $table->timestamp('pdf_generated_at')->nullable();
            $table->boolean('is_active')->default(true)->index();
            $table->timestamp('deactivated_at')->nullable();
            $table->foreignId('deactivated_by_admin_id')->nullable()->constrained('users')->nullOnDelete();
            $table->string('deactivation_reason')->nullable();
            $table->timestamps();

            $table->index(['user_id', 'is_active']);
            $table->index(['uuid', 'is_active']);
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('certificates');
    }
};
