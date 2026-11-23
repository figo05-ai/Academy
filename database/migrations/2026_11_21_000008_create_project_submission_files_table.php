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
        Schema::create('project_submission_files', function (Blueprint $table) {
            $table->id();
            $table->char('uuid', 36)->unique();
            $table->foreignId('revision_id')->constrained('project_submission_revisions')->cascadeOnDelete();
            $table->enum('file_type', ['render', 'drawing', 'cover', 'other'])->default('render');
            $table->enum('slot_type', ['required', 'optional'])->default('required'); // Required vs Optional slot
            $table->string('storage_disk', 32)->default('contabo_s3');
            $table->string('storage_path', 512);
            $table->string('original_filename', 255);
            $table->string('mime_type', 64);
            $table->unsignedBigInteger('file_size_bytes');
            $table->unsignedSmallInteger('width')->nullable();
            $table->unsignedSmallInteger('height')->nullable();
            $table->unsignedSmallInteger('display_order')->default(0);
            $table->boolean('is_cover')->default(false);
            $table->boolean('is_approved_for_public')->default(false)->index();
            $table->unsignedSmallInteger('public_display_order')->nullable();
            $table->timestamps();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('project_submission_files');
    }
};
