<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Additive indexes proven against the Phase 07 synthetic dataset:
     * - admin certificate list sorts by issue_date DESC;
     * - admin metrics count certificates by round and active status.
     *
     * Review and apply in production only after a maintenance window.
     */
    public function up(): void
    {
        Schema::table('certificates', function (Blueprint $table) {
            $table->index('issue_date', 'certificates_issue_date_index');
            $table->index(['round_id', 'is_active'], 'certificates_round_id_is_active_index');
        });
    }

    public function down(): void
    {
        Schema::table('certificates', function (Blueprint $table) {
            $table->dropIndex('certificates_issue_date_index');
            $table->dropIndex('certificates_round_id_is_active_index');
        });
    }
};
