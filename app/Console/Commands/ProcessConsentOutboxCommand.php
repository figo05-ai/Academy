<?php

namespace App\Console\Commands;

use App\Services\ConsentOutboxService;
use Illuminate\Console\Command;

class ProcessConsentOutboxCommand extends Command
{
    /**
     * The name and signature of the console command.
     *
     * @var string
     */
    protected $signature = 'consent:process-outbox {--limit=50 : Maximum number of records to process in a single batch}';

    /**
     * The console command description.
     *
     * @var string
     */
    protected $description = 'Process pending and retryable consent outbox records for legal compliance and audit logging.';

    /**
     * Execute the console command.
     */
    public function handle(ConsentOutboxService $service): int
    {
        $limit = (int) $this->option('limit');
        $this->info("Processing pending consent outbox events (limit: {$limit})...");

        $processed = $service->processPending($limit);

        $this->info("Successfully processed {$processed} consent outbox record(s).");

        return Command::SUCCESS;
    }
}
