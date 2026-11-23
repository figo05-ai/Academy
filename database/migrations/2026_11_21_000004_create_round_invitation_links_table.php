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
        Schema::create('round_invitation_links', function (Blueprint $table) {
            $table->id();
            $table->char('uuid', 36)->unique();
            $table->foreignId('round_id')->constrained('rounds')->restrictOnDelete();
            $table->string('token_hash', 64)->unique();
            $table->string('name')->nullable();
            $table->unsignedInteger('max_uses'); // Mandatory usage limit
            $table->unsignedInteger('used_count')->default(0);
            $table->timestamp('expires_at'); // Mandatory expiration timestamp
            $table->boolean('is_revoked')->default(false);
            $table->boolean('is_suspended')->default(false);
            $table->timestamp('revoked_at')->nullable();
            $table->foreignId('revoked_by_admin_id')->nullable()->constrained('users')->nullOnDelete();
            $table->foreignId('created_by_admin_id')->constrained('users')->restrictOnDelete();
            $table->timestamps();

            $table->index(['round_id', 'is_revoked', 'is_suspended', 'expires_at'], 'round_links_status_idx');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('round_invitation_links');
    }
};
