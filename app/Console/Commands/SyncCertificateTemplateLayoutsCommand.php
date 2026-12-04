<?php

namespace App\Console\Commands;

use App\Models\Certificate;
use App\Models\CertificateTemplate;
use Illuminate\Console\Command;

class SyncCertificateTemplateLayoutsCommand extends Command
{
    /**
     * The name and signature of the console command.
     *
     * @var string
     */
    protected $signature = 'certificates:sync-template-layouts
        {--key=* : Only sync the given artwork folder(s), e.g. --key=sketchup}
        {--existing : Also refresh the layout snapshot of already issued certificates}
        {--dry-run : Show what would change without writing}';

    /**
     * The console command description.
     *
     * @var string
     */
    protected $description = 'Push storage/app/certificate-assets/<key>/layout-config.json into the certificate_templates rows (TOD stays untouched unless --key=tod is passed explicitly).';

    /**
     * Artworks whose layout is managed elsewhere and must never be overwritten implicitly.
     *
     * @var array<int, string>
     */
    protected array $protectedKeys = ['tod'];

    /**
     * Execute the console command.
     */
    public function handle(): int
    {
        $assets = base_path('storage/app/certificate-assets');
        $only = array_values(array_filter((array) $this->option('key')));
        $dryRun = (bool) $this->option('dry-run');

        if (! is_dir($assets)) {
            $this->error("Artwork folder not found: {$assets}");

            return Command::FAILURE;
        }

        $folders = glob($assets . '/*', GLOB_ONLYDIR) ?: [];
        $updated = $skipped = $unchanged = 0;
        $snapshotUpdated = $snapshotUnchanged = 0;

        foreach ($folders as $folder) {
            $key = basename($folder);
            $configPath = $folder . '/layout-config.json';

            if (! is_file($configPath)) {
                $skipped++;
                continue;
            }

            if ($only !== [] && ! in_array($key, $only, true)) {
                $skipped++;
                continue;
            }

            if (in_array($key, $this->protectedKeys, true) && ! in_array($key, $only, true)) {
                $this->line("  <fg=gray>{$key}: protected, skipped</>");
                $skipped++;
                continue;
            }

            $layout = json_decode((string) file_get_contents($configPath), true);

            if (! is_array($layout) || empty($layout['template_name'])) {
                $this->warn("  {$key}: layout-config.json is not a usable layout, skipped");
                $skipped++;
                continue;
            }

            $template = CertificateTemplate::where('name', $layout['template_name'])->first();

            if (! $template) {
                $this->warn("  {$key}: no certificate_templates row named \"{$layout['template_name']}\", skipped");
                $skipped++;
                continue;
            }

            $background = $layout['background_image_path']['file'] ?? $template->background_image_path;

            if ($template->layout_config == $layout && $template->background_image_path === $background) {
                $this->line("  <fg=gray>{$key}: unchanged</>");
                $unchanged++;
            } else {
                if (! $dryRun) {
                    $template->update([
                        'layout_config' => $layout,
                        'background_image_path' => $background,
                    ]);
                }
                $this->info(sprintf(
                    '  %s: layout updated (name %.1fpt @ %.2fmm, number x=%.3f, qr %.2fx%.2f)',
                    $key,
                    $layout['student_name_english']['size'] ?? 0,
                    $layout['student_name_english']['baseline_y'] ?? 0,
                    $layout['certificate_number']['x'] ?? 0,
                    $layout['qr_code']['size'] ?? 0,
                    $layout['qr_code']['size'] ?? 0
                ));
                $updated++;
            }

            if (! $this->option('existing')) {
                continue;
            }

            $query = Certificate::where('certificate_template_id', $template->id);

            foreach ($query->get() as $certificate) {
                if ($certificate->template_layout_snapshot == $layout) {
                    $snapshotUnchanged++;
                    continue;
                }

                if (! $dryRun) {
                    $certificate->update(['template_layout_snapshot' => $layout]);
                }
                $snapshotUpdated++;
            }
        }

        $verb = $dryRun ? 'would be' : 'were';
        $this->newLine();
        $this->info("Templates: {$updated} {$verb} updated, {$unchanged} unchanged, {$skipped} skipped.");
        $this->info("Certificate snapshots: {$snapshotUpdated} {$verb} refreshed, {$snapshotUnchanged} already current.");

        return Command::SUCCESS;
    }
}
