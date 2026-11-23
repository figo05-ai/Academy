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
        Schema::create('rounds', function (Blueprint $table) {
            $table->id();
            $table->char('uuid', 36)->unique();
            $table->foreignId('course_id')->constrained('courses')->restrictOnDelete();
            $table->unsignedInteger('round_number');
            $table->string('title');
            $table->enum('type', ['online', 'recorded']);
            $table->enum('status', ['draft', 'active', 'closed', 'archived'])->default('draft')->index();
            $table->unsignedInteger('capacity'); // Mandatory capacity without defaults
            $table->unsignedInteger('enrolled_count')->default(0);
            $table->dateTime('start_date'); // Mandatory datetime
            $table->dateTime('end_date'); // Mandatory datetime
            $table->boolean('is_project_required'); // Explicit selection without default
            $table->timestamp('closed_at')->nullable();
            $table->foreignId('created_by_admin_id')->constrained('users')->restrictOnDelete();
            $table->timestamps();

            $table->unique(['course_id', 'round_number']);
            $table->index(['course_id', 'status', 'type']);
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('rounds');
    }
};
