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
        Schema::create('student_project_submissions', function (Blueprint $table) {
            $table->id();
            $table->foreignId('round_id')->constrained('rounds')->restrictOnDelete();
            $table->foreignId('user_id')->constrained('users')->restrictOnDelete();
            $table->enum('status', ['draft', 'submitted', 'under_review', 'approved', 'rejected', 'resubmitted'])->default('draft')->index();
            $table->timestamp('extended_deadline_at')->nullable();
            $table->foreignId('extended_by_admin_id')->nullable()->constrained('users')->nullOnDelete();
            $table->string('extension_reason')->nullable();
            $table->unsignedInteger('current_revision_number')->default(1);
            $table->boolean('is_published_to_works')->default(false)->index();
            $table->timestamp('published_at')->nullable();
            $table->timestamp('first_submitted_at')->nullable();
            $table->timestamp('last_submitted_at')->nullable();
            $table->timestamps();

            $table->unique(['round_id', 'user_id']);
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('student_project_submissions');
    }
};
