<?php

namespace App\Console\Commands;

use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class BackfillLegacyUuidsCommand extends Command
{
    /**
     * The name and signature of the console command.
     *
     * @var string
     */
    protected $signature = 'v1:backfill-legacy-uuids {--chunk=200 : Number of records to process per chunk}';

    /**
     * The console command description.
     *
     * @var string
     */
    protected $description = 'Safely backfill UUIDs for existing users and courses lacking public UUID identifiers.';

    /**
     * Execute the console command.
     */
    public function handle(): int
    {
        $this->info('Starting legacy UUID backfill...');

        $chunkSize = (int) $this->option('chunk');

        // Backfill Users
        $usersCount = 0;
        DB::table('users')->whereNull('uuid')->orderBy('id')->chunk($chunkSize, function ($users) use (&$usersCount) {
            foreach ($users as $user) {
                DB::table('users')->where('id', $user->id)->update([
                    'uuid' => (string) Str::uuid(),
                ]);
                $usersCount++;
            }
        });
        $this->info("Backfilled {$usersCount} user(s) with new UUIDs.");

        // Backfill Courses
        $coursesCount = 0;
        DB::table('courses')->whereNull('uuid')->orderBy('id')->chunk($chunkSize, function ($courses) use (&$coursesCount) {
            foreach ($courses as $course) {
                DB::table('courses')->where('id', $course->id)->update([
                    'uuid' => (string) Str::uuid(),
                ]);
                $coursesCount++;
            }
        });
        $this->info("Backfilled {$coursesCount} course(s) with new UUIDs.");

        $this->info('UUID backfill completed successfully.');

        return Command::SUCCESS;
    }
}
