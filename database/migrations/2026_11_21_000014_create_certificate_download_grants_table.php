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
        Schema::create('certificate_download_grants', function (Blueprint $table) {
            $table->id();
            $table->char('uuid', 36)->unique();
            $table->foreignId('certificate_id')->constrained('certificates')->restrictOnDelete();
            $table->foreignId('user_id')->constrained('users')->restrictOnDelete();
            $table->string('token_hash', 64)->unique(); // Correction 3: token hash
            $table->enum('grant_type', ['initial_post_evaluation', 'admin_reopened']);
            $table->foreignId('granted_by_admin_id')->nullable()->constrained('users')->nullOnDelete();
            $table->unsignedSmallInteger('max_downloads')->default(1);
            $table->unsignedSmallInteger('download_count')->default(0);
            $table->boolean('is_used')->default(false)->index();
            $table->enum('status', ['granted', 'streaming', 'completed', 'expired'])->default('granted')->index(); // Correction 2: robust state tracking
            $table->unsignedBigInteger('bytes_streamed')->default(0);
            $table->timestamp('completed_at')->nullable();
            $table->boolean('is_perpetual')->default(false)->index(); // Non-expiring initial entitlement
            $table->timestamp('expires_at')->nullable(); // Nullable for perpetual grants
            $table->timestamp('first_downloaded_at')->nullable();
            $table->timestamp('last_downloaded_at')->nullable();
            $table->string('last_download_ip', 45)->nullable();
            $table->text('last_download_user_agent')->nullable();
            $table->timestamps();

            $table->index(['certificate_id', 'is_used', 'expires_at'], 'cert_grants_lookup_index');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('certificate_download_grants');
    }
};
