<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Requests\V1\ExtendSubmissionDeadlineRequest;
use App\Http\Requests\V1\ReviewProjectRequest;
use App\Http\Resources\V1\StudentProjectSubmissionResource;
use App\Models\Round;
use App\Models\StudentProjectSubmission;
use App\Models\User;
use App\Services\ProjectSubmissionService;
use Carbon\Carbon;
use Exception;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Routing\Controller;
use Illuminate\Support\Facades\Gate;
use Illuminate\Validation\ValidationException;

class ProjectReviewController extends Controller
{
    public function __construct(
        protected ProjectSubmissionService $submissionService
    ) {}

    /**
     * List all student project submissions for a round.
     */
    public function index(Request $request, Round $round): AnonymousResourceCollection
    {
        if (! $request->user()->canManageCourse($round->course_id)) {
            abort(403, 'Unauthorized access to course submissions.');
        }

        $query = $round->projectSubmissions()
            ->with(['user', 'latestRevision.files', 'extendedByAdmin'])
            ->latest();

        if ($request->filled('status') && $request->query('status') !== 'all') {
            $query->where('status', $request->query('status'));
        }

        $submissions = $query->get();

        return StudentProjectSubmissionResource::collection($submissions);
    }

    /**
     * Show full submission details including all revisions and review logs.
     */
    public function show(StudentProjectSubmission $submission): StudentProjectSubmissionResource
    {
        Gate::authorize('view', $submission);

        return new StudentProjectSubmissionResource(
            $submission->load(['latestRevision.files', 'revisions.files', 'revisions.reviewLogs.admin', 'round.course', 'user', 'extendedByAdmin'])
        );
    }

    /**
     * Review a project submission (approve and publish, approve only, or reject).
     */
    public function review(ReviewProjectRequest $request, StudentProjectSubmission $submission): JsonResponse
    {
        Gate::authorize('review', $submission);

        try {
            $reviewed = $this->submissionService->reviewSubmission(
                $request->user(),
                $submission,
                $request->validated()
            );

            return (new StudentProjectSubmissionResource(
                $reviewed->load(['latestRevision.files', 'revisions.files', 'revisions.reviewLogs.admin', 'round.course', 'user'])
            ))->response()->setStatusCode(200);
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
     * Grant an individual deadline extension for a student submission.
     */
    public function extend(ExtendSubmissionDeadlineRequest $request, StudentProjectSubmission $submission): JsonResponse
    {
        Gate::authorize('extend', $submission);

        try {
            $extendedDeadline = Carbon::parse(
                $request->validated('extended_deadline_at'),
                ProjectSubmissionService::BUSINESS_TIMEZONE
            );

            $extended = $this->submissionService->grantIndividualExtension(
                $request->user(),
                $submission,
                $extendedDeadline,
                $request->validated('extension_reason')
            );

            return (new StudentProjectSubmissionResource(
                $extended->load(['round.course', 'user', 'extendedByAdmin'])
            ))->response()->setStatusCode(200);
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
     * Reopen an approved/rejected submission for resubmission.
     */
    public function reopen(Request $request, StudentProjectSubmission $submission): JsonResponse
    {
        Gate::authorize('reopen', $submission);

        try {
            $reopened = $this->submissionService->reopenSubmission(
                $request->user(),
                $submission,
                $request->input('reason')
            );

            return (new StudentProjectSubmissionResource(
                $reopened->load(['latestRevision.files', 'round.course', 'user'])
            ))->response()->setStatusCode(200);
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
     * Grant an individual deadline extension for an enrolled student by student UUID in a round.
     */
    public function extendStudent(ExtendSubmissionDeadlineRequest $request, Round $round): JsonResponse
    {
        if (! $request->user()->canManageCourse($round->course_id)) {
            abort(403, 'Unauthorized access to course submissions.');
        }

        $studentUuid = $request->input('student_uuid');
        if (! $studentUuid) {
            return response()->json([
                'message' => 'student_uuid is required to extend a student deadline.',
            ], 422);
        }

        $student = User::findByUuid($studentUuid)->firstOrFail();

        try {
            $extendedDeadline = Carbon::parse(
                $request->validated('extended_deadline_at'),
                ProjectSubmissionService::BUSINESS_TIMEZONE
            );

            $enrollment = $this->submissionService->grantExtensionForStudent(
                $request->user(),
                $round,
                $student,
                $extendedDeadline,
                $request->validated('extension_reason')
            );

            return response()->json([
                'message' => 'Individual deadline extension granted successfully.',
                'data' => [
                    'enrollment_uuid' => $enrollment->uuid,
                    'student' => [
                        'uuid' => $student->uuid,
                        'name' => $student->name,
                    ],
                    'round' => [
                        'uuid' => $round->uuid,
                        'round_number' => $round->round_number,
                    ],
                    'individual_deadline_extension' => $enrollment->individual_deadline_extension?->toIso8601String(),
                    'extension_reason' => $enrollment->extension_reason,
                    'extended_by_admin' => [
                        'uuid' => $request->user()->uuid,
                        'name' => $request->user()->name,
                    ],
                ],
            ], 200);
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
     * Toggle gallery publication status (unpublish / publish).
     */
    public function togglePublication(Request $request, StudentProjectSubmission $submission): JsonResponse
    {
        Gate::authorize('review', $submission);

        $validated = $request->validate([
            'is_published' => 'required|boolean',
        ]);

        try {
            $updated = $this->submissionService->toggleGalleryPublication(
                $request->user(),
                $submission,
                (bool) $validated['is_published']
            );

            return response()->json([
                'success' => true,
                'message' => $updated->is_published_to_works
                    ? 'تم نشر المشروع في المعرض العام بنجاح.'
                    : 'تم إلغاء نشر المشروع من المعرض العام بنجاح.',
                'is_published_to_works' => (bool) $updated->is_published_to_works,
            ]);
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
