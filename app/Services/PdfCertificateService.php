<?php

namespace App\Services;

use App\Models\Certificate;
use App\Models\CertificateTemplate;
use Endroid\QrCode\Color\Color;
use Endroid\QrCode\Encoding\Encoding;
use Endroid\QrCode\ErrorCorrectionLevel;
use Endroid\QrCode\QrCode;
use Endroid\QrCode\RoundBlockSizeMode;
use Endroid\QrCode\Writer\PngWriter;
use Illuminate\Support\Facades\Storage;
use RuntimeException;
use setasign\Fpdi\Fpdi;
use setasign\Fpdi\PdfParser\StreamReader;

class PdfCertificateService
{
    /**
     * Generate or regenerate a high-fidelity vector PDF for a certificate,
     * importing the original uploaded PDF template and overlaying dynamic text and QR code.
     *
     * @return array{
     *     storage_disk: string,
     *     storage_path: string,
     *     file_hash: string,
     *     generated_at: \Carbon\Carbon,
     * }
     */
    public function generateCertificatePdf(Certificate $certificate): array
    {
        // Auto-select template based on course if not already set
        $template = $this->resolveCertificateTemplate($certificate);

        $storageDisk = $certificate->pdf_storage_disk ?? config('academy.certificates.default_storage_disk', 'contabo_s3');
        $layout = $this->resolveLayout($certificate, $template);

        $pdf = new Fpdi();

        $backgroundConfig = $this->resolveBackgroundImageConfig($layout);

        $templateContent = null;
        if ($backgroundConfig === null && $template && $template->uploaded_template_path) {
            $templateDisk = Storage::disk($template->storage_disk);
            if ($templateDisk->exists($template->uploaded_template_path)) {
                $templateContent = $templateDisk->get($template->uploaded_template_path);
            }
        }

        if ($backgroundConfig !== null) {
            // Raster background branch: official design image (already cleaned of old dynamic text)
            $pdf->AddPage('L', [$backgroundConfig['width_mm'], $backgroundConfig['height_mm']]);
            $pdf->Image(
                $backgroundConfig['path'],
                $backgroundConfig['x'],
                $backgroundConfig['y'],
                $backgroundConfig['width_mm'],
                $backgroundConfig['height_mm'],
                $backgroundConfig['type']
            );
        } elseif ($templateContent) {
            // Native vector PDF import
            $stream = StreamReader::createByString($templateContent);
            $pdf->setSourceFile($stream);
            $tplId = $pdf->importPage(1);
            $size = $pdf->getTemplateSize($tplId);
            $pdf->AddPage($size['orientation'], [$size['width'], $size['height']]);
            $pdf->useTemplate($tplId);
        } else {
            // Fallback base layout: A4 Landscape (297mm x 210mm)
            $pdf->AddPage('L', [297, 210]);
            $pdf->SetDrawColor(212, 175, 55); // Gold border
            $pdf->SetLineWidth(2);
            $pdf->Rect(10, 10, 277, 190);
            $pdf->SetLineWidth(0.5);
            $pdf->Rect(14, 14, 269, 182);

            $pdf->SetFont('Arial', 'B', 24);
            $pdf->SetTextColor(30, 41, 59);
            $pdf->SetXY(20, 30);
            $pdf->Cell(257, 15, 'CERTIFICATE OF COMPLETION', 0, 1, 'C');
        }

        // 1. Overlay Student Name (English)
        if ($this->shouldRender($layout, 'student_name_english')) {
            $this->renderFittedText($pdf, $layout['student_name_english'] ?? [
                'x' => 20,
                'y' => 85,
                'w' => 257,
                'h' => 12,
                'font' => 'Arial',
                'style' => 'B',
                'size' => 20,
                'color' => [15, 23, 42],
                'align' => 'C',
            ], (string) $certificate->student_name_english);
        }

        // 2. Overlay Course Title
        if ($this->shouldRender($layout, 'course_title')) {
            $this->renderField($pdf, $layout['course_title'] ?? [
                'x' => 20,
                'y' => 115,
                'w' => 257,
                'h' => 10,
                'font' => 'Arial',
                'style' => 'B',
                'size' => 16,
                'color' => [30, 41, 59],
                'align' => 'C',
            ], (string) $certificate->course_title);
        }

        // 2b. Overlay Round Title (e.g. Round 01)
        if ($this->shouldRender($layout, 'round_title') && ! empty($certificate->round_title)) {
            $this->renderField($pdf, $layout['round_title'] ?? [
                'x' => 20,
                'y' => 128,
                'w' => 257,
                'h' => 8,
                'font' => 'Arial',
                'style' => '',
                'size' => 12,
                'color' => [71, 85, 105],
                'align' => 'C',
            ], (string) $certificate->round_title);
        }

        // 3. Overlay Certificate Serial Number
        if ($this->shouldRender($layout, 'certificate_number')) {
            $numberConfig = $layout['certificate_number'] ?? [
                'x' => 20,
                'y' => 165,
                'w' => 100,
                'h' => 8,
                'font' => 'Arial',
                'style' => '',
                'size' => 11,
                'color' => [100, 116, 139],
                'align' => 'L',
            ];
            $this->renderFittedText($pdf, $numberConfig, $this->formatCertificateNumber($certificate, $numberConfig));
        }

        // 4. Overlay Issue Date
        if ($this->shouldRender($layout, 'issue_date')) {
            $issueDateFormatted = $certificate->issue_date ? $certificate->issue_date->format('F d, Y') : now()->format('F d, Y');
            $this->renderField($pdf, $layout['issue_date'] ?? [
                'x' => 20,
                'y' => 175,
                'w' => 100,
                'h' => 8,
                'font' => 'Arial',
                'style' => '',
                'size' => 11,
                'color' => [100, 116, 139],
                'align' => 'L',
            ], 'Date: ' . $issueDateFormatted);
        }

        // 5. Generate and Overlay QR Code
        if ($this->shouldRender($layout, 'qr_code')) {
            $this->renderQrCode($pdf, $certificate, $layout['qr_code'] ?? [
                'x' => 235,
                'y' => 145,
                'size' => 35,
            ]);
        }

        // Output final PDF string
        $pdfOutput = $pdf->Output('S');
        $fileHash = hash('sha256', $pdfOutput);

        $year = $certificate->issuance_year ?? now()->format('Y');
        $storagePath = "certificates/{$year}/{$certificate->uuid}/certificate_{$certificate->certificate_number}.pdf";

        Storage::disk($storageDisk)->put($storagePath, $pdfOutput);

        $generatedAt = now();

        return [
            'storage_disk' => $storageDisk,
            'storage_path' => $storagePath,
            'file_hash' => $fileHash,
            'generated_at' => $generatedAt,
        ];
    }

    /**
     * Resolve the layout used for one certificate.
     *
     * The snapshot freezes the geometry of the design the certificate was issued
     * with, while the template contributes anything the snapshot predates
     * (`render_only`, bundled fonts, the verified QR box).  An empty snapshot
     * (legacy rows) therefore renders exactly like a freshly issued certificate.
     */
    protected function resolveLayout(Certificate $certificate, ?CertificateTemplate $template): array
    {
        $templateLayout = is_array($template?->layout_config) ? $template->layout_config : [];
        $snapshot = $certificate->template_layout_snapshot;

        if (! is_array($snapshot) || $snapshot === []) {
            return $templateLayout !== [] ? $templateLayout : $this->defaultLayoutConfig();
        }

        if ($templateLayout === []) {
            return $snapshot;
        }

        return array_replace_recursive($templateLayout, $snapshot);
    }

    /**
     * Generate a PNG QR code string using endroid/qr-code.
     */
    public function generateQrCodePng(string $data): string
    {
        $qrCode = new QrCode(
            data: $data,
            encoding: new Encoding('UTF-8'),
            errorCorrectionLevel: ErrorCorrectionLevel::High,
            size: 300,
            margin: 5,
            roundBlockSizeMode: RoundBlockSizeMode::Margin,
            foregroundColor: new Color(0, 0, 0),
            backgroundColor: new Color(255, 255, 255)
        );

        $writer = new PngWriter();
        $result = $writer->write($qrCode);

        return $result->getString();
    }

    /**
     * Font definitions bundled with the project (registered lazily per PDF instance).
     *
     * @var array<string, bool>
     */
    protected array $registeredFonts = [];

    /**
     * Resolve the raster background configuration from the layout, when the
     * template is rendered from an image instead of an uploaded PDF.
     *
     * Accepts either a plain path string at `background_image_path` or an array:
     * [
     *     'file' => 'storage/app/certificate-assets/tod/TOD-clean.png',
     *     'type' => 'PNG',
     *     'x' => 0, 'y' => 0, 'width_mm' => 297, 'height_mm' => 210,
     * ]
     *
     * @return array{path: string, type: string, x: float, y: float, width_mm: float, height_mm: float}|null
     */
    protected function resolveBackgroundImageConfig(array $layout): ?array
    {
        $config = $layout['background_image_path'] ?? null;

        if (is_string($config) && $config !== '') {
            $config = ['file' => $config];
        }

        if (! is_array($config) || empty($config['file'])) {
            return null;
        }

        $file = (string) $config['file'];
        $path = str_starts_with($file, '/') ? $file : base_path($file);

        if (! is_file($path) || ! is_readable($path)) {
            return null;
        }

        $page = $layout['page'] ?? [];

        return [
            'path' => $path,
            'type' => strtoupper((string) ($config['type'] ?? 'PNG')),
            'x' => (float) ($config['x'] ?? 0),
            'y' => (float) ($config['y'] ?? 0),
            'width_mm' => (float) ($config['width_mm'] ?? $config['w'] ?? $page['width_mm'] ?? 297),
            'height_mm' => (float) ($config['height_mm'] ?? $config['h'] ?? $page['height_mm'] ?? 210),
        ];
    }

    /**
     * Decide whether a dynamic field must be rendered. Layouts that declare
     * `render_only` render just those fields and leave the artwork untouched.
     */
    protected function shouldRender(array $layout, string $field): bool
    {
        $renderOnly = $layout['render_only'] ?? null;

        if (! is_array($renderOnly) || $renderOnly === []) {
            return true;
        }

        return in_array($field, array_map('strval', $renderOnly), true);
    }

    /**
     * Build the certificate number as printed on the certificate, applying the
     * layout prefix (e.g. `LTO-`) exactly once.
     */
    protected function formatCertificateNumber(Certificate $certificate, array $config): string
    {
        $number = trim((string) $certificate->certificate_number);

        if (! array_key_exists('prefix', $config)) {
            return 'Serial: ' . $number;
        }

        $prefix = (string) $config['prefix'];

        if ($prefix === '') {
            return $number;
        }

        if (str_starts_with(mb_strtoupper($number, 'UTF-8'), mb_strtoupper($prefix, 'UTF-8'))) {
            return $number;
        }

        return $prefix . $number;
    }

    /**
     * Resolve the verification URL that the QR code must encode.
     */
    protected function verificationUrlFor(Certificate $certificate): string
    {
        $publicBaseUrl = config('academy.certificates.public_verify_base_url');

        if (! empty($publicBaseUrl)) {
            return rtrim($publicBaseUrl, '/') . '/' . $certificate->uuid;
        }

        if (app()->environment('production')) {
            $frontendUrl = rtrim(config('app.url', 'https://academy.landscape.eg'), '/');

            if (! str_starts_with($frontendUrl, 'https://')) {
                $frontendUrl = preg_replace('/^http:\/\//', 'https://', $frontendUrl);
            }

            return "{$frontendUrl}/certificates/verify/{$certificate->uuid}";
        }

        return url("/api/v1/certificates/verify/{$certificate->uuid}");
    }

    /**
     * Render the verification QR code at the configured position and size.
     */
    protected function renderQrCode(Fpdi $pdf, Certificate $certificate, array $config): void
    {
        $qrPngString = $this->generateQrCodePng($this->verificationUrlFor($certificate));

        $tmpQrFile = tempnam(sys_get_temp_dir(), 'cert_qr_') . '.png';
        file_put_contents($tmpQrFile, $qrPngString);

        try {
            $size = (float) ($config['size'] ?? 35);
            $pdf->Image($tmpQrFile, (float) ($config['x'] ?? 235), (float) ($config['y'] ?? 145), $size, $size, 'PNG');
        } finally {
            if (file_exists($tmpQrFile)) {
                unlink($tmpQrFile);
            }
        }
    }

    /**
     * Register a layout-referenced TrueType font definition (FPDF .json metrics)
     * for the given PDF instance. Must be called for each PDF because FPDF
     * registers fonts per-document.
     */
    protected function ensureFontRegistered(Fpdi $pdf, array $config): void
    {
        $fontFile = $config['font_file'] ?? null;

        if (empty($fontFile)) {
            return;
        }

        $family = (string) ($config['font'] ?? 'Arial');
        $style = (string) ($config['style'] ?? '');

        $dirConfig = (string) ($config['font_dir'] ?? 'storage/app/certificate-assets/fonts');
        $dir = rtrim(str_starts_with($dirConfig, '/') ? $dirConfig : base_path($dirConfig), '/') . '/';
        $file = str_ends_with((string) $fontFile, '.json') ? (string) $fontFile : $fontFile . '.json';

        if (! is_file($dir . $file)) {
            throw new RuntimeException("Certificate font definition not found: {$dir}{$file}");
        }

        $pdf->AddFont($family, $style, $file, $dir);
    }

    /**
     * Convert UTF-8 text to the encoding of classic FPDF font metrics (cp1252).
     */
    protected function encodeForFont(string $text): string
    {
        if (! mb_check_encoding($text, 'UTF-8')) {
            return $text;
        }

        $converted = @mb_convert_encoding($text, 'Windows-1252', 'UTF-8');

        return is_string($converted) ? $converted : $text;
    }

    /**
     * Render one line of dynamic text, supporting baseline anchoring, horizontal
     * alignment and shrink-to-fit (never stretch) inside `max_width`.
     *
     * @return float Final font size in points.
     */
    protected function renderFittedText(Fpdi $pdf, array $config, string $text): float
    {
        $font = $config['font'] ?? 'Arial';
        $style = $config['style'] ?? '';
        $color = $config['color'] ?? [0, 0, 0];
        $x = (float) ($config['x'] ?? 10);
        $w = (float) ($config['w'] ?? 0);
        $align = strtoupper((string) ($config['align'] ?? 'L'));

        if (! empty($config['uppercase'])) {
            $text = mb_strtoupper($text, 'UTF-8');
        }

        $text = $this->encodeForFont($text);

        $size = (float) ($config['size'] ?? 12);
        $minSize = (float) ($config['min_size'] ?? 6);
        $maxWidth = (float) ($config['max_width'] ?? 0);

        $this->ensureFontRegistered($pdf, $config);
        $pdf->SetFont($font, $style, $size);
        $pdf->SetTextColor((int) $color[0], (int) $color[1], (int) $color[2]);

        if ($maxWidth > 0) {
            while ($size > $minSize && $pdf->GetStringWidth($text) > $maxWidth) {
                $size = max($minSize, $size - 0.25);
                $pdf->SetFont($font, $style, $size);
            }
        }

        $textWidth = $pdf->GetStringWidth($text);

        if ($align === 'C') {
            $textX = $x + max(0, ($w - $textWidth) / 2);
        } elseif ($align === 'R') {
            $textX = $x + max(0, $w - $textWidth);
        } else {
            $textX = $x;
        }

        if (isset($config['baseline_y'])) {
            $pdf->Text($textX, (float) $config['baseline_y'], $text);
        } else {
            $h = (float) ($config['h'] ?? 10);
            $pdf->SetXY($textX, (float) ($config['y'] ?? 10));
            $pdf->Cell($w > 0 ? $w : $textWidth, $h, $text, 0, 0, 'L');
        }

        return $size;
    }

    protected function renderField(Fpdi $pdf, array $config, string $text): void
    {
        $font = $config['font'] ?? 'Arial';
        $style = $config['style'] ?? '';
        $size = $config['size'] ?? 12;
        $color = $config['color'] ?? [0, 0, 0];
        $x = $config['x'] ?? 10;
        $y = $config['y'] ?? 10;
        $w = $config['w'] ?? 0;
        $h = $config['h'] ?? 10;
        $align = $config['align'] ?? 'L';

        $this->ensureFontRegistered($pdf, $config);
        $pdf->SetFont($font, $style, $size);
        $pdf->SetTextColor($color[0], $color[1], $color[2]);
        $pdf->SetXY($x, $y);
        $pdf->Cell($w, $h, $this->encodeForFont($text), 0, 0, $align);
    }

    /**
     * Resolve the certificate template for a given certificate.
     * If the certificate already has a template assigned, use it.
     * Otherwise, auto-select based on the course's default template or
     * by matching the course title to a template name.
     */
    protected function resolveCertificateTemplate(Certificate $certificate): ?CertificateTemplate
    {
        // If certificate already has a template, use it
        if ($certificate->certificate_template_id) {
            return $certificate->template;
        }

        // Try to get course's default template
        $course = $certificate->course;
        if ($course && $course->default_certificate_template_id) {
            $template = $course->defaultCertificateTemplate;
            if ($template && $template->is_active) {
                return $this->assignTemplateToCertificate($certificate, $template);
            }
        }

        // Try to match by course title to template name
        if ($course) {
            $template = $this->matchTemplateByCourseTitle($course);
            if ($template) {
                return $this->assignTemplateToCertificate($certificate, $template);
            }
        }

        // Fallback to TOD template (first active template)
        return CertificateTemplate::where('is_active', true)->first();
    }

    /**
     * Match a certificate template by course title.
     * Uses fuzzy matching between course title and template name.
     */
    protected function matchTemplateByCourseTitle(\App\Models\Course $course): ?CertificateTemplate
    {
        $courseTitle = strtolower($course->title);

        // Define keyword mappings
        $keywordMap = [
            'tod' => ['tod', 'training on demand'],
            'master-package-irrigation' => ['master package', 'irrigation'],
            'core-package-irrigation' => ['core package', 'irrigation'],
            'corona-render' => ['corona', 'render'],
            '3ds-max' => ['3ds', '3ds max', 'max'],
            'lumion' => ['lumion'],
            'sketchup' => ['sketchup', 'sketch up'],
            'realtime-landscaping' => ['realtime', 'real-time', 'real time'],
            'autocad' => ['autocad', 'auto cad', 'autocad'],
            'manual-landscape' => ['manual landscape', 'landscape design'],
        ];

        foreach ($keywordMap as $templateKeyword => $keywords) {
            foreach ($keywords as $keyword) {
                if (str_contains($courseTitle, $keyword)) {
                    $template = CertificateTemplate::where('is_active', true)
                        ->where('name', 'like', "%{$templateKeyword}%")
                        ->first();
                    if ($template) {
                        return $template;
                    }
                }
            }
        }

        return null;
    }

    /**
     * Assign a template to a certificate and save.
     */
    protected function assignTemplateToCertificate(Certificate $certificate, CertificateTemplate $template): CertificateTemplate
    {
        $certificate->update([
            'certificate_template_id' => $template->id,
            'template_version' => $template->version,
            'template_name_snapshot' => $template->name,
            'template_layout_snapshot' => $template->layout_config,
        ]);

        return $template;
    }

    public function defaultLayoutConfig(): array
    {
        return [
            'student_name_english' => [
                'x' => 20,
                'y' => 85,
                'w' => 257,
                'h' => 12,
                'font' => 'Arial',
                'style' => 'B',
                'size' => 20,
                'color' => [15, 23, 42],
                'align' => 'C',
            ],
            'course_title' => [
                'x' => 20,
                'y' => 115,
                'w' => 257,
                'h' => 10,
                'font' => 'Arial',
                'style' => 'B',
                'size' => 16,
                'color' => [30, 41, 59],
                'align' => 'C',
            ],
            'round_title' => [
                'x' => 20,
                'y' => 128,
                'w' => 257,
                'h' => 8,
                'font' => 'Arial',
                'style' => '',
                'size' => 12,
                'color' => [71, 85, 105],
                'align' => 'C',
            ],
            'certificate_number' => [
                'x' => 20,
                'y' => 165,
                'w' => 100,
                'h' => 8,
                'font' => 'Arial',
                'style' => '',
                'size' => 11,
                'color' => [100, 116, 139],
                'align' => 'L',
            ],
            'issue_date' => [
                'x' => 20,
                'y' => 175,
                'w' => 100,
                'h' => 8,
                'font' => 'Arial',
                'style' => '',
                'size' => 11,
                'color' => [100, 116, 139],
                'align' => 'L',
            ],
            'qr_code' => [
                'x' => 235,
                'y' => 145,
                'size' => 35,
            ],
        ];
    }
}
