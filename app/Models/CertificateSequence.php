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

    /**
     * Atomically initialize or ensure the global sequence counter is at least $minimumNumber.
     */
    public static function initializeAbove(int $minimumNumber): int
    {
        return DB::transaction(function () use ($minimumNumber) {
            $seq = static::where('sequence_key', 'global')->lockForUpdate()->first();

            if (! $seq) {
                $seq = static::create([
                    'sequence_key' => 'global',
                    'last_number' => $minimumNumber,
                    'updated_at' => now(),
                ]);
                return $seq->last_number;
            }

            if ($seq->last_number < $minimumNumber) {
                $seq->last_number = $minimumNumber;
                $seq->updated_at = now();
                $seq->save();
            }

            return $seq->last_number;
        });
    }

    /**
     * Scan existing and historical certificates for maximum numeric sequence suffix
     * and ensure the global counter is initialized at or above that maximum.
     */
    public static function syncAboveHistoricalMax(): int
    {
        $maxHistorical = (int) Certificate::max('numeric_sequence');

        $certNumbers = Certificate::whereNull('numeric_sequence')->pluck('certificate_number');
        foreach ($certNumbers as $num) {
            if (preg_match('/(\d+)$/', $num, $matches)) {
                $maxHistorical = max($maxHistorical, (int) $matches[1]);
            }
        }

        return static::initializeAbove($maxHistorical);
    }
}
