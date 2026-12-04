<?php

namespace App\Http\Controllers\Api\V1\Student;

use App\Http\Resources\V1\CertificateResource;
use App\Services\CertificateEligibilityService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Routing\Controller;
use Illuminate\Validation\ValidationException;

class StudentCertificateEligibilityController extends Controller
{
    public function __construct(
        protected CertificateEligibilityService $eligibilityService
    ) {}

    /**
     * Certificate eligibility overview for the authenticated student.
     * Drives the navbar gate and the certificate claim page.
     */
    public function index(Request $request): JsonResponse
    {
        return response()->json([
            'data' => $this->eligibilityService->overviewFor($request->user()),
        ], 200, ['Cache-Control' => 'private, no-store']);
    }

    /**
     * Issue (or return) the student's certificate for one eligible course.
     * Idempotent: repeated calls never create a second certificate.
     */
    public function claim(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'course_uuid' => ['required', 'string', 'uuid'],
        ], [
            'course_uuid.required' => 'يرجى تحديد الدورة المطلوب استلام شهادتها.',
            'course_uuid.uuid' => 'معرّف الدورة غير صالح.',
        ]);

        try {
            $certificate = $this->eligibilityService->claim(
                $request->user(),
                $validated['course_uuid']
            );
        } catch (ValidationException $e) {
            return response()->json([
                'message' => $e->getMessage(),
                'errors' => $e->errors(),
            ], 422);
        }

        $created = $certificate->wasRecentlyCreated;

        return response()->json([
            'message' => $created
                ? 'تم إصدار شهادتك بنجاح، ويجري الآن تجهيز ملف PDF.'
                : 'شهادتك صادرة بالفعل، ويمكنك تحميلها من صفحة استلام الشهادة.',
            'data' => new CertificateResource(
                $certificate->load(['course', 'round', 'downloadGrants'])
            ),
        ], $created ? 201 : 200);
    }
}
