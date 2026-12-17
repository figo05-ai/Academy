<?php

namespace App\Services;

use App\Models\AuditLog;
use App\Models\Certificate;
use App\Models\CertificateDownloadGrant;
use App\Models\User;
use Carbon\Carbon;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;
use Symfony\Component\HttpFoundation\Response;

class CertificateDownloadService
{
    /**
     * Public verification for certificate QR code scanning by UUID.
     * Inactive or missing certificates return strictly: "No Valid Certificate Found".
     */
    public function getPublicVerification(string $uuid): array
    {
        $certificate = Certificate::where('uuid', $uuid)->first();

        if (! $certificate || ! $certificate->is_active) {
            abort(404, 'No Valid Certificate Found');
        }

        return [
            'is_verified' => true,
            'certificate_number' => $certificate->certificate_number,
            'student_name_english' => $certificate->student_name_english,
            'student_name_arabic' => $certificate->student_name_arabic,
            'course_title' => $certificate->course_title,
            'round_title' => $certificate->round_title,
            'issue_date' => $certificate->issue_date?->toDateString(),
            'issuance_year' => $certificate->issuance_year,
            'is_historical' => $certificate->is_historical,
            'verification_url' => rtrim(config('app.url'), '/') . '/certificates/verify/' . $certificate->uuid,
        ];
    }

    /**
     * Public lookup by printed certificate number (e.g. LTO-2026-000269).
     * Returns null when no certificate matches, and a minimal `inactive` payload
     * (no student data) when the certificate exists but is deactivated.
     * Only public fields are exposed — never ids, emails or documents.
     *
     * @return array<string, mixed>|null
     */
    public function getPublicVerificationByNumber(string $certificateNumber): ?array
    {
        $normalized = trim($certificateNumber);
        if ($normalized === '') {
            return null;
        }

        $certificate = Certificate::where('certificate_number', $normalized)->first()
            ?? Certificate::whereRaw('UPPER(certificate_number) = ?', [mb_strtoupper($normalized)])->first();

        if (! $certificate) {
            return null;
        }

        if (! $certificate->is_active) {
            return [
                'status' => 'inactive',
                'is_verified' => false,
                'certificate_number' => $certificate->certificate_number,
            ];
        }

        return [
            'status' => 'valid',
            'is_verified' => true,
            'certificate_number' => $certificate->certificate_number,
            'student_name_arabic' => $certificate->student_name_arabic,
            'student_name_english' => $certificate->student_name_english,
            'course_title' => $certificate->course_title,
            'issue_date' => $certificate->issue_date?->toDateString(),
            'is_historical' => $certificate->is_historical,
        ];
    }

    /**
     * Request an active download URL for an owned certificate.
     * Enforces mandatory course evaluation before first download consumption,
     * validates perpetual or non-expired grants, and returns a short-lived download URL.
     */
    public function generateDownloadUrl(User $student, Certificate $certificate): array
    {
        if ($certificate->user_id !== $student->id) {
            throw new \Illuminate\Auth\Access\AuthorizationException('You do not own this certificate.');
        }

        if (! $certificate->is_active) {
            throw ValidationException::withMessages([
                'certificate' => 'Certificate is deactivated.',
            ]);
        }

        if (! $certificate->pdf_storage_path) {
            throw ValidationException::withMessages([
                'pdf' => 'Certificate PDF is not yet available for download.',
            ]);
        }

        // MANDATORY: Course questionnaire must be completed before certificate download
        if (! $certificate->is_historical && ! $certificate->questionnaireSubmission()->exists()) {
            throw ValidationException::withMessages([
                'evaluation' => 'Course evaluation questionnaire must be completed before downloading the certificate.',
            ]);
        }

        // Find the earliest active download grant (perpetual or unexpired, unused).
        // Deterministic FIFO selection prevents same-second timestamp ties from
        // picking a newer admin-reopened grant instead of the initial entitlement.
        $now = now();
        $grant = $certificate->downloadGrants()
            ->where('user_id', $student->id)
            ->where('is_used', false)
            ->where(function ($query) use ($now) {
                $query->where('is_perpetual', true)
                    ->orWhere('expires_at', '>', $now);
            })
            ->oldest('id')
            ->first();

        if (! $grant) {
            throw ValidationException::withMessages([
                'grant' => 'No active download entitlement found. You have already consumed your download entitlement, or it has expired. Please contact an administrator.',
            ]);
        }

        // Generate short-lived random token
        $rawToken = Str::random(48);
        $grant->update([
            'token_hash' => hash('sha256', $rawToken),
        ]);

        $ttlMinutes = config('academy.downloads.signed_url_ttl_minutes', 60);
        $urlExpiresAt = now()->addMinutes($ttlMinutes);
        $downloadUrl = url("/api/v1/certificates/{$certificate->uuid}/download?token={$rawToken}&expires={$urlExpiresAt->timestamp}");

        return [
            'download_url' => $downloadUrl,
            'grant_uuid' => $grant->uuid,
            'is_perpetual' => $grant->is_perpetual,
            'expires_at' => $grant->expires_at?->toIso8601String(),
        ];
    }

    /**
     * Stream the certificate PDF from private storage upon valid token presentation.
     * Enforces atomic single-use consumption and concurrency protection.
     */
    public function streamPdf(string $certificateUuid, string $rawToken, Request $request): Response
    {
        $certificate = Certificate::where('uuid', $certificateUuid)->firstOrFail();

        if (! $certificate->is_active) {
            abort(404, 'No Valid Certificate Found');
        }

        if (! $certificate->pdf_storage_path) {
            abort(404, 'Certificate file not available for download.');
        }

        if ($request->has('expires')) {
            $urlExpiresAt = (int) $request->query('expires');
            if (now()->timestamp > $urlExpiresAt) {
                abort(403, 'Download URL has expired. Please request a new download link.');
            }
        }

        $tokenHash = hash('sha256', $rawToken);

        // Atomic consumption with row lock
        $grant = DB::transaction(function () use ($certificate, $tokenHash, $request) {
            $grant = CertificateDownloadGrant::where('certificate_id', $certificate->id)
                ->where('token_hash', $tokenHash)
                ->lockForUpdate()
                ->first();

            if (! $grant) {
                abort(403, 'Invalid or expired download token.');
            }

            if ($grant->is_used) {
                abort(403, 'Download entitlement has already been consumed.');
            }

            if (! $grant->is_perpetual && $grant->expires_at && now()->gt($grant->expires_at)) {
                abort(403, 'Download entitlement has expired.');
            }

            // Mark streaming started and consume the grant atomically. The
            // completed-download counter is incremented once here; markCompleted
            // must not increment it again for the same stream.
            $grant->update([
                'status' => 'streaming',
                'is_used' => true,
                'download_count' => $grant->download_count + 1,
                'first_downloaded_at' => $grant->first_downloaded_at ?? now(),
                'last_downloaded_at' => now(),
                'last_download_ip' => $request->ip(),
                'last_download_user_agent' => $request->userAgent(),
            ]);

            return $grant;
        });

        $disk = Storage::disk($certificate->pdf_storage_disk);
        if (! $disk->exists($certificate->pdf_storage_path)) {
            abort(404, 'Certificate file not found in storage.');
        }

        $fileName = "Certificate_{$certificate->certificate_number}.pdf";
        $fileSize = $disk->size($certificate->pdf_storage_path);

        return response()->streamDownload(function () use ($disk, $certificate, $grant, $fileSize) {
            $stream = $disk->readStream($certificate->pdf_storage_path);
            $bytesStreamed = 0;
            if (is_resource($stream)) {
                while (! feof($stream)) {
                    $chunk = fread($stream, 1024 * 64);
                    echo $chunk;
                    flush();
                    $bytesStreamed += strlen($chunk);
                }
                fclose($stream);
            }
            $grant->markCompleted($bytesStreamed ?: $fileSize);
        }, $fileName, [
            'Content-Type' => 'application/pdf',
            'Content-Length' => (string) $fileSize,
            'Cache-Control' => 'private, no-cache, must-revalidate',
        ]);
    }

    /**
     * Reopen a certificate download entitlement with a selected expiration date (Course Admin / Supervisor).
     */
    public function reopenDownload(
        User $admin,
        Certificate $certificate,
        Carbon $expiresAt,
        ?string $reason = null
    ): CertificateDownloadGrant {
        if ($certificate->course_id && ! $admin->canManageCourse($certificate->course_id)) {
            throw new \Illuminate\Auth\Access\AuthorizationException('Unauthorized course administration.');
        }

        if ($expiresAt->lte(now())) {
            throw ValidationException::withMessages([
                'expires_at' => 'Expiration datetime must be in the future.',
            ]);
        }

        return DB::transaction(function () use ($admin, $certificate, $expiresAt, $reason) {
            $grant = CertificateDownloadGrant::create([
                'certificate_id' => $certificate->id,
                'user_id' => $certificate->user_id,
                'token_hash' => hash('sha256', Str::random(40)),
                'grant_type' => 'admin_reopened',
                'granted_by_admin_id' => $admin->id,
                'max_downloads' => 1,
                'download_count' => 0,
                'is_used' => false,
                'is_perpetual' => false,
                'expires_at' => $expiresAt,
                'status' => 'granted',
            ]);

            AuditLog::record($admin, 'certificate_download_reopened', $certificate, null, [
                'grant_uuid' => $grant->uuid,
                'expires_at' => $expiresAt->toIso8601String(),
                'reason' => $reason,
            ]);

            return $grant;
        });
    }
}
