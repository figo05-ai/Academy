<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Requests\V1\VerifyCertificateByNumberRequest;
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

    /**
     * Public lookup by printed certificate number (e.g. LTO-2026-000269).
     * No authentication required: anyone holding the number or scanning the QR
     * can confirm validity. Only public certificate fields are returned.
     */
    public function verifyByNumber(VerifyCertificateByNumberRequest $request): JsonResponse
    {
        $result = $this->downloadService->getPublicVerificationByNumber(
            (string) $request->validated('certificate_number')
        );

        if ($result === null) {
            return response()->json([
                'message' => 'لم يتم العثور على شهادة مطابقة لهذا الرقم. يرجى التأكد من رقم الشهادة والمحاولة مرة أخرى.',
            ], 404);
        }

        if (($result['status'] ?? null) === 'inactive') {
            return response()->json([
                'message' => 'هذه الشهادة غير مفعّلة حاليًا، ولا يمكن اعتمادها كشهادة سارية.',
                'data' => $result,
            ], 200);
        }

        return response()->json([
            'message' => 'تم التحقق من صحة الشهادة بنجاح.',
            'data' => $result,
        ], 200);
    }
}
