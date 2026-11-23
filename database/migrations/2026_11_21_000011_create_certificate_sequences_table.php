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
        Schema::create('certificate_sequences', function (Blueprint $table) {
            $table->string('sequence_key', 32)->primary();
            $table->unsignedBigInteger('last_number')->default(0);
            $table->timestamp('updated_at')->useCurrent();
        });

        DB::table('certificate_sequences')->insertOrIgnore([
            'sequence_key' => 'global',
            'last_number' => 0,
            'updated_at' => now(),
        ]);
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('certificate_sequences');
    }
};
