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
        Schema::create('project_review_logs', function (Blueprint $table) {
            $table->id();
            $table->foreignId('submission_id')->constrained('student_project_submissions')->restrictOnDelete();
            $table->foreignId('revision_id')->constrained('project_submission_revisions')->restrictOnDelete();
            $table->foreignId('admin_id')->constrained('users')->restrictOnDelete();
            $table->enum('decision', ['approve_and_publish', 'approve_only', 'reject']);
            $table->text('admin_feedback')->nullable(); // Correction 1: Optional feedback
            $table->timestamp('reviewed_at')->useCurrent();
            $table->timestamps();

            $table->index('submission_id');
            $table->index('admin_id');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('project_review_logs');
    }
};
