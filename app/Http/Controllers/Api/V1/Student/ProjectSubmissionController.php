<?php

namespace App\Http\Controllers\Api\V1\Student;

use App\Http\Requests\V1\SubmitProjectRequest;
use App\Http\Resources\V1\StudentProjectSubmissionResource;
use App\Models\Round;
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
