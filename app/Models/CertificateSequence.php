<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Facades\DB;

class CertificateSequence extends Model
{
    public $timestamps = false;
    protected $primaryKey = 'sequence_key';
    public $incrementing = false;
    protected $keyType = 'string';

    protected $fillable = [
        'sequence_key',
        'last_number',
        'updated_at',
    ];

    protected function casts(): array
    {
        return [
            'last_number' => 'integer',
            'updated_at' => 'datetime',
        ];
    }

    /**
     * Atomically obtain the next monotonic global certificate sequence number.
     */
    public static function getNextGlobalNumber(): int
    {
        return DB::transaction(function () {
            $seq = static::where('sequence_key', 'global')->lockForUpdate()->first();

            if (! $seq) {
                $seq = static::create([
                    'sequence_key' => 'global',
                    'last_number' => 0,
                    'updated_at' => now(),
                ]);
            }

            $nextNumber = $seq->last_number + 1;
            $seq->last_number = $nextNumber;
            $seq->updated_at = now();
            $seq->save();

            return $nextNumber;
        });
    }
}
