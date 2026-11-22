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
            $table->unsignedSmallInteger('min_images')->default(3);
            $table->unsignedSmallInteger('max_images')->default(10);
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
