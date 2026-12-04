<?php

namespace App\Console\Commands;

use App\Services\Tools\LegacyToolImporter;
use Illuminate\Console\Command;

class ImportLegacyToolsCommand extends Command
{
    protected $signature = 'academy:import-legacy-tools {--dry-run : Show what would change without writing}';
    protected $description = 'Import the three existing hardcoded tools into the dynamic Tools CMS without duplicating records.';

    public function handle(LegacyToolImporter $importer): int
    {
        foreach ($importer->import((bool) $this->option('dry-run')) as $row) {
            $this->line("{$row['slug']}: {$row['status']}");
        }

        return self::SUCCESS;
    }
}
