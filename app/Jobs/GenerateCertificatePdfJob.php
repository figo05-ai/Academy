<?php

namespace App\Jobs;

use App\Models\Certificate;
use App\Services\PdfCertificateService;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Bus\Dispatchable;
use Illuminate\Queue\InteractsWithQueue;
use Illuminate\Queue\SerializesModels;
use Illuminate\Support\Facades\Log;

class GenerateCertificatePdfJob implements ShouldQueue
{
    use Dispatchable, InteractsWithQueue, Queueable, SerializesModels;

    public int $tries = 3;
    public int $backoff = 5;
    public int $timeout = 60;

    public function __construct(
        public Certificate $certificate,
        public bool $forceRegenerate = false
    ) {}

    public function failed(\Throwable $exception): void
    {
        Log::critical("GenerateCertificatePdfJob permanently failed for Certificate [{$this->certificate->uuid}]: " . $exception->getMessage(), [
            'certificate_id' => $this->certificate->id,
            'certificate_number' => $this->certificate->certificate_number,
            'exception' => $exception->getTraceAsString(),
        ]);
    }

    public function handle(PdfCertificateService $pdfService): void
    {
        // Idempotency: avoid redundant regeneration unless forceRegenerate is true
        if (! $this->forceRegenerate && $this->certificate->pdf_storage_path && $this->certificate->pdf_generated_at) {
            Log::info("Certificate [{$this->certificate->uuid}] PDF already generated, skipping.");
            return;
        }

        try {
            $result = $pdfService->generateCertificatePdf($this->certificate);

            $this->certificate->update([
                'pdf_storage_disk' => $result['storage_disk'],
                'pdf_storage_path' => $result['storage_path'],
                'pdf_file_hash' => $result['file_hash'],
                'pdf_generated_at' => $result['generated_at'],
            ]);

            // Update CertificateRequest status if linked
            if ($this->certificate->certificateRequest && $this->certificate->certificateRequest->status !== 'issued') {
                $this->certificate->certificateRequest->update(['status' => 'issued']);
            }

            Log::info("Certificate [{$this->certificate->uuid}] PDF successfully generated and stored.");
        } catch (\Throwable $e) {
            Log::error("Failed to generate PDF for Certificate [{$this->certificate->uuid}]: " . $e->getMessage());
            throw $e;
        }
    }
}
