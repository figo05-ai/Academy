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
        Schema::create('certificate_requests', function (Blueprint $table) {
            $table->id();
            $table->char('uuid', 36)->unique();
            $table->foreignId('round_enrollment_id')->unique()->constrained('round_enrollments')->restrictOnDelete();
            $table->foreignId('user_id')->constrained('users')->restrictOnDelete();
            $table->foreignId('round_id')->constrained('rounds')->restrictOnDelete();
            $table->enum('eligibility_source', ['project_approval', 'admin_manual', 'admin_exception']);
            $table->enum('status', ['awaiting_english_name', 'approved', 'processing', 'issued', 'rejected'])->default('awaiting_english_name')->index();
            $table->boolean('is_exception')->default(false);
            $table->text('exception_reason')->nullable();
            $table->foreignId('approved_by_admin_id')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamp('approved_at')->useCurrent();
            $table->text('notes')->nullable();
            $table->timestamps();

            $table->index('user_id');
            $table->index('round_id');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('certificate_requests');
    }
};
