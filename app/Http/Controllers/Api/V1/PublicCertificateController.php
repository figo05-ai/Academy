<?php

namespace App\Http\Controllers\Api\V1;

use App\Services\CertificateDownloadService;
use Illuminate\Http\JsonResponse;
use Illuminate\Routing\Controller;

class PublicCertificateController extends Controller
{
    public function __construct(
        protected CertificateDownloadService $downloadService
    ) {}

    /**
     * Public QR verification endpoint.
     * Accessible by anyone with the certificate UUID.
     * Missing or deactivated certificates return exactly: "No Valid Certificate Found".
     */
    public function verify(string $uuid): JsonResponse
    {
        $verification = $this->downloadService->getPublicVerification($uuid);

        return response()->json([
            'message' => 'Valid Certificate Verified',
            'data' => $verification,
        ], 200);
    }
}
