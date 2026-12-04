<?php

namespace Tests\Feature;

use App\Models\Certificate;
use App\Models\CertificateTemplate;
use App\Services\PdfCertificateService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Tests\TestCase;

class TodCertificateRegressionTest extends TestCase
{
    use RefreshDatabase;

    protected $pdfService;

    protected function setUp(): void
    {
        parent::setUp();
        $this->pdfService = app(PdfCertificateService::class);
        Storage::fake('contabo_s3');

        // Seed the TOD template with the approved layout config
        $layoutConfig = json_decode(file_get_contents(base_path('storage/app/certificate-assets/tod/layout-config.json')), true);
        CertificateTemplate::create([
            'uuid' => Str::uuid(),
            'name' => 'TOD Certificate',
            'version' => 1,
            'view_path' => 'certificates.tod',
            'layout_config' => $layoutConfig,
            'background_image_path' => 'storage/app/certificate-assets/tod/TOD-clean.png',
            'uploaded_template_path' => null,
            'storage_disk' => 'local',
            'is_active' => true,
        ]);
    }

    public function test_tod_layout_config_matches_approved_values()
    {
        $template = CertificateTemplate::where('name', 'TOD Certificate')->active()->first();
        $this->assertNotNull($template, 'TOD template must exist');

        $layout = $template->layout_config;

        $this->assertEquals('L', $layout['page']['orientation']);
        $this->assertEquals(297, $layout['page']['width_mm']);
        $this->assertEquals(210, $layout['page']['height_mm']);
        $this->assertStringContainsString('tod/TOD-clean.png', $layout['background_image_path']['file']);
        $this->assertContains('student_name_english', $layout['render_only']);
        $this->assertContains('certificate_number', $layout['render_only']);
        $this->assertContains('qr_code', $layout['render_only']);
        $this->assertNotContains('course_title', $layout['render_only']);

        $name = $layout['student_name_english'];
        $this->assertEquals(58.574, $name['x']);
        $this->assertEquals(93.41, $name['baseline_y']);
        $this->assertEquals(180, $name['w']);
        $this->assertEquals(176, $name['max_width']);
        $this->assertEquals('C', $name['align']);
        $this->assertEquals('Anton-Regular.json', $name['font_file']);
        $this->assertEquals(43.1, $name['size']);
        $this->assertTrue($name['uppercase']);

        $number = $layout['certificate_number'];
        $this->assertEquals(42.58, $number['x']);
        $this->assertEquals(191.36, $number['baseline_y']);
        $this->assertEquals('LTO-', $number['prefix']);

        $qr = $layout['qr_code'];
        $this->assertEquals(246.88, $qr['x']);
        $this->assertEquals(34.34, $qr['y']);
        $this->assertEquals(39.72, $qr['size']);
    }

    public function test_tod_generates_single_student_name_without_overlap()
    {
        $template = CertificateTemplate::where('name', 'TOD Certificate')->active()->first();

        $cert = new Certificate([
            'uuid' => 'regression-tod-' . Str::uuid(),
            'student_name_english' => 'TEST STUDENT',
            'certificate_number' => '2026-0001',
            'issue_date' => '2026-11-29',
            'issuance_year' => 2026,
            'certificate_template_id' => $template->id,
            'template_version' => $template->version,
            'template_name_snapshot' => $template->name,
            'template_layout_snapshot' => $template->layout_config,
            'pdf_storage_disk' => 'local',
        ]);
        $cert->setRelation('template', $template);

        $result = $this->pdfService->generateCertificatePdf($cert);
        $pdfContent = Storage::disk($result['storage_disk'])->get($result['storage_path']);

        $tmp = tempnam(sys_get_temp_dir(), 'tod_regression_') . '.pdf';
        file_put_contents($tmp, $pdfContent);
        $text = shell_exec("pdftotext {$tmp} - 2>/dev/null");
        unlink($tmp);

        $this->assertSame(1, substr_count($text, 'TEST STUDENT'), 'Student name must appear exactly once');
        $this->assertSame(1, substr_count($text, 'LTO-2026-0001'), 'Certificate number must appear exactly once');
        $this->assertStringNotContainsString('LTO-LTO-', $text, 'No duplicated LTO- prefix');
        $this->assertStringNotContainsString('ESLAM', $text, 'No old student name remnant');
        $this->assertStringNotContainsString('SABER', $text, 'No old student name remnant');
    }

    public function test_tod_pdf_is_a4_landscape_with_decodable_qr()
    {
        $template = CertificateTemplate::where('name', 'TOD Certificate')->active()->first();

        $cert = new Certificate([
            'uuid' => 'regression-tod-qr-' . Str::uuid(),
            'student_name_english' => 'REGRESSION TEST',
            'certificate_number' => '2026-0002',
            'issue_date' => '2026-11-29',
            'issuance_year' => 2026,
            'certificate_template_id' => $template->id,
            'template_version' => $template->version,
            'template_name_snapshot' => $template->name,
            'template_layout_snapshot' => $template->layout_config,
            'pdf_storage_disk' => 'local',
        ]);
        $cert->setRelation('template', $template);

        $result = $this->pdfService->generateCertificatePdf($cert);
        $pdfContent = Storage::disk($result['storage_disk'])->get($result['storage_path']);

        $tmp = tempnam(sys_get_temp_dir(), 'tod_qr_regression_') . '.pdf';
        $pngBase = tempnam(sys_get_temp_dir(), 'tod_qr_regression_');
        file_put_contents($tmp, $pdfContent);
        shell_exec("pdftoppm -png -r 300 -f 1 -l 1 {$tmp} {$pngBase}");
        $actualPng = $pngBase . '-1.png';

        $this->assertFileExists($actualPng, 'Rendered PNG must exist');

        $info = shell_exec("pdfinfo {$tmp} 2>/dev/null");
        // Page size: 841.89 x 595.28 pts (A4) -> width > height means landscape
        $this->assertStringContainsString('841.89 x 595.28', $info, 'Page must be A4 landscape');

        $qrContent = shell_exec("python3 -c \"from pyzbar.pyzbar import decode; from PIL import Image; print([o.data.decode() for o in decode(Image.open('{$actualPng}'))])\" 2>/dev/null");
        $this->assertStringContainsString('certificates/verify/', $qrContent, 'QR must encode verification URL');
        $this->assertStringContainsString($cert->uuid, $qrContent, 'QR URL must contain certificate UUID');

        unlink($tmp);
        unlink($pngBase);
        if (file_exists($actualPng)) unlink($actualPng);
    }

    public function test_tod_long_name_shrinks_without_stretch()
    {
        $template = CertificateTemplate::where('name', 'TOD Certificate')->active()->first();

        $longName = str_repeat('ABCDEFGHIJKLMNOPQRSTUVWXYZ', 2);

        $cert = new Certificate([
            'uuid' => 'regression-tod-long-' . Str::uuid(),
            'student_name_english' => $longName,
            'certificate_number' => '2026-0003',
            'issue_date' => '2026-11-29',
            'issuance_year' => 2026,
            'certificate_template_id' => $template->id,
            'template_version' => $template->version,
            'template_name_snapshot' => $template->name,
            'template_layout_snapshot' => $template->layout_config,
            'pdf_storage_disk' => 'local',
        ]);
        $cert->setRelation('template', $template);

        $result = $this->pdfService->generateCertificatePdf($cert);
        $pdfContent = Storage::disk($result['storage_disk'])->get($result['storage_path']);

        $tmp = tempnam(sys_get_temp_dir(), 'tod_long_regression_') . '.pdf';
        file_put_contents($tmp, $pdfContent);
        $text = shell_exec("pdftotext {$tmp} - 2>/dev/null");
        unlink($tmp);

        $this->assertSame(1, substr_count($text, $longName), 'Long name must appear exactly once');
        $this->assertStringNotContainsString('LTO-LTO-', $text);
    }
}
