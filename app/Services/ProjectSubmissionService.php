<?php

namespace App\Services;

use App\Models\AuditLog;
use App\Models\ProjectReviewLog;
use App\Models\ProjectSubmissionFile;
use App\Models\ProjectSubmissionRevision;
use App\Models\Round;
use App\Models\RoundEnrollment;
use App\Models\StudentProjectSubmission;
use App\Models\User;
use Carbon\Carbon;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class ProjectSubmissionService
{
    public const BUSINESS_TIMEZONE = 'Africa/Cairo';

    public function __construct(
        protected ImageOptimizationService $imageService
    ) {}

    /**
     * Submit or resubmit a graduation project for a round.
     * Enforces active enrollment, open submission windows, grace periods,
     * explicit extensions, image count validation, revision locking, and resubmission limits.
     *
     * @param array<UploadedFile> $uploadedFiles
     */
    public function submitProject(
        User $student,
        Round $round,
        array $data,
        array $uploadedFiles
    ): StudentProjectSubmission {
        // 1. Verify student is actively enrolled in the round
        $enrollment = RoundEnrollment::where('round_id', $round->id)
            ->where('user_id', $student->id)
            ->first();

        if (! $enrollment || ! $enrollment->isActive()) {
            throw ValidationException::withMessages([
                'enrollment' => 'You must have an active enrollment in this round to submit a project.',
            ]);
        }

        // 2. Verify round allows student workflows (archived rounds strictly reject)
        if ($round->isArchived()) {
            throw ValidationException::withMessages([
                'round' => 'This round is archived and cannot accept any project submissions.',
            ]);
        }

        if (! $round->is_project_required) {
            throw ValidationException::withMessages([
                'round' => 'Graduation project submission is not required for this round.',
            ]);
        }

        if ($round->isDraft()) {
            throw ValidationException::withMessages([
                'round' => 'Cannot submit projects to a draft round. The round must be activated first.',
            ]);
        }

        // 3. Verify submission window / grace period / individual extensions
        if (! $round->allowsProjectSubmissions($student)) {
            throw ValidationException::withMessages([
                'deadline' => 'Project submissions are closed for this round and no valid extension exists.',
            ]);
        }

        // 4. Validate image counts
        $requirement = $round->projectRequirement;
        if (! $requirement) {
            throw new \DomainException('Project requirements for this round are not configured.');
        }

        $fileCount = count($uploadedFiles);
        if ($fileCount < $requirement->required_images_count) {
            throw ValidationException::withMessages([
                'images' => "At least {$requirement->required_images_count} required project images must be uploaded. Provided: {$fileCount}.",
            ]);
        }

        $maxAllowed = $requirement->required_images_count + $requirement->max_optional_images_count;
        if ($fileCount > $maxAllowed) {
            throw ValidationException::withMessages([
                'images' => "Maximum of {$maxAllowed} images allowed ({$requirement->required_images_count} required + {$requirement->max_optional_images_count} optional). Provided: {$fileCount}.",
            ]);
        }

        // Execute submission atomically with row locks
        return DB::transaction(function () use ($student, $round, $enrollment, $requirement, $data, $uploadedFiles, $fileCount) {
            $submission = StudentProjectSubmission::where('round_id', $round->id)
                ->where('user_id', $student->id)
                ->lockForUpdate()
                ->first();

            $nowCairo = Carbon::now(self::BUSINESS_TIMEZONE);
            $closeAt = Carbon::parse($requirement->submissions_close_at, self::BUSINESS_TIMEZONE);
            $isLate = $nowCairo->gt($closeAt);

            if ($submission) {
                // Check revision locking: previous revision must have been reviewed
                if (in_array($submission->status, ['submitted', 'resubmitted', 'under_review'])) {
                    throw ValidationException::withMessages([
                        'submission' => 'Your current project revision is pending review. You cannot resubmit until an administrative decision is made.',
                    ]);
                }

                // Check resubmission limit
                if (! $submission->canResubmit()) {
                    throw ValidationException::withMessages([
                        'resubmission' => "Maximum resubmission limit of {$requirement->max_resubmissions} has been reached for this round.",
                    ]);
                }

                if ($submission->current_revision_number === 0) {
                    $revisionNumber = 1;
                    $submission->update([
                        'current_revision_number' => 1,
                        'status' => 'submitted',
                        'first_submitted_at' => now(),
                        'last_submitted_at' => now(),
                    ]);
                } else {
                    $revisionNumber = $submission->current_revision_number + 1;
                    $submission->update([
                        'current_revision_number' => $revisionNumber,
                        'status' => 'resubmitted',
                        'last_submitted_at' => now(),
                    ]);
                }
            } else {
                // Initial submission
                $revisionNumber = 1;

                $submission = StudentProjectSubmission::create([
                    'round_id' => $round->id,
                    'user_id' => $student->id,
                    'status' => 'submitted',
                    'current_revision_number' => 1,
                    'is_published_to_works' => false,
                    'individual_deadline_extension' => $enrollment->individual_deadline_extension,
                    'extended_by_admin_id' => $enrollment->extended_by_admin_id,
                    'extension_reason' => $enrollment->extension_reason,
                    'first_submitted_at' => now(),
                    'last_submitted_at' => now(),
                ]);
            }

            // Create revision
            $revision = ProjectSubmissionRevision::create([
                'submission_id' => $submission->id,
                'revision_number' => $revisionNumber,
                'project_title' => $data['project_title'] ?? $requirement->title,
                'student_notes' => $data['student_notes'] ?? null,
                'is_late' => $isLate,
                'submitted_at' => now(),
            ]);

            // Process, optimize and store each image
            foreach ($uploadedFiles as $index => $uploadedFile) {
                $slotType = ($index < $requirement->required_images_count) ? 'required' : 'optional';

                $stored = $this->imageService->optimizeAndStore(
                    $uploadedFile,
                    $round->uuid,
                    $submission->uuid,
                    $revisionNumber
                );

                ProjectSubmissionFile::create([
                    'uuid' => $stored['uuid'],
                    'revision_id' => $revision->id,
                    'file_type' => 'render',
                    'slot_type' => $slotType,
                    'storage_disk' => $stored['storage_disk'],
                    'storage_path' => $stored['storage_path'],
                    'original_filename' => $stored['original_filename'],
                    'mime_type' => $stored['mime_type'],
                    'file_size_bytes' => $stored['file_size_bytes'],
                    'width' => $stored['width'],
                    'height' => $stored['height'],
                    'display_order' => $index + 1,
                    'is_cover' => false,
                    'is_approved_for_public' => false,
                ]);
            }

            $action = ($revisionNumber === 1) ? 'project_submitted' : 'project_resubmitted';
            AuditLog::record(null, $action, $submission, null, [
                'student_uuid' => $student->uuid,
                'round_uuid' => $round->uuid,
                'revision_number' => $revisionNumber,
                'files_count' => $fileCount,
                'is_late' => $isLate,
            ]);

            return $submission->fresh(['latestRevision.files', 'round', 'user']);
        });
    }

    /**
     * Administrative review of a graduation project submission.
     */
    public function reviewSubmission(
        User $admin,
        StudentProjectSubmission $submission,
        array $data
    ): StudentProjectSubmission {
        return DB::transaction(function () use ($admin, $submission, $data) {
            $submission = StudentProjectSubmission::where('id', $submission->id)
                ->lockForUpdate()
                ->first();

            if (! in_array($submission->status, ['submitted', 'resubmitted', 'under_review'])) {
                throw ValidationException::withMessages([
                    'status' => 'This submission is not currently pending review.',
                ]);
            }

            $latestRevision = $submission->latestRevision;
            if (! $latestRevision) {
                throw new \DomainException('Submission has no revisions to review.');
            }

            $decision = $data['decision'];
            $feedback = $data['admin_feedback'] ?? null;
            $oldValues = [
                'status' => $submission->status,
                'is_published_to_works' => $submission->is_published_to_works,
            ];

            if ($decision === 'approve_and_publish') {
                $coverUuid = $data['cover_file_uuid'] ?? null;
                if (! $coverUuid) {
                    throw ValidationException::withMessages([
                        'cover_file_uuid' => 'Cover image must be selected when approving and publishing to works.',
                    ]);
                }

                $coverFile = $latestRevision->files()->where('uuid', $coverUuid)->first();
                if (! $coverFile) {
                    throw ValidationException::withMessages([
                        'cover_file_uuid' => 'Selected cover image does not exist in this revision.',
                    ]);
                }

                // Reset existing covers in this revision
                $latestRevision->files()->update(['is_cover' => false]);

                // Mark selected cover and approve all revision files for public gallery
                $coverFile->update([
                    'is_cover' => true,
                    'is_approved_for_public' => true,
                ]);
                $latestRevision->files()->where('id', '!=', $coverFile->id)->update([
                    'is_approved_for_public' => true,
                ]);

                $submission->update([
                    'status' => 'approved',
                    'is_published_to_works' => true,
                    'published_at' => now(),
                ]);
            } elseif ($decision === 'approve_only') {
                $submission->update([
                    'status' => 'approved',
                    'is_published_to_works' => false,
                ]);
            } elseif ($decision === 'reject') {
                $submission->update([
                    'status' => 'rejected',
                ]);
            }

            // Automatic certificate eligibility trigger for project-required rounds
            if (in_array($decision, ['approve_and_publish', 'approve_only']) && $submission->round->is_project_required) {
                app(\App\Services\CertificateIssuanceService::class)->handleProjectApproval($submission);
            }

            ProjectReviewLog::create([
                'submission_id' => $submission->id,
                'revision_id' => $latestRevision->id,
                'admin_id' => $admin->id,
                'decision' => $decision,
                'admin_feedback' => $feedback,
                'reviewed_at' => now(),
            ]);

            AuditLog::record($admin, 'project_reviewed', $submission, $oldValues, [
                'decision' => $decision,
                'status' => $submission->status,
                'is_published_to_works' => $submission->is_published_to_works,
            ]);

            return $submission->fresh(['latestRevision.files', 'reviewLogs', 'round', 'user']);
        });
    }

    /**
     * Grant an individual deadline extension to a student for project submission.
     */
    public function grantIndividualExtension(
        User $admin,
        StudentProjectSubmission $submission,
        Carbon $extendedDeadlineAt,
        ?string $reason = null
    ): StudentProjectSubmission {
        return DB::transaction(function () use ($admin, $submission, $extendedDeadlineAt, $reason) {
            $submission = StudentProjectSubmission::where('id', $submission->id)
                ->lockForUpdate()
                ->first();

            $oldDeadline = $submission->individual_deadline_extension;

            $submission->update([
                'individual_deadline_extension' => $extendedDeadlineAt,
                'extended_by_admin_id' => $admin->id,
                'extension_reason' => $reason,
            ]);

            AuditLog::record($admin, 'submission_deadline_extended', $submission, [
                'individual_deadline_extension' => $oldDeadline,
            ], [
                'individual_deadline_extension' => $extendedDeadlineAt->toIso8601String(),
                'extension_reason' => $reason,
            ]);

            return $submission;
        });
    }

    /**
     * Grant an individual deadline extension for an enrolled student by student and round.
     * Persists on RoundEnrollment directly, without creating any preliminary student submission drafts.
     */
    public function grantExtensionForStudent(
        User $admin,
        Round $round,
        User $student,
        Carbon $extendedDeadlineAt,
        ?string $reason = null
    ): RoundEnrollment {
        // Ensure student has active enrollment in the round
        $enrollment = RoundEnrollment::where('round_id', $round->id)
            ->where('user_id', $student->id)
            ->first();

        if (! $enrollment || ! $enrollment->isActive()) {
            throw ValidationException::withMessages([
                'student' => 'Student is not actively enrolled in this round.',
            ]);
        }

        return DB::transaction(function () use ($admin, $round, $student, $enrollment, $extendedDeadlineAt, $reason) {
            $enrollment = RoundEnrollment::where('id', $enrollment->id)->lockForUpdate()->first();
            $oldDeadline = $enrollment->individual_deadline_extension;

            $enrollment->update([
                'individual_deadline_extension' => $extendedDeadlineAt,
                'extended_by_admin_id' => $admin->id,
                'extension_reason' => $reason,
            ]);

            AuditLog::record($admin, 'enrollment_deadline_extended', $enrollment, [
                'individual_deadline_extension' => $oldDeadline,
            ], [
                'individual_deadline_extension' => $extendedDeadlineAt->toIso8601String(),
                'extension_reason' => $reason,
            ]);

            // If a project submission already exists, sync it as well
            $submission = StudentProjectSubmission::where('round_id', $round->id)
                ->where('user_id', $student->id)
                ->first();

            if ($submission) {
                $submission->update([
                    'individual_deadline_extension' => $extendedDeadlineAt,
                    'extended_by_admin_id' => $admin->id,
                    'extension_reason' => $reason,
                ]);
            }

            return $enrollment;
        });
    }

    /**
     * Reopen a submission for student resubmission, respecting remaining resubmissions.
     */
    public function reopenSubmission(
        User $admin,
        StudentProjectSubmission $submission,
        ?string $reason = null
    ): StudentProjectSubmission {
        return DB::transaction(function () use ($admin, $submission, $reason) {
            $submission = StudentProjectSubmission::where('id', $submission->id)
                ->lockForUpdate()
                ->first();

            if (! $submission->canResubmit()) {
                throw ValidationException::withMessages([
                    'submission' => 'Cannot reopen submission: maximum resubmission allowance has been exhausted.',
                ]);
            }

            $oldStatus = $submission->status;

            // Reopen marks as rejected so student can resubmit next revision
            $submission->update([
                'status' => 'rejected',
            ]);

            AuditLog::record($admin, 'submission_reopened', $submission, [
                'status' => $oldStatus,
            ], [
                'status' => 'rejected',
                'reason' => $reason,
            ]);

            return $submission;
        });
    }

    /**
     * Unpublish or toggle publication of a submission in the public showcase gallery.
     */
    public function toggleGalleryPublication(
        User $admin,
        StudentProjectSubmission $submission,
        bool $publish
    ): StudentProjectSubmission {
        return DB::transaction(function () use ($admin, $submission, $publish) {
            $submission = StudentProjectSubmission::where('id', $submission->id)
                ->lockForUpdate()
                ->first();

            if ($publish && $submission->status !== 'approved') {
                throw ValidationException::withMessages([
                    'status' => 'لا يمكن نشر مشروع لم تتم الموافقة عليه واعتماده أولاً.',
                ]);
            }

            $oldPublished = (bool) $submission->is_published_to_works;

            $submission->update([
                'is_published_to_works' => $publish,
                'published_at' => $publish ? now() : null,
            ]);

            AuditLog::record(
                $admin,
                $publish ? 'project.published_to_gallery' : 'project.unpublished_from_gallery',
                $submission,
                ['is_published_to_works' => $oldPublished],
                ['is_published_to_works' => $publish]
            );

            return $submission;
        });
    }
}
