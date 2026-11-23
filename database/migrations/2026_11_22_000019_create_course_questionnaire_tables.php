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
        Schema::create('questionnaire_questions', function (Blueprint $table) {
            $table->id();
            $table->char('uuid', 36)->unique();
            $table->foreignId('course_id')->constrained('courses')->cascadeOnDelete();
            $table->string('version', 16)->default('1.0');
            $table->text('question_text');
            $table->string('question_type', 32); // star_rating, single_choice, text
            $table->json('options')->nullable();
            $table->boolean('is_required')->default(true);
            $table->unsignedSmallInteger('sort_order')->default(0);
            $table->boolean('is_active')->default(true)->index();
            $table->foreignId('created_by_admin_id')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();

            $table->index(['course_id', 'is_active', 'sort_order'], 'quest_q_lookup_index');
        });

        Schema::create('questionnaire_submissions', function (Blueprint $table) {
            $table->id();
            $table->char('uuid', 36)->unique();
            $table->foreignId('certificate_id')->unique()->constrained('certificates')->restrictOnDelete();
            $table->foreignId('course_id')->constrained('courses')->restrictOnDelete();
            $table->foreignId('round_id')->nullable()->constrained('rounds')->restrictOnDelete();
            $table->foreignId('user_id')->constrained('users')->restrictOnDelete();
            $table->timestamp('submitted_at')->useCurrent();
            $table->timestamps();

            $table->index(['user_id', 'course_id']);
            $table->index(['round_id']);
        });

        Schema::create('questionnaire_answers', function (Blueprint $table) {
            $table->id();
            $table->foreignId('submission_id')->constrained('questionnaire_submissions')->cascadeOnDelete();
            $table->foreignId('question_id')->nullable()->constrained('questionnaire_questions')->nullOnDelete();
            $table->text('question_text_snapshot'); // Immutable snapshot of question text at submission time
            $table->string('question_type_snapshot', 32);
            $table->string('question_version_snapshot', 16)->nullable();
            $table->json('options_snapshot')->nullable(); // Immutable snapshot of choice options at submission time
            $table->unsignedTinyInteger('rating_value')->nullable();
            $table->string('selected_option', 255)->nullable();
            $table->text('text_answer')->nullable();
            $table->timestamps();

            $table->index('submission_id');
            $table->index('question_id');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('questionnaire_answers');
        Schema::dropIfExists('questionnaire_submissions');
        Schema::dropIfExists('questionnaire_questions');
    }
};
