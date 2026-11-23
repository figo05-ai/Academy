<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Requests\V1\AssignCourseAdminRequest;
use App\Http\Requests\V1\ReopenRoundRequest;
use App\Http\Requests\V1\StoreRoundRequest;
use App\Http\Requests\V1\UpdateRoundRequest;
use App\Http\Resources\V1\RoundResource;
use App\Models\Course;
use App\Models\Round;
use App\Models\User;
use App\Services\RoundService;
use Carbon\Carbon;
use Exception;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Routing\Controller;
use Illuminate\Support\Facades\Gate;
use Illuminate\Validation\ValidationException;

class RoundController extends Controller
{
    public function __construct(
        protected RoundService $roundService
    ) {}

    /**
     * List all rounds for a specific course.
     */
    public function index(Course $course): AnonymousResourceCollection
    {
        Gate::authorize('viewAny', [Round::class, $course]);

        $rounds = $course->rounds()
            ->with(['projectRequirement', 'course'])
            ->orderBy('round_number')
            ->get();

        return RoundResource::collection($rounds);
    }

    /**
     * Create a new round for a specific course.
     */
    public function store(StoreRoundRequest $request, Course $course): JsonResponse
    {
        Gate::authorize('create', [Round::class, $course]);

        try {
            $round = $this->roundService->createRound(
                $request->user(),
                $course,
                $request->validated()
            );

            return (new RoundResource($round->load(['projectRequirement', 'course'])))
                ->response()
                ->setStatusCode(201);
        } catch (Exception $e) {
            return response()->json([
                'message' => $e->getMessage(),
            ], 422);
        }
    }

    /**
     * Show a specific round by UUID.
     */
    public function show(Round $round): RoundResource
    {
        Gate::authorize('view', $round);

        return new RoundResource($round->load(['projectRequirement', 'course']));
    }

    /**
     * Update an existing round.
     */
    public function update(UpdateRoundRequest $request, Round $round): JsonResponse
    {
        Gate::authorize('update', $round);

        try {
            $updated = $this->roundService->updateRound(
                $request->user(),
                $round,
                $request->validated()
            );

            return (new RoundResource($updated->load(['projectRequirement', 'course'])))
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
     * Delete an empty draft round.
     */
    public function destroy(Request $request, Round $round): JsonResponse
    {
        Gate::authorize('delete', $round);

        try {
            $this->roundService->deleteDraftRound($request->user(), $round);

            return response()->json([
                'message' => 'Round deleted successfully.',
            ], 200);
        } catch (Exception $e) {
            return response()->json([
                'message' => $e->getMessage(),
            ], 422);
        }
    }

    /**
     * Activate a round manually.
     */
    public function activate(Request $request, Round $round): JsonResponse
    {
        Gate::authorize('activate', $round);

        try {
            $activated = $this->roundService->activateRound($request->user(), $round);

            return (new RoundResource($activated->load(['projectRequirement', 'course'])))
                ->response()
                ->setStatusCode(200);
        } catch (Exception $e) {
            return response()->json([
                'message' => $e->getMessage(),
            ], 422);
        }
    }

    /**
     * Close a round early.
     */
    public function close(Request $request, Round $round): JsonResponse
    {
        Gate::authorize('close', $round);

        try {
            $closed = $this->roundService->closeRound($request->user(), $round);

            return (new RoundResource($closed->load(['projectRequirement', 'course'])))
                ->response()
                ->setStatusCode(200);
        } catch (Exception $e) {
            return response()->json([
                'message' => $e->getMessage(),
            ], 422);
        }
    }

    /**
     * Reopen a closed round with an extended end_date.
     */
    public function reopen(ReopenRoundRequest $request, Round $round): JsonResponse
    {
        Gate::authorize('reopen', $round);

        try {
            $newEndDate = Carbon::parse($request->validated('end_date'), RoundService::BUSINESS_TIMEZONE);
            $reopened = $this->roundService->reopenRound(
                $request->user(),
                $round,
                $newEndDate
            );

            return (new RoundResource($reopened->load(['projectRequirement', 'course'])))
                ->response()
                ->setStatusCode(200);
        } catch (Exception $e) {
            return response()->json([
                'message' => $e->getMessage(),
            ], 422);
        }
    }

    /**
     * Archive a closed round.
     */
    public function archive(Request $request, Round $round): JsonResponse
    {
        Gate::authorize('archive', $round);

        try {
            $archived = $this->roundService->archiveRound($request->user(), $round);

            return (new RoundResource($archived->load(['projectRequirement', 'course'])))
                ->response()
                ->setStatusCode(200);
        } catch (Exception $e) {
            return response()->json([
                'message' => $e->getMessage(),
            ], 422);
        }
    }

    /**
     * Restore an archived round to Closed status.
     */
    public function restore(Request $request, Round $round): JsonResponse
    {
        Gate::authorize('restore', $round);

        try {
            $restored = $this->roundService->restoreRound($request->user(), $round);

            return (new RoundResource($restored->load(['projectRequirement', 'course'])))
                ->response()
                ->setStatusCode(200);
        } catch (Exception $e) {
            return response()->json([
                'message' => $e->getMessage(),
            ], 422);
        }
    }

    /**
     * Assign a course administrator (Supervisor only).
     */
    public function assignAdmin(AssignCourseAdminRequest $request, Course $course): JsonResponse
    {
        Gate::authorize('assignAdmin', Round::class);

        $targetAdmin = User::findByUuid($request->validated('user_uuid'))->firstOrFail();

        try {
            $this->roundService->assignCourseAdmin($request->user(), $course, $targetAdmin);

            return response()->json([
                'message' => 'Admin assigned to course successfully.',
            ], 200);
        } catch (Exception $e) {
            return response()->json([
                'message' => $e->getMessage(),
            ], 422);
        }
    }

    /**
     * Remove a course administrator (Supervisor only).
     */
    public function removeAdmin(Request $request, Course $course, User $admin): JsonResponse
    {
        Gate::authorize('assignAdmin', Round::class);

        try {
            $this->roundService->removeCourseAdmin($request->user(), $course, $admin);

            return response()->json([
                'message' => 'Admin removed from course successfully.',
            ], 200);
        } catch (Exception $e) {
            return response()->json([
                'message' => $e->getMessage(),
            ], 422);
        }
    }
}
