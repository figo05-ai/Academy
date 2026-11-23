<?php

namespace App\Http\Controllers\Api\V1\Student;

use App\Http\Requests\V1\SubmitProjectRequest;
use App\Http\Resources\V1\StudentProjectSubmissionResource;
use App\Models\Round;
use App\Models\RoundEnrollment;
use App\Models\StudentProjectSubmission;
use App\Services\ProjectSubmissionService;
use Exception;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Routing\Controller;
use Illuminate\Support\Facades\Gate;
use Illuminate\Validation\ValidationException;

class ProjectSubmissionController extends Controller
{
    public function __construct(
        protected ProjectSubmissionService $submissionService
    ) {}

    /**
     * View project requirements and current submission for a round.
     */
    public function showByRound(Request $request, Round $round): JsonResponse
    {
        $user = $request->user();

        // 1. Verify enrollment exists
        $enrollment = RoundEnrollment::where('round_id', $round->id)
            ->where('user_id', $user->id)
            ->first();

        if (! $enrollment) {
            return response()->json([
                'message' => 'أنت غير مسجل في هذه الدورة التدريبية.',
            ], 403);
        }

        $projectReq = $round->projectRequirement;
        $submission = StudentProjectSubmission::where('round_id', $round->id)
            ->where('user_id', $user->id)
            ->with(['latestRevision.files', 'latestRevision.reviewLogs.admin', 'revisions.files', 'revisions.reviewLogs.admin', 'round.course', 'user', 'extendedByAdmin'])
            ->first();

        $allowsSubmission = $round->allowsProjectSubmissions($user);
        $canSubmit = $enrollment->isActive()
            && ! $round->isArchived()
            && ! $round->isDraft()
            && $round->is_project_required
            && $allowsSubmission
            && (! $submission || ($submission->canResubmit() && ! in_array($submission->status, ['submitted', 'resubmitted', 'under_review'])));

        return response()->json([
            'round' => [
                'uuid' => $round->uuid,
                'round_number' => $round->round_number,
                'title' => $round->title,
                'status' => $round->status,
                'start_date' => $round->start_date?->toIso8601String(),
                'end_date' => $round->end_date?->toIso8601String(),
                'is_project_required' => (bool) $round->is_project_required,
                'allows_submissions' => $allowsSubmission,
                'course' => [
                    'uuid' => $round->course?->uuid,
                    'title' => $round->course?->title,
                ],
            ],
            'requirement' => $projectReq ? [
                'title' => $projectReq->title,
                'description' => $projectReq->description,
                'required_images_count' => $projectReq->required_images_count,
                'max_optional_images_count' => $projectReq->max_optional_images_count,
                'max_resubmissions' => $projectReq->max_resubmissions,
                'submissions_close_at' => $projectReq->submissions_close_at?->toIso8601String(),
                'grace_period_ends_at' => $projectReq->grace_period_ends_at?->toIso8601String(),
                'is_grace_period_active' => $projectReq->grace_period_ends_at ? now()->lt($projectReq->grace_period_ends_at) : false,
            ] : null,
            'enrollment' => [
                'status' => $enrollment->status,
                'individual_deadline_extension' => $enrollment->individual_deadline_extension?->toIso8601String(),
                'extension_reason' => $enrollment->extension_reason,
            ],
            'submission' => $submission ? new StudentProjectSubmissionResource($submission) : null,
            'can_submit' => $canSubmit,
        ]);
    }

    /**
     * Submit or resubmit a graduation project.
     */
    public function store(SubmitProjectRequest $request, Round $round): JsonResponse
    {
        try {
            $submission = $this->submissionService->submitProject(
                $request->user(),
                $round,
                $request->validated(),
                $request->file('images')
            );

            return (new StudentProjectSubmissionResource(
                $submission->load(['latestRevision.files', 'round.course', 'user'])
            ))->response()->setStatusCode(201);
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
     * View project submission details and revision history.
     */
    public function show(Request $request, StudentProjectSubmission $submission): StudentProjectSubmissionResource
    {
        Gate::authorize('view', $submission);

        return new StudentProjectSubmissionResource(
            $submission->load(['latestRevision.files', 'revisions.files', 'revisions.reviewLogs.admin', 'round.course', 'user', 'extendedByAdmin'])
        );
    }
}
