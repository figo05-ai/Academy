<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Requests\V1\CertificateExceptionRequest;
use App\Http\Requests\V1\ImportHistoricalCertificateRequest;
use App\Http\Requests\V1\ManualCertificateEligibilityRequest;
use App\Http\Requests\V1\ReopenCertificateDownloadRequest;
use App\Http\Requests\V1\ReviewHistoricalClaimRequest;
use App\Http\Resources\V1\CertificateRequestResource;
use App\Http\Resources\V1\CertificateResource;
use App\Jobs\GenerateCertificatePdfJob;
use App\Models\Certificate;
use App\Models\CertificateRequest;
use App\Models\Round;
use App\Models\RoundEnrollment;
use App\Models\User;
use App\Services\CertificateDownloadService;
use App\Services\CertificateIssuanceService;
use Carbon\Carbon;
use Exception;
use App\Models\AuditLog;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Routing\Controller;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;
use Illuminate\Validation\ValidationException;

class CertificateManagementController extends Controller
{
    public function __construct(
        protected CertificateIssuanceService $issuanceService,
        protected CertificateDownloadService $downloadService
    ) {}

    /**
     * List issued certificates for courses the admin can manage.
     */
    public function index(Request $request): AnonymousResourceCollection|JsonResponse
    {
        $user = auth()->user();
        $query = Certificate::with(['course', 'round', 'user'])
            ->withExists('questionnaireSubmission')
            ->latest('issue_date');

        if (! $user->isSupervisor()) {
            $assignedIds = $user->assignedCourses()->pluck('courses.id');
            $query->whereIn('course_id', $assignedIds);
        }

        if ($request->filled('round_uuid')) {
            $round = Round::findByUuid($request->input('round_uuid'))->first();
            if ($round) {
                $query->where('round_id', $round->id);
            }
        }

        if ($request->filled('search')) {
            $s = $request->input('search');
            $query->where(function ($q) use ($s) {
                $q->where('certificate_number', 'like', "%{$s}%")
                    ->orWhere('student_name_english', 'like', "%{$s}%")
                    ->orWhere('student_name_arabic', 'like', "%{$s}%")
                    ->orWhereHas('course', fn ($course) => $course->where('title', 'like', "%{$s}%"));
            });
        }

        if ($request->filled('per_page')) {
            $perPage = min(100, max(1, (int) $request->input('per_page', 10)));
            $paginator = $query->paginate($perPage, ['*'], 'page', max(1, (int) $request->input('page', 1)));

            return response()->json([
                'data' => CertificateResource::collection($paginator->getCollection())->resolve(),
                'meta' => [
                    'current_page' => $paginator->currentPage(),
                    'last_page' => $paginator->lastPage(),
                    'per_page' => $paginator->perPage(),
                    'total' => $paginator->total(),
                    'from' => $paginator->firstItem(),
                    'to' => $paginator->lastItem(),
                ],
            ]);
        }

        return CertificateResource::collection($query->get());
    }

    /**
     * List all certificate requests across managed courses/rounds.
     */
    public function listAllRequests(Request $request): AnonymousResourceCollection
    {
        $user = auth()->user();
        $query = CertificateRequest::with(['user', 'round.course'])->latest();

        if (! $user->isSupervisor()) {
            $assignedIds = $user->assignedCourses()->pluck('courses.id');
            $query->whereHas('round', function ($q) use ($assignedIds) {
                $q->whereIn('course_id', $assignedIds);
            });
        }

        if ($request->filled('round_uuid')) {
            $round = Round::findByUuid($request->input('round_uuid'))->first();
            if ($round) {
                $query->where('round_id', $round->id);
            }
        }

        if ($request->filled('status')) {
            $query->where('status', $request->input('status'));
        }

        return CertificateRequestResource::collection($query->get());
    }

    /**
     * List certificate requests for a round.
     */
    public function listRequests(Round $round): AnonymousResourceCollection
    {
        if (! auth()->user()->canManageCourse($round->course_id)) {
            abort(403, 'Unauthorized access to course.');
        }

        $requests = CertificateRequest::where('round_id', $round->id)
            ->with(['user', 'round.course'])
            ->latest()
            ->get();

        return CertificateRequestResource::collection($requests);
    }

    /**
     * Course Admin manually selects an eligible student in a no-project round.
     */
    public function manualEligibility(ManualCertificateEligibilityRequest $request, Round $round): JsonResponse
    {
        $enrollment = RoundEnrollment::findByUuid($request->validated('enrollment_uuid'))->firstOrFail();

        try {
            $certRequest = $this->issuanceService->manualEligibility(
                $request->user(),
                $enrollment,
                $request->validated('notes')
            );

            return (new CertificateRequestResource($certRequest->load(['user', 'round.course'])))
                ->response()
                ->setStatusCode(201);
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
     * Admin grants a manual certificate issuance exception with audit logging.
     */
    public function grantException(CertificateExceptionRequest $request, Round $round): JsonResponse
    {
        $enrollment = RoundEnrollment::findByUuid($request->validated('enrollment_uuid'))->firstOrFail();

        try {
            $certRequest = $this->issuanceService->grantException(
                $request->user(),
                $enrollment,
                $request->validated('exception_reason'),
                $request->validated('notes')
            );

            return (new CertificateRequestResource($certRequest->load(['user', 'round.course'])))
                ->response()
                ->setStatusCode(200);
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
     * Issue certificate for an approved request.
     */
    public function issue(CertificateRequest $certRequest): JsonResponse
    {
        if (! auth()->user()->canManageCourse($certRequest->round->course_id)) {
            abort(403, 'Unauthorized access to course.');
        }

        try {
            $certificate = $this->issuanceService->issueCertificateForRequest($certRequest);

            return (new CertificateResource($certificate->load(['course', 'round', 'user'])))
                ->response()
                ->setStatusCode(200);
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
     * Import a historical certificate.
     */
    public function importHistorical(ImportHistoricalCertificateRequest $request): JsonResponse
    {
        Gate::authorize('importHistorical', Certificate::class);

        try {
            $certificate = $this->issuanceService->importHistoricalCertificate(
                $request->user(),
                $request->validated(),
                $request->file('pdf_file')
            );

            return (new CertificateResource($certificate))->response()->setStatusCode(201);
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
     * List historical ownership claims.
     */
    public function listClaims(): AnonymousResourceCollection
    {
        $user = auth()->user();

        $query = Certificate::where('is_historical', true)
            ->whereIn('claim_status', ['pending_approval', 'approved', 'rejected'])
            ->with(['course', 'claimedByUser', 'claimReviewedByAdmin'])
            ->latest('claim_requested_at');

        if (! $user->isSupervisor()) {
            $assignedIds = $user->assignedCourses()->pluck('courses.id');
            $query->whereIn('course_id', $assignedIds);
        }

        return CertificateResource::collection($query->get());
    }

    /**
     * Review historical ownership claim.
     */
    public function reviewClaim(ReviewHistoricalClaimRequest $request, Certificate $certificate): JsonResponse
    {
        Gate::authorize('reviewClaim', $certificate);

        try {
            $reviewed = $this->issuanceService->reviewHistoricalClaim(
                $request->user(),
                $certificate,
                $request->validated('decision'),
                $request->validated('rejection_reason'),
                $request->validated('admin_notes')
            );

            return (new CertificateResource($reviewed))->response()->setStatusCode(200);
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
     * Reopen a certificate download entitlement with a chosen expiration date.
     */
    public function reopenDownload(ReopenCertificateDownloadRequest $request, Certificate $certificate): JsonResponse
    {
        Gate::authorize('reopenDownload', $certificate);

        try {
            if ($request->filled('duration_hours')) {
                $hours = (int) $request->input('duration_hours');
                $expiresAt = now()->addHours($hours);
            } else {
                $expiresAt = Carbon::parse($request->validated('expires_at'));
            }

            $grant = $this->downloadService->reopenDownload(
                $request->user(),
                $certificate,
                $expiresAt,
                $request->validated('reason')
            );

            return response()->json([
                'message' => 'Certificate download entitlement successfully reopened.',
                'data' => [
                    'grant_uuid' => $grant->uuid,
                    'certificate_uuid' => $certificate->uuid,
                    'expires_at' => $grant->expires_at?->toIso8601String(),
                    'is_perpetual' => false,
                    'max_downloads' => $grant->max_downloads,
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
     * Only Global Supervisor may correct a locked official English name.
     */
    public function correctEnglishName(Request $request, User $student): JsonResponse
    {
        Gate::authorize('correctEnglishName', Certificate::class);

        $request->validate([
            'official_english_name' => 'required|string|min:3|max:255',
            'reason' => 'required|string|max:500',
        ]);

        try {
            $student->updateOfficialEnglishNameBySupervisor(
                $request->user(),
                $request->input('official_english_name'),
                $request->input('reason')
            );

            return response()->json([
                'message' => 'Official English name has been corrected by Global Supervisor.',
                'data' => [
                    'student_uuid' => $student->uuid,
                    'official_english_name' => $student->official_english_name,
                ],
            ], 200);
        } catch (Exception $e) {
            return response()->json(['message' => $e->getMessage()], 422);
        }
    }

    /**
     * Regenerate certificate PDF using original template version and layout snapshot.
     */
    public function regeneratePdf(Certificate $certificate): JsonResponse
    {
        $user = auth()->user();
        $authorized = $user?->isSupervisor()
            || (! empty($certificate->course_id) && $user?->canManageCourse($certificate->course_id));

        if (! $authorized) {
            abort(403, 'Unauthorized access to certificate.');
        }

        if ($certificate->is_historical && ! $certificate->pdf_storage_path) {
            return response()->json([
                'message' => 'Historical certificates without an original uploaded PDF cannot be regenerated.',
            ], 422);
        }

        GenerateCertificatePdfJob::dispatch($certificate, true);

        return response()->json([
            'message' => 'Certificate PDF regeneration queued successfully.',
            'certificate_number' => $certificate->certificate_number,
        ], 200);
    }

    /**
     * Activate or deactivate a certificate with authorization and audit logging.
     */
    public function toggleStatus(Request $request, Certificate $certificate): JsonResponse
    {
        Gate::authorize('toggleStatus', $certificate);

        $request->validate([
            'is_active' => 'required|boolean',
            'reason' => 'nullable|string|max:500',
        ]);

        $oldStatus = (bool) $certificate->is_active;
        $newStatus = (bool) $request->input('is_active');
        $reason = $request->input('reason');

        if ($oldStatus === $newStatus) {
            return response()->json([
                'message' => 'حالة الشهادة مطابقة للحالة المطلوبة بالفعل.',
                'data' => (new CertificateResource($certificate))->resolve(),
            ], 200);
        }

        DB::transaction(function () use ($certificate, $request, $oldStatus, $newStatus, $reason) {
            $certificate->update(['is_active' => $newStatus]);

            AuditLog::record(
                $request->user(),
                $newStatus ? 'certificate_activated' : 'certificate_deactivated',
                $certificate,
                ['is_active' => $oldStatus],
                ['is_active' => $newStatus, 'reason' => $reason]
            );
        });

        return response()->json([
            'success' => true,
            'message' => $newStatus
                ? 'تم تفعيل الشهادة بنجاح، ويمكن التحقق منها وتحميلها الآن.'
                : 'تم إيقاف تفعيل الشهادة بنجاح وتعطيل صلاحية التحقق والتحميل.',
            'data' => (new CertificateResource($certificate->fresh(['course', 'round', 'user'])))->resolve(),
        ], 200);
    }
}
