<?php

namespace App\Http\Controllers\Api\V1\Student;

use App\Http\Requests\V1\SubmitEnglishNameRequest;
use App\Http\Requests\V1\SubmitHistoricalClaimRequest;
use App\Http\Resources\V1\CertificateResource;
use App\Models\Certificate;
use App\Services\CertificateDownloadService;
use App\Services\CertificateIssuanceService;
use Exception;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Routing\Controller;
use Illuminate\Support\Facades\Gate;
use Illuminate\Validation\ValidationException;
use Symfony\Component\HttpFoundation\Response;

class StudentCertificateController extends Controller
{
    public function __construct(
        protected CertificateIssuanceService $issuanceService,
        protected CertificateDownloadService $downloadService
    ) {}

    /**
     * List all active, owned certificates in student's My Certificates area.
     */
    public function index(Request $request): AnonymousResourceCollection
    {
        $certificates = Certificate::where('user_id', $request->user()->id)
            ->where('is_active', true)
            ->with(['course', 'round', 'downloadGrants'])
            ->latest('issue_date')
            ->get();

        return CertificateResource::collection($certificates);
    }

    /**
     * Show certificate details.
     */
    public function show(Certificate $certificate): CertificateResource
    {
        Gate::authorize('view', $certificate);

        return new CertificateResource($certificate->load(['course', 'round', 'downloadGrants']));
    }

    /**
     * Student provides their official English name on first certificate request.
     */
    public function submitEnglishName(SubmitEnglishNameRequest $request): JsonResponse
    {
        try {
            $this->issuanceService->submitOfficialEnglishName(
                $request->user(),
                $request->validated('official_english_name')
            );

            return response()->json([
                'message' => 'Official English name has been submitted and locked successfully.',
                'data' => [
                    'official_english_name' => $request->user()->fresh()->official_english_name,
                    'is_english_name_locked' => true,
                ],
            ], 200);
        } catch (ValidationException $e) {
            return response()->json([
                'message' => $e->getMessage(),
                'errors' => $e->errors(),
            ], 422);
        } catch (Exception $e) {
            return response()->json(['message' => $e->getMessage()], 422);
        }
    }

    /**
     * Submit an ownership claim for an unclaimed historical certificate.
     */
    public function submitClaim(SubmitHistoricalClaimRequest $request, Certificate $certificate): JsonResponse
    {
        try {
            $claimed = $this->issuanceService->submitHistoricalClaim(
                $request->user(),
                $certificate,
                $request->validated('claim_notes')
            );

            return (new CertificateResource($claimed))->response()->setStatusCode(200);
        } catch (ValidationException $e) {
            return response()->json([
                'message' => $e->getMessage(),
                'errors' => $e->errors(),
            ], 422);
        } catch (Exception $e) {
            return response()->json(['message' => $e->getMessage()], 422);
        }
    }

    /**
     * Request a download URL for a certificate.
     * Enforces mandatory course evaluation before first download consumption.
     */
    public function requestDownload(Request $request, Certificate $certificate): JsonResponse
    {
        Gate::authorize('view', $certificate);

        try {
            $result = $this->downloadService->generateDownloadUrl($request->user(), $certificate);

            return response()->json([
                'message' => 'Certificate download entitlement verified.',
                'data' => $result,
            ], 200);
        } catch (ValidationException $e) {
            return response()->json([
                'message' => $e->getMessage(),
                'errors' => $e->errors(),
            ], 422);
        } catch (Exception $e) {
            return response()->json(['message' => $e->getMessage()], 422);
        }
    }

    /**
     * Stream or download the certificate PDF using the short-lived download token.
     */
    public function download(Request $request, string $certificateUuid): Response
    {
        $token = $request->query('token');
        if (empty($token)) {
            abort(403, 'Download token is required.');
        }

        return $this->downloadService->streamPdf($certificateUuid, $token, $request);
    }
}
