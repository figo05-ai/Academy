<?php

namespace Tests\Feature;

use Endroid\QrCode\Color\Color;
use Endroid\QrCode\Encoding\Encoding;
use Endroid\QrCode\ErrorCorrectionLevel;
use Endroid\QrCode\Logo\Logo;
use Endroid\QrCode\QrCode;
use Endroid\QrCode\RoundBlockSizeMode;
use Endroid\QrCode\Writer\PngWriter;
use Endroid\QrCode\Writer\SvgWriter;
use Tests\TestCase;

class QrCodeIntegrationTest extends TestCase
{
    private string $verificationUrl = 'https://academy.the-technical-office-for-landscaping-works.com/verify/f47ac10b-58cc-4372-a567-0e02b2c3d479';

    /**
     * Flatten the generated PNG onto a white canvas before decoding. Endroid
     * may emit an alpha channel; GD builds on CI can interpret that differently
     * from the local build and make the decoder return false.
     */
    private function writeFlattenedPng(string $blob, string $prefix): string
    {
        $source = imagecreatefromstring($blob);
        $this->assertNotFalse($source, 'Generated QR PNG must be readable by GD');

        $width = imagesx($source);
        $height = imagesy($source);
        $canvas = imagecreatetruecolor($width, $height);
        $white = imagecolorallocate($canvas, 255, 255, 255);
        imagefill($canvas, 0, 0, $white);
        imagealphablending($canvas, true);
        imagecopy($canvas, $source, 0, 0, 0, 0, $width, $height);

        $path = tempnam(sys_get_temp_dir(), $prefix) . '.png';
        imagepng($canvas, $path);

        imagedestroy($canvas);
        imagedestroy($source);

        return $path;
    }

    private function decodeQrFromPath(string $path): string
    {
        $script = 'import sys; from pyzbar.pyzbar import decode; from PIL import Image; print(decode(Image.open(sys.argv[1]))[0].data.decode())';
        $command = 'python3 -c ' . escapeshellarg($script) . ' ' . escapeshellarg($path) . ' 2>/dev/null';
        $decoded = shell_exec($command);

        $this->assertIsString($decoded, 'QR decoder must return a value');

        return trim($decoded);
    }

    /**
     * Test generating SVG QR Code for certificate embedding.
     */
    public function test_svg_qr_code_generation(): void
    {
        $qrCode = new QrCode(
            data: $this->verificationUrl,
            encoding: new Encoding('UTF-8'),
            errorCorrectionLevel: ErrorCorrectionLevel::High,
            size: 300,
            margin: 10,
            roundBlockSizeMode: RoundBlockSizeMode::Margin,
            foregroundColor: new Color(0, 0, 0),
            backgroundColor: new Color(255, 255, 255)
        );

        $writer = new SvgWriter();
        $result = $writer->write($qrCode);
        $svgContent = $result->getString();

        $this->assertNotEmpty($svgContent);
        $this->assertStringContainsString('<svg', $svgContent);
        $this->assertStringContainsString('</svg>', $svgContent);
        $this->assertSame('image/svg+xml', $result->getMimeType());
    }

    /**
     * Test generating and decoding PNG QR Code.
     */
    public function test_png_qr_code_generation_and_decoding(): void
    {
        $qrCode = new QrCode(
            data: $this->verificationUrl,
            encoding: new Encoding('UTF-8'),
            errorCorrectionLevel: ErrorCorrectionLevel::High,
            size: 400,
            margin: 10,
            roundBlockSizeMode: RoundBlockSizeMode::Margin,
            foregroundColor: new Color(0, 0, 0),
            backgroundColor: new Color(255, 255, 255)
        );

        $writer = new PngWriter();
        $result = $writer->write($qrCode);
        $pngContent = $result->getString();

        $this->assertNotEmpty($pngContent);
        $this->assertStringStartsWith("\x89PNG\r\n\x1a\n", $pngContent);
        $this->assertSame('image/png', $result->getMimeType());

        // Decode the generated PNG from a flattened file path. The blob and
        // alpha-channel paths behave differently across GD builds in CI.
        $tmpPng = $this->writeFlattenedPng($pngContent, 'academy_qr_');

        try {
            $decodedText = $this->decodeQrFromPath($tmpPng);
        } finally {
            @unlink($tmpPng);
        }

        $this->assertSame($this->verificationUrl, $decodedText);
    }

    /**
     * Test generating and decoding QR Code with Academy Logo overlay.
     */
    public function test_qr_code_with_academy_logo_decoding(): void
    {
        $logoPath = public_path('images/fav-icon.png');
        $this->assertFileExists($logoPath, 'Academy favicon/logo must exist');

        $qrCode = new QrCode(
            data: $this->verificationUrl,
            encoding: new Encoding('UTF-8'),
            errorCorrectionLevel: ErrorCorrectionLevel::High,
            size: 400,
            margin: 10,
            roundBlockSizeMode: RoundBlockSizeMode::Margin,
            foregroundColor: new Color(0, 0, 0),
            backgroundColor: new Color(255, 255, 255)
        );

        $logo = new Logo(
            path: $logoPath,
            resizeToWidth: 60,
            punchoutBackground: true
        );

        $writer = new PngWriter();
        $result = $writer->write($qrCode, $logo);
        $pngWithLogo = $result->getString();

        $this->assertNotEmpty($pngWithLogo);

        // Decode QR code with embedded logo from a flattened file path,
        // matching the PDF-rendered decoding path used in the regression suite.
        $tmpLogoPng = $this->writeFlattenedPng($pngWithLogo, 'academy_qr_logo_');

        try {
            $decodedText = $this->decodeQrFromPath($tmpLogoPng);
        } finally {
            @unlink($tmpLogoPng);
        }

        $this->assertSame($this->verificationUrl, $decodedText);
    }
}
