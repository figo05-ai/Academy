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
        Schema::create('legacy_course_evaluations', function (Blueprint $table) {
            $table->id();
            $table->foreignId('certificate_id')->unique()->constrained('certificates')->restrictOnDelete();
            $table->foreignId('user_id')->constrained('users')->restrictOnDelete();
            $table->unsignedTinyInteger('content_rating');
            $table->unsignedTinyInteger('instructor_rating');
            $table->unsignedTinyInteger('organization_rating');
            $table->text('improvement_suggestions')->nullable();
            $table->timestamp('submitted_at')->useCurrent();
            $table->timestamps();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('legacy_course_evaluations');
    }
};
