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
        Schema::create('project_submission_revisions', function (Blueprint $table) {
            $table->id();
            $table->char('uuid', 36)->unique();
            $table->foreignId('submission_id')->constrained('student_project_submissions')->cascadeOnDelete();
            $table->unsignedInteger('revision_number');
            $table->string('project_title')->nullable();
            $table->text('student_notes')->nullable();
            $table->boolean('is_late')->default(false)->index(); // Late/grace-period tracking
            $table->timestamp('submitted_at')->useCurrent();
            $table->timestamps();

            $table->unique(['submission_id', 'revision_number'], 'proj_sub_rev_unique');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('project_submission_revisions');
    }
};
