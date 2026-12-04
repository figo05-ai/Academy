<?php

namespace App\Services;

use App\Models\Certificate;
use App\Models\CertificateRequest;
use App\Models\Course;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class CertificateEligibilityService
{
    /** Request statuses that represent an earned certificate. */
    private const ELIGIBLE_STATUSES = ['awaiting_english_name', 'approved', 'processing', 'issued'];

    public function __construct(
        protected CertificateIssuanceService $issuanceService
    ) {}

    /**
     * Build the student's certificate overview used by the navbar gate and the
     * "استلام الشهادة" page. Everything is derived from the backend eligibility
     * records (CertificateRequest) and issued certificates — never from a
     * frontend progress percentage.
     *
     * @return array{has_certificate_access: bool, items: array<int, array<string, mixed>>}
     */
    public function overviewFor(User $user): array
    {
        $requests = CertificateRequest::where('user_id', $user->id)
            ->whereIn('status', self::ELIGIBLE_STATUSES)
            ->with(['round.course', 'certificate'])
            ->orderByDesc('approved_at')
            ->get();

        $items = [];
        $coveredCertificateIds = [];

        foreach ($requests as $request) {
            $course = $request->round?->course;
            if (! $course) {
                continue;
            }

            $certificate = $request->certificate;

            // Newer request for a course whose certificate already exists.
            if (! $certificate) {
                $certificate = Certificate::where('user_id', $user->id)
                    ->where('course_id', $course->id)
                    ->first();
            }

            if ($certificate) {
                $coveredCertificateIds[] = $certificate->id;
            }

            $items[] = $this->buildItem($user, $course, $request, $certificate);
        }

        // Certificates issued without an active request (e.g. imported historical
        // certificates linked to the student) still grant access to the section.
        $orphanCertificates = Certificate::where('user_id', $user->id)
            ->whereNotIn('id', $coveredCertificateIds ?: [0])
            ->with('course')
            ->latest('issue_date')
            ->get();

        foreach ($orphanCertificates as $certificate) {
            $course = $certificate->course;
            if (! $course) {
                continue;
            }

            $items[] = $this->buildItem($user, $course, null, $certificate);
        }

        // One card per course: keep the most relevant request (already ordered).
        $deduped = [];
        foreach ($items as $item) {
            if (! isset($deduped[$item['course_uuid']])) {
                $deduped[$item['course_uuid']] = $item;
            }
        }

        $deduped = array_values($deduped);

        return [
            'has_certificate_access' => count($deduped) > 0,
            'items' => $deduped,
        ];
    }

    /**
     * Claim (or re-read) the certificate of a course the student is eligible for.
     * Idempotent: an existing certificate is returned untouched, no new number
     * is generated, and no duplicate PDF job is dispatched.
     */
    public function claim(User $user, string $courseUuid): Certificate
    {
        $course = Course::where('uuid', $courseUuid)->firstOrFail();

        return DB::transaction(function () use ($user, $course) {
            $request = CertificateRequest::where('user_id', $user->id)
                ->whereIn('status', self::ELIGIBLE_STATUSES)
                ->whereHas('round', fn ($query) => $query->where('course_id', $course->id))
                ->with('certificate')
                ->orderByDesc('approved_at')
                ->lockForUpdate()
                ->first();

            if (! $request) {
                throw ValidationException::withMessages([
                    'course' => 'لا تملك شهادة مستحقة لهذه الدورة. أكمل متطلبات الدورة أولًا.',
                ]);
            }

            if ($existing = $request->certificate) {
                return $existing;
            }

            // A certificate already issued for this student and course (for
            // example from an earlier round) is never re-issued.
            $courseCertificate = Certificate::where('user_id', $user->id)
                ->where('course_id', $course->id)
                ->first();

            if ($courseCertificate) {
                return $courseCertificate;
            }

            if (empty($user->official_english_name)) {
                throw ValidationException::withMessages([
                    'official_english_name' => 'يجب تسجيل اسمك الرسمي باللغة الإنجليزية قبل استلام الشهادة. يمكنك إدخاله من صفحة شهاداتي.',
                ]);
            }

            return $this->issuanceService->issueCertificateForRequest($request);
        });
    }

    /**
     * @return array<string, mixed>
     */
    private function buildItem(
        User $user,
        Course $course,
        ?CertificateRequest $request,
        ?Certificate $certificate
    ): array {
        $state = $this->resolveState($user, $request, $certificate);

        return [
            'course_uuid' => $course->uuid,
            'course_title' => $certificate?->course_title ?? $course->title,
            'course_image_url' => $course->image_path ? "/storage/{$course->image_path}" : null,
            'completion_date' => $request?->approved_at?->toDateString()
                ?? $certificate?->issue_date?->toDateString(),
            'state' => $state,
            'state_label' => $this->stateLabel($state),
            'certificate' => $certificate ? [
                'uuid' => $certificate->uuid,
                'certificate_number' => $certificate->certificate_number,
                'issue_date' => $certificate->issue_date?->toDateString(),
                'is_active' => (bool) $certificate->is_active,
                'has_pdf' => ! empty($certificate->pdf_storage_path),
                'public_verification_url' => $this->verificationUrl($certificate),
            ] : null,
            'can_claim' => $state === 'eligible',
            'can_download' => $state === 'ready',
            'evaluation_completed' => $certificate
                ? $certificate->questionnaireSubmission()->exists()
                : false,
            'request_uuid' => $request?->uuid,
        ];
    }

    private function resolveState(
        User $user,
        ?CertificateRequest $request,
        ?Certificate $certificate
    ): string {
        if ($certificate) {
            if (! $certificate->is_active) {
                return 'inactive';
            }
            if (! empty($certificate->pdf_storage_path) && $certificate->pdf_generated_at) {
                return 'ready';
            }
            if ($this->pdfGenerationFailed($certificate)) {
                return 'failed';
            }

            return 'processing';
        }

        if (empty($user->official_english_name) || $request?->status === 'awaiting_english_name') {
            return 'awaiting_english_name';
        }

        return 'eligible';
    }

    private function pdfGenerationFailed(Certificate $certificate): bool
    {
        try {
            return DB::table('failed_jobs')
                ->where('payload', 'like', '%' . $certificate->uuid . '%')
                ->exists();
        } catch (\Throwable) {
            return false;
        }
    }

    private function stateLabel(string $state): string
    {
        return match ($state) {
            'eligible' => 'مستحقة للاستلام',
            'awaiting_english_name' => 'يلزم تسجيل الاسم الرسمي بالإنجليزية',
            'processing' => 'جارٍ تجهيز الشهادة',
            'ready' => 'الشهادة جاهزة',
            'failed' => 'تعذر تجهيز الشهادة',
            'inactive' => 'الشهادة غير مفعّلة',
            default => 'لا توجد شهادة مستحقة',
        };
    }

    private function verificationUrl(Certificate $certificate): string
    {
        $base = config('academy.certificates.public_verify_base_url');

        if ($base) {
            return rtrim($base, '/') . '/' . $certificate->uuid;
        }

        return rtrim(config('app.url', 'http://localhost:3000'), '/')
            . '/certificates/verify/' . $certificate->uuid;
    }
}
