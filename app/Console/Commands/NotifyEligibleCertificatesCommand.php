<?php

namespace App\Console\Commands;

use App\Models\CertificateRequest;
use App\Services\CertificateNotificationService;
use Illuminate\Console\Command;

class NotifyEligibleCertificatesCommand extends Command
{
    protected $signature = 'certificates:notify-eligible';

    protected $description = 'Send in-app notifications for students who are already eligible for a certificate (backfill, idempotent)';

    public function handle(CertificateNotificationService $notificationService): int
    {
        $notified = 0;
        $skipped = 0;

        CertificateRequest::whereIn('status', ['awaiting_english_name', 'approved', 'processing', 'issued'])
            ->with('round.course')
            ->orderBy('id')
            ->chunk(200, function ($requests) use ($notificationService, &$notified, &$skipped) {
                foreach ($requests as $request) {
                    if ($notificationService->notifyEligibleRequest($request)) {
                        $notified++;
                    } else {
                        $skipped++;
                    }
                }
            });

        $this->info("Certificate eligibility notifications created: {$notified}. Already present/skipped: {$skipped}.");

        return self::SUCCESS;
    }
}
