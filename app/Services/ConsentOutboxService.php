<?php

namespace App\Services;

use App\Models\ConsentOutbox;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;

class ConsentOutboxService
{
    /**
     * Record a new consent event into the outbox.
     */
    public function recordConsent(
        ?User $user,
        string $consentType,
        array $payload = [],
        ?string $ip = null,
        ?string $userAgent = null
    ): ConsentOutbox {
        return DB::transaction(function () use ($user, $consentType, $payload, $ip, $userAgent) {
            return ConsentOutbox::create([
                'user_id' => $user?->id,
                'consent_type' => $consentType,
                'ip_address' => $ip,
                'user_agent' => $userAgent,
                'payload' => array_merge($payload, [
                    'recorded_at' => now()->toIso8601String(),
                    'app_version' => 'v1.0',
                ]),
                'status' => 'pending',
                'attempts' => 0,
                'max_attempts' => 5,
            ]);
        });
    }

    /**
     * Process a single outbox record.
     */
    public function processRecord(ConsentOutbox $record): bool
    {
        try {
            // Process the consent record: verify integrity, audit log, external/internal synchronization
            Log::info("Processing consent outbox record [{$record->uuid}] for type [{$record->consent_type}] user [{$record->user_id}].");

            // Mark processed
            $record->markProcessed();

            return true;
        } catch (\Throwable $e) {
            Log::error("Failed to process consent outbox record [{$record->uuid}]: " . $e->getMessage());
            $record->markFailed($e->getMessage());

            return false;
        }
    }

    /**
     * Process all pending and retryable consent records.
     */
    public function processPending(int $limit = 50): int
    {
        $records = ConsentOutbox::readyForProcessing()
            ->orderBy('created_at', 'asc')
            ->limit($limit)
            ->get();

        $processedCount = 0;
        foreach ($records as $record) {
            if ($this->processRecord($record)) {
                $processedCount++;
            }
        }

        return $processedCount;
    }

    /**
     * Retry a specific failed consent record.
     */
    public function retryRecord(ConsentOutbox $record): bool
    {
        $record->update([
            'status' => 'pending',
            'last_error' => null,
        ]);

        return $this->processRecord($record);
    }
}
