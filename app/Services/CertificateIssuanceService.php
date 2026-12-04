<?php

namespace App\Services;

use App\Jobs\GenerateCertificatePdfJob;
use App\Models\AuditLog;
use App\Models\Certificate;
use App\Models\CertificateDownloadGrant;
use App\Models\CertificateRequest;
use App\Models\CertificateTemplate;
use App\Models\RoundEnrollment;
use App\Models\StudentProjectSubmission;
use App\Models\User;
use Carbon\Carbon;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

class CertificateIssuanceService
{
    /**
     * Handle automated certificate eligibility when a project is approved.
     */
    public function handleProjectApproval(StudentProjectSubmission $submission): ?CertificateRequest
    {
        $round = $submission->round;
        $student = $submission->user;

        $enrollment = RoundEnrollment::where('round_id', $round->id)
            ->where('user_id', $student->id)
            ->where('status', 'active')
            ->first();

        if (! $enrollment) {
            return null;
        }

        return DB::transaction(function () use ($enrollment, $student, $round) {
            $request = CertificateRequest::where('round_enrollment_id', $enrollment->id)
                ->lockForUpdate()
                ->first();

            $hasEnglishName = ! empty($student->official_english_name);
            $initialStatus = $hasEnglishName ? 'approved' : 'awaiting_english_name';

            if (! $request) {
                $request = CertificateRequest::create([
                    'round_enrollment_id' => $enrollment->id,
                    'user_id' => $student->id,
                    'round_id' => $round->id,
                    'eligibility_source' => 'project_approval',
                    'status' => $initialStatus,
                    'is_exception' => false,
                    'approved_at' => now(),
                ]);

                AuditLog::record(null, 'certificate_request_created', $request, null, [
                    'source' => 'project_approval',
                    'status' => $initialStatus,
                ]);
            }

            if ($request->status === 'approved' && ! $request->certificate()->exists()) {
                $this->issueCertificateForRequest($request);
            }

            // One in-app notification per student and course (idempotent).
            app(CertificateNotificationService::class)->notifyEligibleRequest($request);

            return $request;
        });
    }

    /**
     * Manual certificate eligibility selection for no-project rounds by assigned Course Admin or Supervisor.
     */
    public function manualEligibility(
        User $admin,
        RoundEnrollment $enrollment,
        ?string $notes = null
    ): CertificateRequest {
        $round = $enrollment->round;

        if (! $admin->canManageCourse($round->course_id)) {
            throw new \Illuminate\Auth\Access\AuthorizationException('Unauthorized course administration.');
        }

        if (! $enrollment->isActive()) {
            throw ValidationException::withMessages([
                'enrollment' => 'Student enrollment is not active.',
            ]);
        }

        return DB::transaction(function () use ($admin, $enrollment, $round, $notes) {
            $existing = CertificateRequest::where('round_enrollment_id', $enrollment->id)
                ->lockForUpdate()
                ->first();

            if ($existing) {
                throw ValidationException::withMessages([
                    'enrollment' => 'A certificate request already exists for this enrollment.',
                ]);
            }

            $student = $enrollment->user;
            $hasEnglishName = ! empty($student->official_english_name);
            $status = $hasEnglishName ? 'approved' : 'awaiting_english_name';

            $request = CertificateRequest::create([
                'round_enrollment_id' => $enrollment->id,
                'user_id' => $student->id,
                'round_id' => $round->id,
                'eligibility_source' => 'admin_manual',
                'status' => $status,
                'is_exception' => false,
                'approved_by_admin_id' => $admin->id,
                'approved_at' => now(),
                'notes' => $notes,
            ]);

            AuditLog::record($admin, 'certificate_manual_eligibility_granted', $request, null, [
                'round_uuid' => $round->uuid,
                'student_uuid' => $student->uuid,
                'status' => $status,
            ]);

            if ($status === 'approved') {
                $this->issueCertificateForRequest($request);
            }

            app(CertificateNotificationService::class)->notifyEligibleRequest($request);

            return $request;
        });
    }

    /**
     * Grant a manual certificate issuance exception with optional reason and audit logging.
     */
    public function grantException(
        User $admin,
        RoundEnrollment $enrollment,
        ?string $reason = null,
        ?string $notes = null
    ): CertificateRequest {
        $round = $enrollment->round;

        if (! $admin->canManageCourse($round->course_id)) {
            throw new \Illuminate\Auth\Access\AuthorizationException('Unauthorized course administration.');
        }

        return DB::transaction(function () use ($admin, $enrollment, $round, $reason, $notes) {
            $request = CertificateRequest::where('round_enrollment_id', $enrollment->id)
                ->lockForUpdate()
                ->first();

            $student = $enrollment->user;
            $hasEnglishName = ! empty($student->official_english_name);
            $status = $hasEnglishName ? 'approved' : 'awaiting_english_name';

            if ($request) {
                $request->update([
                    'is_exception' => true,
                    'exception_reason' => $reason,
                    'eligibility_source' => 'admin_exception',
                    'approved_by_admin_id' => $admin->id,
                    'approved_at' => now(),
                    'status' => $status,
                    'notes' => $notes,
                ]);
            } else {
                $request = CertificateRequest::create([
                    'round_enrollment_id' => $enrollment->id,
                    'user_id' => $student->id,
                    'round_id' => $round->id,
                    'eligibility_source' => 'admin_exception',
                    'status' => $status,
                    'is_exception' => true,
                    'exception_reason' => $reason,
                    'approved_by_admin_id' => $admin->id,
                    'approved_at' => now(),
                    'notes' => $notes,
                ]);
            }

            AuditLog::record($admin, 'certificate_exception_granted', $request, null, [
                'round_uuid' => $round->uuid,
                'student_uuid' => $student->uuid,
                'exception_reason' => $reason,
            ]);

            if ($status === 'approved' && ! $request->certificate()->exists()) {
                $this->issueCertificateForRequest($request);
            }

            app(CertificateNotificationService::class)->notifyEligibleRequest($request);

            return $request;
        });
    }

    /**
     * Student submits their official English name on first certificate request.
     * Name is verified and locked permanently.
     */
    public function submitOfficialEnglishName(User $student, string $englishName): void
    {
        $englishName = trim($englishName);

        if (empty($englishName)) {
            throw ValidationException::withMessages([
                'official_english_name' => 'Official English name is required.',
            ]);
        }

        if ($student->is_english_name_locked) {
            throw ValidationException::withMessages([
                'official_english_name' => 'Official English name is locked and can only be modified by the Global Supervisor.',
            ]);
        }

        DB::transaction(function () use ($student, $englishName) {
            $student->lockOfficialEnglishName($englishName);

            // Promote all awaiting_english_name requests to approved and issue certificates
            $pendingRequests = CertificateRequest::where('user_id', $student->id)
                ->where('status', 'awaiting_english_name')
                ->lockForUpdate()
                ->get();

            foreach ($pendingRequests as $req) {
                $req->update(['status' => 'approved']);
                if (! $req->certificate()->exists()) {
                    $this->issueCertificateForRequest($req);
                }
                app(CertificateNotificationService::class)->notifyEligibleRequest($req);
            }
        });
    }

    /**
     * Issue certificate for an approved request.
     * Guarantees atomic serial allocation, versioned template snapshot,
     * initial perpetual download grant creation, and queued PDF generation.
     */
    public function issueCertificateForRequest(
        CertificateRequest $request,
        ?CertificateTemplate $template = null
    ): Certificate {
        return DB::transaction(function () use ($request, $template) {
            $request = CertificateRequest::where('id', $request->id)->lockForUpdate()->first();

            // Prevent duplicate issuance
            if ($existing = $request->certificate()->first()) {
                return $existing;
            }

            $student = $request->user;
            if (empty($student->official_english_name)) {
                throw ValidationException::withMessages([
                    'official_english_name' => 'Student official English name must be set before certificate issuance.',
                ]);
            }

            // Pin the name printed on the certificate. Without this an admin
            // manual issuance would leave the name editable, letting the
            // student diverge from an already-issued certificate.
            if (! $student->is_english_name_locked) {
                $student->lockOfficialEnglishName($student->official_english_name);
            }

            $round = $request->round;
            $course = $round->course;

            // Resolve certificate template
            if (! $template) {
                $template = $course->defaultCertificateTemplate
                    ?? CertificateTemplate::where('course_id', $course->id)->where('is_active', true)->latest()->first();
            }

            // Global monotonic numbering
            $seqInfo = Certificate::generateNextCertificateNumber();

            $certificate = Certificate::create([
                'certificate_request_id' => $request->id,
                'user_id' => $student->id,
                'round_id' => $round->id,
                'course_id' => $course->id,
                'certificate_number' => $seqInfo['certificate_number'],
                'numeric_sequence' => $seqInfo['numeric_sequence'],
                'issue_date' => now()->toDateString(),
                'issuance_year' => $seqInfo['issuance_year'],
                'student_name_arabic' => $student->name,
                'student_name_english' => $student->official_english_name,
                'course_title' => $course->title,
                'round_title' => $round->title,
                'certificate_template_id' => $template?->id,
                'template_version' => $template?->version ?? '1.0',
                'template_name_snapshot' => $template?->name ?? 'Standard Template',
                'template_layout_snapshot' => $template?->layout_config,
                'is_active' => true,
                'is_historical' => false,
            ]);

            // Create Initial Perpetual Download Grant
            CertificateDownloadGrant::create([
                'certificate_id' => $certificate->id,
                'user_id' => $student->id,
                'token_hash' => hash('sha256', Str::random(40)),
                'grant_type' => 'initial_post_evaluation',
                'max_downloads' => 1,
                'download_count' => 0,
                'is_used' => false,
                'is_perpetual' => true,
                'expires_at' => null, // Perpetual while unused
                'status' => 'granted',
            ]);

            $request->update(['status' => 'processing']);

            AuditLog::record($request->approvedByAdmin, 'certificate_issued', $certificate, null, [
                'certificate_number' => $certificate->certificate_number,
                'numeric_sequence' => $certificate->numeric_sequence,
                'student_uuid' => $student->uuid,
                'course_uuid' => $course->uuid,
            ]);

            // Dispatch asynchronous PDF generation job. It must wait for the
            // surrounding transaction to commit: a worker consuming the job
            // immediately cannot resolve the still-uncommitted certificate row
            // (SerializesModels restores it with firstOrFail).
            GenerateCertificatePdfJob::dispatch($certificate)->afterCommit();

            return $certificate;
        });
    }

    /**
     * Import a historical certificate.
     * Retains original certificate numbers and dates without generating a new numeric sequence.
     */
    public function importHistoricalCertificate(
        User $admin,
        array $data,
        ?UploadedFile $pdfFile = null
    ): Certificate {
        if (! $admin->is_admin) {
            throw new \Illuminate\Auth\Access\AuthorizationException('Unauthorized.');
        }

        return DB::transaction(function () use ($admin, $data, $pdfFile) {
            $certNumber = trim($data['certificate_number']);

            if (Certificate::where('certificate_number', $certNumber)->exists()) {
                throw ValidationException::withMessages([
                    'certificate_number' => 'Certificate number already exists in database.',
                ]);
            }

            $storageDisk = config('academy.certificates.default_storage_disk', 'contabo_s3');
            $storagePath = null;
            $fileHash = null;

            if ($pdfFile) {
                $fileUuid = (string) Str::uuid();
                $storagePath = "historical_certificates/{$fileUuid}.pdf";
                $pdfContent = file_get_contents($pdfFile->getRealPath());
                $fileHash = hash('sha256', $pdfContent);
                Storage::disk($storageDisk)->put($storagePath, $pdfContent);
            }

            $issueDate = Carbon::parse($data['issue_date'])->toDateString();
            $issuanceYear = (int) Carbon::parse($data['issue_date'])->format('Y');

            $certificate = Certificate::create([
                'user_id' => $data['user_id'] ?? null,
                'round_id' => $data['round_id'] ?? null,
                'course_id' => $data['course_id'] ?? null,
                'certificate_number' => $certNumber,
                'numeric_sequence' => null, // Historical imports retain original number without newly generated sequence
                'issue_date' => $issueDate,
                'issuance_year' => $issuanceYear,
                'student_name_arabic' => $data['student_name_arabic'] ?? 'طالب خريج سابق',
                'student_name_english' => $data['student_name_english'],
                'course_title' => $data['course_title'],
                'round_title' => $data['round_title'] ?? null,
                'pdf_storage_disk' => $storageDisk,
                'pdf_storage_path' => $storagePath,
                'pdf_file_hash' => $fileHash,
                'pdf_generated_at' => $pdfFile ? now() : null,
                'is_historical' => true,
                'historical_reference' => $data['historical_reference'] ?? null,
                'recipient_email' => $data['recipient_email'] ?? null,
                'claim_status' => ! empty($data['user_id']) ? 'approved' : 'unclaimed',
                'ownership_linked_at' => ! empty($data['user_id']) ? now() : null,
                'ownership_linked_by_user_id' => ! empty($data['user_id']) ? $admin->id : null,
                'is_active' => true,
            ]);

            // If linked to user and PDF exists, create initial perpetual download grant
            if (! empty($data['user_id']) && $storagePath) {
                CertificateDownloadGrant::create([
                    'certificate_id' => $certificate->id,
                    'user_id' => $data['user_id'],
                    'token_hash' => hash('sha256', Str::random(40)),
                    'grant_type' => 'initial_post_evaluation',
                    'max_downloads' => 1,
                    'download_count' => 0,
                    'is_used' => false,
                    'is_perpetual' => true,
                    'expires_at' => null,
                    'status' => 'granted',
                ]);
            }

            AuditLog::record($admin, 'historical_certificate_imported', $certificate, null, [
                'certificate_number' => $certNumber,
                'has_pdf' => $pdfFile !== null,
            ]);

            return $certificate;
        });
    }

    /**
     * Submit an ownership claim for an unclaimed historical certificate.
     */
    public function submitHistoricalClaim(
        User $student,
        Certificate $certificate,
        ?string $notes = null
    ): Certificate {
        if (! $certificate->is_historical || $certificate->claim_status === 'approved' || $certificate->user_id !== null) {
            throw ValidationException::withMessages([
                'certificate' => 'This certificate is not available for historical ownership claims.',
            ]);
        }

        if ($certificate->claim_status === 'pending_approval' && $certificate->claimed_by_user_id !== $student->id) {
            throw ValidationException::withMessages([
                'certificate' => 'A pending claim is already under review for this certificate.',
            ]);
        }

        $certificate->submitClaim($student, $notes);

        return $certificate;
    }

    /**
     * Review historical certificate claim by Course Admin or Supervisor.
     */
    public function reviewHistoricalClaim(
        User $admin,
        Certificate $certificate,
        string $decision,
        ?string $reason = null,
        ?string $notes = null
    ): Certificate {
        if ($certificate->course_id && ! $admin->canManageCourse($certificate->course_id)) {
            throw new \Illuminate\Auth\Access\AuthorizationException('Unauthorized course administration.');
        }

        if ($decision === 'approve') {
            $certificate->approveClaim($admin, $notes);

            // Create initial perpetual grant if PDF exists
            if ($certificate->pdf_storage_path && ! $certificate->downloadGrants()->exists()) {
                CertificateDownloadGrant::create([
                    'certificate_id' => $certificate->id,
                    'user_id' => $certificate->claimed_by_user_id,
                    'token_hash' => hash('sha256', Str::random(40)),
                    'grant_type' => 'initial_post_evaluation',
                    'max_downloads' => 1,
                    'download_count' => 0,
                    'is_used' => false,
                    'is_perpetual' => true,
                    'expires_at' => null,
                    'status' => 'granted',
                ]);
            }
        } elseif ($decision === 'reject') {
            if (empty($reason)) {
                throw ValidationException::withMessages([
                    'reason' => 'Rejection reason is required.',
                ]);
            }
            $certificate->rejectClaim($admin, $reason, $notes);
        }

        return $certificate->fresh(['user', 'claimedByUser', 'downloadGrants']);
    }
}
