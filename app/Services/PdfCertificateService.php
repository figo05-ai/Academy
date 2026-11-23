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
        $storageDisk = $certificate->pdf_storage_disk ?? config('academy.certificates.default_storage_disk', 'contabo_s3');
        $template = $certificate->template;
        $layout = $certificate->template_layout_snapshot ?? $template?->layout_config ?? $this->defaultLayoutConfig();

        $pdf = new Fpdi();

        $templateContent = null;
        if ($template && $template->uploaded_template_path) {
            $templateDisk = Storage::disk($template->storage_disk);
            if ($templateDisk->exists($template->uploaded_template_path)) {
                $templateContent = $templateDisk->get($template->uploaded_template_path);
            }
        }

        if ($templateContent) {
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
        $this->renderField($pdf, $layout['student_name_english'] ?? [
            'x' => 20,
            'y' => 85,
            'w' => 257,
            'h' => 12,
            'font' => 'Arial',
            'style' => 'B',
            'size' => 20,
            'color' => [15, 23, 42],
            'align' => 'C',
        ], $certificate->student_name_english);

        // 2. Overlay Course Title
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
        ], $certificate->course_title);

        // 2b. Overlay Round Title (e.g. Round 01)
        if (! empty($certificate->round_title)) {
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
            ], $certificate->round_title);
        }

        // 3. Overlay Certificate Serial Number
        $this->renderField($pdf, $layout['certificate_number'] ?? [
            'x' => 20,
            'y' => 165,
            'w' => 100,
            'h' => 8,
            'font' => 'Arial',
            'style' => '',
            'size' => 11,
            'color' => [100, 116, 139],
            'align' => 'L',
        ], 'Serial: ' . $certificate->certificate_number);

        // 4. Overlay Issue Date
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

        // 5. Generate and Overlay QR Code
        $qrConfig = $layout['qr_code'] ?? [
            'x' => 235,
            'y' => 145,
            'size' => 35,
        ];

        $publicBaseUrl = config('academy.certificates.public_verify_base_url');
        if (! empty($publicBaseUrl)) {
            $verificationUrl = rtrim($publicBaseUrl, '/') . '/' . $certificate->uuid;
        } elseif (app()->environment('production')) {
            $frontendUrl = rtrim(config('app.url', 'https://academy.landscape.eg'), '/');
            if (! str_starts_with($frontendUrl, 'https://')) {
                $frontendUrl = preg_replace('/^http:\/\//', 'https://', $frontendUrl);
            }
            $verificationUrl = "{$frontendUrl}/certificates/verify/{$certificate->uuid}";
        } else {
            $verificationUrl = url("/api/v1/certificates/verify/{$certificate->uuid}");
        }
        $qrPngString = $this->generateQrCodePng($verificationUrl);

        $tmpQrFile = tempnam(sys_get_temp_dir(), 'cert_qr_') . '.png';
        file_put_contents($tmpQrFile, $qrPngString);

        try {
            $pdf->Image($tmpQrFile, $qrConfig['x'], $qrConfig['y'], $qrConfig['size'], $qrConfig['size'], 'PNG');
        } finally {
            if (file_exists($tmpQrFile)) {
                unlink($tmpQrFile);
            }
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

        $pdf->SetFont($font, $style, $size);
        $pdf->SetTextColor($color[0], $color[1], $color[2]);
        $pdf->SetXY($x, $y);
        $pdf->Cell($w, $h, $text, 0, 0, $align);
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
