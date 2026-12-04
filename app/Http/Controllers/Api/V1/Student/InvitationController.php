<?php

namespace App\Http\Controllers\Api\V1\Student;

use App\Http\Resources\V1\RoundEnrollmentResource;
use App\Services\EnrollmentService;
use Exception;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Routing\Controller;
use Illuminate\Validation\ValidationException;

class InvitationController extends Controller
{
    public function __construct(
        protected EnrollmentService $enrollmentService
    ) {}

    /**
     * Inspect public invitation link details.
     */
    public function show(Request $request, string $token): JsonResponse
    {
        try {
            $info = $this->enrollmentService->getInvitationInfo($token, $request->user());

            return response()->json([
                'data' => $info,
            ], 200);
        } catch (ValidationException $e) {
            return response()->json([
                'message' => $e->getMessage(),
                'errors' => $e->errors(),
            ], 422);
        } catch (Exception $e) {
            $status = str_contains($e->getMessage(), 'exist') ? 404 : 422;

            return response()->json([
                'message' => $e->getMessage(),
            ], $status);
        }
    }

    /**
     * Authenticated student self-enrollment via invitation link token.
     */
    public function enroll(Request $request, string $token): JsonResponse
    {
        $user = $request->user();

        if (! $user) {
            return response()->json([
                'message' => 'Unauthenticated.',
            ], 401);
        }

        try {
            $enrollment = $this->enrollmentService->enrollViaLink($user, $token);
            $round = $enrollment->round;
            $isDraft = $round->isDraft();

            app(\App\Services\ConsentOutboxService::class)->recordConsent(
                $user,
                'round_enrollment_terms',
                [
                    'action' => 'invitation_enroll',
                    'round_id' => $enrollment->round_id,
                    'round_uuid' => $round->uuid,
                    'enrollment_id' => $enrollment->id,
                ],
                $request->ip(),
                $request->userAgent()
            );

            return response()->json([
                'message' => 'Enrolled successfully.',
                'enrollment' => new RoundEnrollmentResource($enrollment->load(['round', 'user'])),
                'is_waiting_notice' => $isDraft,
                'notice' => $isDraft ? 'هذا الفوج قيد الإعداد (مسودة). يمكنك التسجيل الآن لحجز مقعدك، وستتاح المواد والدروس فور تفعيل الفوج رسمياً.' : null,
            ], 200);
        } catch (ValidationException $e) {
            return response()->json([
                'message' => $e->getMessage(),
                'errors' => $e->errors(),
            ], 422);
        } catch (Exception $e) {
            $status = str_contains($e->getMessage(), 'exist') ? 404 : 422;

            return response()->json([
                'message' => $e->getMessage(),
            ], $status);
        }
    }
}
