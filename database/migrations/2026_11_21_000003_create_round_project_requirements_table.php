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
        Schema::create('round_project_requirements', function (Blueprint $table) {
            $table->id();
            $table->foreignId('round_id')->unique()->constrained('rounds')->cascadeOnDelete();
            $table->string('title');
            $table->text('description')->nullable();
            $table->unsignedSmallInteger('required_images_count'); // Explicit required image slots (no silent default)
            $table->unsignedSmallInteger('max_optional_images_count'); // Explicit optional image slots (no silent default)
            $table->unsignedSmallInteger('min_images')->nullable();
            $table->unsignedSmallInteger('max_images')->nullable();
            $table->unsignedSmallInteger('max_resubmissions'); // Configurable limit excluding initial submission (no silent default)
            $table->unsignedSmallInteger('grace_period_days')->default(0); // Grace period in days
            $table->dateTime('grace_period_ends_at')->nullable(); // Explicit configurable grace period end datetime
            $table->timestamp('submissions_open_at');
            $table->timestamp('submissions_close_at');
            $table->timestamps();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('round_project_requirements');
    }
};
