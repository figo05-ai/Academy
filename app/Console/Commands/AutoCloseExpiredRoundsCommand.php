<?php

namespace App\Console\Commands;

use App\Services\RoundService;
use Carbon\Carbon;
use Illuminate\Console\Command;

class AutoCloseExpiredRoundsCommand extends Command
{
    /**
     * The name and signature of the console command.
     *
     * @var string
     */
    protected $signature = 'rounds:auto-close';

    /**
     * The console command description.
     *
     * @var string
     */
    protected $description = 'Automatically close active rounds that have reached their scheduled end datetime in Africa/Cairo.';

    /**
     * Execute the console command.
     */
    public function handle(RoundService $roundService): int
    {
        $now = Carbon::now(RoundService::BUSINESS_TIMEZONE);
        $this->info("Checking for active rounds expired on or before {$now->toIso8601String()}...");

        $closedCount = $roundService->autoCloseExpiredRounds($now);

        $this->info("Successfully closed {$closedCount} expired round(s).");

        return Command::SUCCESS;
    }
}
