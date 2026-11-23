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
            $table->foreignId('certificate_request_id')->nullable()->unique()->constrained('certificate_requests')->restrictOnDelete();
            $table->foreignId('user_id')->nullable()->constrained('users')->restrictOnDelete(); // Nullable for unlinked historical certificates
            $table->foreignId('round_id')->nullable()->constrained('rounds')->restrictOnDelete(); // Nullable for historical certificates
            $table->foreignId('course_id')->nullable()->constrained('courses')->restrictOnDelete();
            $table->char('uuid', 36)->unique();
            $table->string('certificate_number', 32)->unique();
            $table->unsignedBigInteger('numeric_sequence')->nullable()->unique(); // Nullable for historical imports
            $table->date('issue_date'); // Canonical certificate issue date
            $table->unsignedSmallInteger('issuance_year');
            $table->string('student_name_arabic', 255);
            $table->string('student_name_english', 255);
            $table->string('course_title', 255);
            $table->string('round_title', 255)->nullable();
            $table->string('pdf_storage_disk', 32)->default('contabo_s3');
            $table->string('pdf_storage_path', 512)->nullable();
            $table->char('pdf_file_hash', 64)->nullable();
            $table->timestamp('pdf_generated_at')->nullable();
            $table->boolean('is_historical')->default(false)->index();
            $table->string('historical_reference', 100)->nullable();
            $table->string('recipient_email', 255)->nullable()->index();
            $table->enum('claim_status', ['unclaimed', 'pending_approval', 'approved', 'rejected'])->default('unclaimed')->index();
            $table->foreignId('claimed_by_user_id')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamp('claim_requested_at')->nullable();
            $table->text('claim_request_notes')->nullable();
            $table->foreignId('claim_reviewed_by_admin_id')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamp('claim_reviewed_at')->nullable();
            $table->text('claim_rejection_reason')->nullable();
            $table->text('claim_admin_notes')->nullable();
            $table->string('claim_token_hash', 64)->nullable()->unique();
            $table->timestamp('claim_token_expires_at')->nullable();
            $table->timestamp('ownership_linked_at')->nullable();
            $table->foreignId('ownership_linked_by_user_id')->nullable()->constrained('users')->nullOnDelete();
            $table->boolean('is_active')->default(true)->index();
            $table->timestamp('deactivated_at')->nullable();
            $table->foreignId('deactivated_by_admin_id')->nullable()->constrained('users')->nullOnDelete();
            $table->string('deactivation_reason')->nullable();
            $table->timestamps();

            $table->index(['user_id', 'is_active']);
            $table->index(['uuid', 'is_active']);
            $table->index(['course_id', 'is_active']);
            $table->index(['is_historical', 'claim_status']);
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
