<?php

namespace App\Console\Commands;

use App\Models\Certificate;
use App\Models\CertificateTemplate;
use App\Models\Course;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;

class ImportCertificateTemplateAssetsCommand extends Command
{
    protected $signature = 'certificates:import-assets
        {--dry-run : Show what would be created or assigned without writing}
        {--assign-courses : Set each matched template as the course default}
        {--assign-certificates : Attach templates and layout snapshots to existing certificates by course title}';

    protected $description = 'Register the prepared certificate artwork in storage/app/certificate-assets as certificate templates and link them to courses.';

    /**
     * Artwork folder => template name and course-title keywords.
     *
     * @var array<string, array{name: string, keywords: array<int, string>}>
     */
    protected array $definitions = [
        'tod' => [
            'name' => 'TOD Certificate',
            'keywords' => ['دبلومة المكتب الفني', 'tod'],
        ],
        'autocad' => [
            'name' => 'Design with AutoCAD',
            'keywords' => ['أوتوكاد', 'اوتوكاد', 'autocad'],
        ],
        'core-package-irrigation' => [
            'name' => 'Core Package Irrigation Design',
            'keywords' => ['الباقة الأساسية', 'المستوي الأساسي', 'ورشة تصميم شبكات الري', 'الدورة الأولي'],
        ],
        'master-package-irrigation' => [
            'name' => 'Master Package Irrigation Design',
            'keywords' => ['باقة الاحتراف', 'المستوي الإحترافي'],
        ],
        'manual-landscape' => [
            'name' => 'Manual Landscape Design',
            'keywords' => ['التصميم اليدوي', 'كامب'],
        ],
        'realtime-landscaping' => [
            'name' => 'RealTime Landscaping',
            'keywords' => ['ريل تايم', 'ريال تايم', 'realtime', 'real time'],
        ],
        'sketchup' => [
            'name' => 'SketchUp',
            'keywords' => ['سكتش آب', 'اسكتش اب', 'sketchup', 'sketch up'],
        ],
        'lumion' => [
            'name' => 'Lumion',
            'keywords' => ['لوميون', 'lumion'],
        ],
        '3ds-max' => [
            'name' => '3Ds Max',
            'keywords' => ['ثري دي ماكس', 'ماكس', '3ds max', '3ds-max'],
        ],
        'corona-render' => [
            'name' => 'Corona Render',
            'keywords' => ['كورونا', 'corona'],
        ],
    ];

    public function handle(): int
    {
        $dryRun = (bool) $this->option('dry-run');
        $assignCourses = (bool) $this->option('assign-courses');
        $assignCertificates = (bool) $this->option('assign-certificates');
        $assetsRoot = base_path('storage/app/certificate-assets');

        if (! is_dir($assetsRoot)) {
            $this->error("Certificate assets folder not found: {$assetsRoot}");

            return self::FAILURE;
        }

        $courses = Course::query()->orderBy('id')->get();
        $created = $updated = $defaults = $certificatesUpdated = $skipped = 0;

        DB::transaction(function () use (
            $dryRun,
            $assignCourses,
            $assignCertificates,
            $assetsRoot,
            $courses,
            &$created,
            &$updated,
            &$defaults,
            &$certificatesUpdated,
            &$skipped
        ) {
            foreach ($this->definitions as $key => $definition) {
                $folder = $assetsRoot . '/' . $key;
                $layoutPath = $folder . '/layout-config.json';
                $backgroundFiles = glob($folder . '/*-clean.png') ?: [];
                $backgroundPath = $backgroundFiles[0] ?? null;

                if (! is_file($layoutPath) || ! $backgroundPath) {
                    $this->warn("  {$key}: missing layout-config.json or clean PNG, skipped");
                    $skipped++;
                    continue;
                }

                $layout = json_decode((string) file_get_contents($layoutPath), true);
                if (! is_array($layout)) {
                    $this->warn("  {$key}: invalid layout JSON, skipped");
                    $skipped++;
                    continue;
                }

                $layout['background_image_path'] = [
                    'file' => 'storage/app/certificate-assets/' . $key . '/' . basename($backgroundPath),
                    'type' => 'PNG',
                ];
                $layout['template_name'] = $definition['name'];

                $course = $courses->first(function (Course $course) use ($definition) {
                    $title = mb_strtolower($course->title, 'UTF-8');
                    foreach ($definition['keywords'] as $keyword) {
                        if (str_contains($title, mb_strtolower($keyword, 'UTF-8'))) {
                            return true;
                        }
                    }

                    return false;
                });

                $template = CertificateTemplate::query()
                    ->where('name', $definition['name'])
                    ->when($course, fn ($query) => $query->where('course_id', $course->id))
                    ->first();

                $payload = [
                    'course_id' => $course?->id,
                    'name' => $definition['name'],
                    'version' => '1.0',
                    'view_path' => 'certificates.templates.standard',
                    'layout_config' => $layout,
                    'background_image_path' => $layout['background_image_path']['file'],
                    'storage_disk' => 'local',
                    'is_active' => true,
                ];

                if ($template) {
                    if (! $dryRun) {
                        $template->update($payload);
                    }
                    $updated++;
                    $this->line("  {$key}: template updated" . ($course ? " for {$course->title}" : ' (no course match)'));
                } else {
                    if (! $dryRun) {
                        $template = CertificateTemplate::create($payload);
                    }
                    $created++;
                    $this->line("  {$key}: template created" . ($course ? " for {$course->title}" : ' (no course match)'));
                }

                if ($assignCourses && $course) {
                    if (! $dryRun && $template) {
                        $course->update(['default_certificate_template_id' => $template->id]);
                    }
                    $defaults++;
                    $this->line("  {$key}: " . ($dryRun ? 'would be set' : 'set') . " as default for {$course->title}");
                }

                if ($assignCertificates) {
                    $certificateQuery = Certificate::query()
                        ->whereNull('certificate_template_id')
                        ->where(function ($query) use ($definition) {
                            foreach ($definition['keywords'] as $keyword) {
                                $query->orWhere('course_title', 'like', '%' . $keyword . '%');
                            }
                        });

                    $count = $certificateQuery->count();
                    if ($count > 0) {
                        if (! $dryRun && $template) {
                            $certificateQuery->update([
                                'certificate_template_id' => $template->id,
                                'template_version' => $template->version,
                                'template_name_snapshot' => $template->name,
                                'template_layout_snapshot' => json_encode($layout, JSON_UNESCAPED_UNICODE),
                            ]);
                        }
                        $certificatesUpdated += $count;
                        $this->line("  {$key}: {$count} existing certificate(s) " . ($dryRun ? 'would be linked' : 'linked'));
                    }
                }
            }
        });

        $verb = $dryRun ? 'would be' : 'were';
        $this->newLine();
        $this->info("Templates: {$created} created, {$updated} updated, {$skipped} skipped.");
        $this->info("Course defaults: {$defaults} {$verb} set.");
        $this->info("Existing certificates: {$certificatesUpdated} {$verb} linked.");

        if ($dryRun) {
            $this->warn('Dry run only: no database rows were changed.');
        }

        return self::SUCCESS;
    }
}
