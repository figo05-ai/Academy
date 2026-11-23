<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Requests\V1\CancelEnrollmentRequest;
use App\Http\Requests\V1\ManualEnrollmentRequest;
use App\Http\Resources\V1\RoundEnrollmentResource;
use App\Models\Round;
use App\Models\RoundEnrollment;
use App\Models\User;
use App\Services\EnrollmentService;
use Exception;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Routing\Controller;
use Illuminate\Support\Facades\Gate;
use Illuminate\Validation\ValidationException;

class RoundEnrollmentController extends Controller
{
    public function __construct(
        protected EnrollmentService $enrollmentService
    ) {}

    /**
     * List all enrollments for a round.
     */
    public function index(Round $round): AnonymousResourceCollection
    {
        Gate::authorize('viewAny', [RoundEnrollment::class, $round]);

        $enrollments = $round->enrollments()
            ->with(['user', 'round', 'enrolledByAdmin', 'cancelledByAdmin', 'invitationLink'])
            ->latest()
            ->get();

        return RoundEnrollmentResource::collection($enrollments);
    }

    /**
     * Enroll a student manually by an administrator.
     */
    public function store(ManualEnrollmentRequest $request, Round $round): JsonResponse
    {
        Gate::authorize('create', [RoundEnrollment::class, $round]);

        $student = User::findByUuid($request->validated('user_uuid'))->firstOrFail();

        try {
            $enrollment = $this->enrollmentService->enrollManually(
                $request->user(),
                $round,
                $student
            );

            return (new RoundEnrollmentResource($enrollment->load(['user', 'round', 'enrolledByAdmin'])))
                ->response()
                ->setStatusCode(201);
        } catch (ValidationException $e) {
            return response()->json([
                'message' => $e->getMessage(),
                'errors' => $e->errors(),
            ], 422);
        } catch (Exception $e) {
            return response()->json([
                'message' => $e->getMessage(),
            ], 422);
        }
    }

    /**
     * Cancel an active enrollment.
     */
    public function cancel(CancelEnrollmentRequest $request, RoundEnrollment $enrollment): JsonResponse
    {
        Gate::authorize('cancel', $enrollment);

        try {
            $cancelled = $this->enrollmentService->cancelEnrollment(
                $request->user(),
                $enrollment,
                $request->validated('cancellation_reason')
            );

            return (new RoundEnrollmentResource($cancelled->load(['user', 'round', 'cancelledByAdmin'])))
                ->response()
                ->setStatusCode(200);
        } catch (ValidationException $e) {
            return response()->json([
                'message' => $e->getMessage(),
                'errors' => $e->errors(),
            ], 422);
        } catch (Exception $e) {
            return response()->json([
                'message' => $e->getMessage(),
            ], 422);
        }
    }

    /**
     * Reactivate a cancelled enrollment.
     */
    public function reactivate(Request $request, RoundEnrollment $enrollment): JsonResponse
    {
        Gate::authorize('reactivate', $enrollment);

        try {
            $reactivated = $this->enrollmentService->reactivateEnrollment(
                $request->user(),
                $enrollment
            );

            return (new RoundEnrollmentResource($reactivated->load(['user', 'round'])))
                ->response()
                ->setStatusCode(200);
        } catch (ValidationException $e) {
            return response()->json([
                'message' => $e->getMessage(),
                'errors' => $e->errors(),
            ], 422);
        } catch (Exception $e) {
            return response()->json([
                'message' => $e->getMessage(),
            ], 422);
        }
    }
}
