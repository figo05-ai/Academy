<?php

namespace Tests\Feature;

use App\Models\Course;
use App\Models\ProjectSubmissionFile;
use App\Models\Round;
use App\Models\RoundEnrollment;
use App\Models\RoundProjectRequirement;
use App\Models\StudentProjectSubmission;
use App\Models\User;
use App\Services\ProjectSubmissionService;
use Carbon\Carbon;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class GraduationProjectTest extends TestCase
{
    use RefreshDatabase;

    private User $supervisor;
    private User $courseAdminA;
    private User $courseAdminB;
    private User $student1;
    private User $student2;
    private Course $courseA;
    private Course $courseB;
    private Round $roundA;

    protected function setUp(): void
    {
        parent::setUp();

        Storage::fake('contabo_s3');

        // Global Supervisor
        $this->supervisor = User::factory()->create([
            'is_admin' => true,
            'is_supervisor' => true,
            'is_active' => true,
        ]);

        // Course Admin for Course A
        $this->courseAdminA = User::factory()->create([
            'is_admin' => true,
            'is_active' => true,
        ]);

        // Course Admin for Course B
        $this->courseAdminB = User::factory()->create([
            'is_admin' => true,
            'is_active' => true,
        ]);

        // Students
        $this->student1 = User::factory()->create([
            'is_admin' => false,
            'is_active' => true,
        ]);

        $this->student2 = User::factory()->create([
            'is_admin' => false,
            'is_active' => true,
        ]);

        // Courses
        $this->courseA = Course::create([
            'title' => 'Landscape Architecture Mastery',
            'description' => 'Comprehensive technical course',
            'price' => 1200,
        ]);

        $this->courseB = Course::create([
            'title' => 'Exterior 3D Visualization',
            'description' => '3D course',
            'price' => 1500,
        ]);

        // Assign course admins
        $this->courseAdminA->assignedCourses()->attach($this->courseA->id, [
            'assigned_by_admin_id' => $this->supervisor->id,
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        $this->courseAdminB->assignedCourses()->attach($this->courseB->id, [
            'assigned_by_admin_id' => $this->supervisor->id,
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        // Create Round for Course A
        $nowCairo = Carbon::now(ProjectSubmissionService::BUSINESS_TIMEZONE);
        $this->roundA = Round::create([
            'course_id' => $this->courseA->id,
            'round_number' => 1,
            'title' => 'Summer 2026 Round 1',
            'type' => 'online',
            'capacity' => 20,
            'enrolled_count' => 0,
            'status' => 'active',
            'is_project_required' => true,
            'start_date' => $nowCairo->copy()->subDays(10),
            'end_date' => $nowCairo->copy()->addDays(20),
            'created_by_admin_id' => $this->supervisor->id,
        ]);

        // Create Project Requirement for Round A
        RoundProjectRequirement::create([
            'round_id' => $this->roundA->id,
            'title' => 'Villa Landscape Graduation Project',
            'description' => 'Submit complete landscape renders including perspective and master plan.',
            'required_images_count' => 2,
            'max_optional_images_count' => 2,
            'max_resubmissions' => 2,
            'grace_period_days' => 3,
            'grace_period_ends_at' => $nowCairo->copy()->addDays(23),
            'submissions_open_at' => $nowCairo->copy()->subDays(5),
            'submissions_close_at' => $nowCairo->copy()->addDays(20),
        ]);

        // Enroll student1 in roundA
        RoundEnrollment::create([
            'round_id' => $this->roundA->id,
            'user_id' => $this->student1->id,
            'enrollment_type' => 'manual_admin',
            'enrolled_by_admin_id' => $this->supervisor->id,
            'status' => 'active',
            'enrolled_at' => now(),
        ]);
        $this->roundA->increment('enrolled_count');
    }

    public function test_student_can_submit_graduation_project_with_required_and_optional_images(): void
    {
        $response = $this->actingAs($this->student1)->postJson("/api/v1/rounds/{$this->roundA->uuid}/projects", [
            'project_title' => 'Modern Coastal Villa Landscape',
            'student_notes' => 'Completed master plan and 2 perspectives.',
            'images' => [
                UploadedFile::fake()->image('master_plan.jpg', 2000, 1500),
                UploadedFile::fake()->image('perspective_1.jpg', 1920, 1080),
                UploadedFile::fake()->image('perspective_2.png', 1920, 1080),
            ],
        ]);

        $response->assertStatus(201);
        $data = $response->json('data');

        $this->assertNotNull($data['uuid']);
        $this->assertEquals('submitted', $data['status']);
        $this->assertEquals(1, $data['current_revision_number']);
        $this->assertFalse($data['is_published_to_works']);
        $this->assertEquals(3, $data['max_allowed_revisions']); // 1 initial + 2 resubmissions
        $this->assertTrue($data['can_resubmit']);
        $this->assertEquals(2, $data['remaining_resubmissions']);

        // Check revision and files
        $latest = $data['latest_revision'];
        $this->assertEquals(1, $latest['revision_number']);
        $this->assertEquals('Modern Coastal Villa Landscape', $latest['project_title']);
        $this->assertFalse($latest['is_late']);
        $this->assertCount(3, $latest['files']);

        // Verify slot types: 2 required, 1 optional
        $files = $latest['files'];
        $this->assertEquals('required', $files[0]['slot_type']);
        $this->assertEquals('required', $files[1]['slot_type']);
        $this->assertEquals('optional', $files[2]['slot_type']);

        // Verify storage on contabo_s3
        $dbFile = ProjectSubmissionFile::where('uuid', $files[0]['uuid'])->first();
        $this->assertNotNull($dbFile);
        $this->assertEquals('contabo_s3', $dbFile->storage_disk);
        $this->assertTrue(Storage::disk('contabo_s3')->exists($dbFile->storage_path));
    }

    public function test_submission_fails_if_uploaded_images_fewer_than_required_count(): void
    {
        $response = $this->actingAs($this->student1)->postJson("/api/v1/rounds/{$this->roundA->uuid}/projects", [
            'project_title' => 'Incomplete Project',
            'images' => [
                UploadedFile::fake()->image('single_file.jpg', 1000, 1000),
            ],
        ]);

        $response->assertStatus(422);
        $response->assertJsonValidationErrors(['images']);
        $this->assertDatabaseCount('student_project_submissions', 0);
    }

    public function test_submission_fails_if_uploaded_images_exceed_maximum_allowed(): void
    {
        // Max allowed is 2 required + 2 optional = 4. Upload 5 files:
        $response = $this->actingAs($this->student1)->postJson("/api/v1/rounds/{$this->roundA->uuid}/projects", [
            'project_title' => 'Too Many Images',
            'images' => [
                UploadedFile::fake()->image('img1.jpg', 1000, 1000),
                UploadedFile::fake()->image('img2.jpg', 1000, 1000),
                UploadedFile::fake()->image('img3.jpg', 1000, 1000),
                UploadedFile::fake()->image('img4.jpg', 1000, 1000),
                UploadedFile::fake()->image('img5.jpg', 1000, 1000),
            ],
        ]);

        $response->assertStatus(422);
        $response->assertJsonValidationErrors(['images']);
        $this->assertDatabaseCount('student_project_submissions', 0);
    }

    public function test_student_cannot_submit_draft_or_empty_submission(): void
    {
        $response = $this->actingAs($this->student1)->postJson("/api/v1/rounds/{$this->roundA->uuid}/projects", [
            'project_title' => 'Empty Project Draft',
        ]);

        $response->assertStatus(422);
        $response->assertJsonValidationErrors(['images']);
        $this->assertDatabaseCount('student_project_submissions', 0);
    }

    public function test_revision_locks_while_pending_review_preventing_resubmission(): void
    {
        // Submit initial revision
        $this->actingAs($this->student1)->postJson("/api/v1/rounds/{$this->roundA->uuid}/projects", [
            'project_title' => 'Initial Attempt',
            'images' => [
                UploadedFile::fake()->image('img1.jpg', 1000, 1000),
                UploadedFile::fake()->image('img2.jpg', 1000, 1000),
            ],
        ])->assertStatus(201);

        // Immediate resubmission while status is submitted
        $resubmit = $this->actingAs($this->student1)->postJson("/api/v1/rounds/{$this->roundA->uuid}/projects", [
            'project_title' => 'Second Attempt While Pending',
            'images' => [
                UploadedFile::fake()->image('img1.jpg', 1000, 1000),
                UploadedFile::fake()->image('img2.jpg', 1000, 1000),
            ],
        ]);

        $resubmit->assertStatus(422);
        $resubmit->assertJsonValidationErrors(['submission']);
    }

    public function test_submission_in_grace_period_is_accepted_and_marked_as_late(): void
    {
        $nowCairo = Carbon::now(ProjectSubmissionService::BUSINESS_TIMEZONE);

        // Set deadline in past, but grace period ends in future
        $this->roundA->projectRequirement->update([
            'submissions_open_at' => $nowCairo->copy()->subDays(10),
            'submissions_close_at' => $nowCairo->copy()->subDays(1),
            'grace_period_ends_at' => $nowCairo->copy()->addDays(2),
        ]);

        $response = $this->actingAs($this->student1)->postJson("/api/v1/rounds/{$this->roundA->uuid}/projects", [
            'project_title' => 'Late Grace Period Project',
            'images' => [
                UploadedFile::fake()->image('img1.jpg', 1000, 1000),
                UploadedFile::fake()->image('img2.jpg', 1000, 1000),
            ],
        ]);

        $response->assertStatus(201);
        $data = $response->json('data');
        $this->assertTrue($data['latest_revision']['is_late']);
    }

    public function test_submission_after_deadline_and_grace_period_rejected_without_extension(): void
    {
        $nowCairo = Carbon::now(ProjectSubmissionService::BUSINESS_TIMEZONE);

        // Expire deadline and grace period
        $this->roundA->projectRequirement->update([
            'submissions_open_at' => $nowCairo->copy()->subDays(15),
            'submissions_close_at' => $nowCairo->copy()->subDays(5),
            'grace_period_ends_at' => $nowCairo->copy()->subDays(2),
        ]);

        $response = $this->actingAs($this->student1)->postJson("/api/v1/rounds/{$this->roundA->uuid}/projects", [
            'project_title' => 'Expired Project',
            'images' => [
                UploadedFile::fake()->image('img1.jpg', 1000, 1000),
                UploadedFile::fake()->image('img2.jpg', 1000, 1000),
            ],
        ]);

        $response->assertStatus(422);
        $response->assertJsonValidationErrors(['deadline']);
    }

    public function test_individual_deadline_extension_permits_submission_after_grace_period(): void
    {
        $nowCairo = Carbon::now(ProjectSubmissionService::BUSINESS_TIMEZONE);

        // Expire deadline and grace period
        $this->roundA->projectRequirement->update([
            'submissions_open_at' => $nowCairo->copy()->subDays(15),
            'submissions_close_at' => $nowCairo->copy()->subDays(5),
            'grace_period_ends_at' => $nowCairo->copy()->subDays(2),
        ]);

        // Course admin grants individual deadline extension for student1
        $futureExtension = $nowCairo->copy()->addDays(3);
        $extResponse = $this->actingAs($this->courseAdminA)->postJson("/api/v1/admin/rounds/{$this->roundA->uuid}/extend-student", [
            'student_uuid' => $this->student1->uuid,
            'extended_deadline_at' => $futureExtension->toIso8601String(),
            'extension_reason' => 'Medical emergency granted by course supervisor.',
        ]);
        $extResponse->assertStatus(200);
        // CRITICAL CHECK: Verify no student draft or submission record exists before actual submission
        $this->assertDatabaseCount('student_project_submissions', 0);

        // Student submits project using extension
        $response = $this->actingAs($this->student1)->postJson("/api/v1/rounds/{$this->roundA->uuid}/projects", [
            'project_title' => 'Project with Extension',
            'images' => [
                UploadedFile::fake()->image('img1.jpg', 1000, 1000),
                UploadedFile::fake()->image('img2.jpg', 1000, 1000),
            ],
        ]);

        $response->assertStatus(201);
        $data = $response->json('data');
        $this->assertTrue($data['latest_revision']['is_late']);
        $this->assertEquals(1, $data['current_revision_number']);
        $this->assertEquals('Medical emergency granted by course supervisor.', $data['extension_reason']);
    }

    public function test_closed_round_accepts_project_submissions_during_valid_submission_window(): void
    {
        // Round is closed (e.g. lectures ended), but submission window is still open
        $this->roundA->update(['status' => 'closed', 'closed_at' => now()]);

        $response = $this->actingAs($this->student1)->postJson("/api/v1/rounds/{$this->roundA->uuid}/projects", [
            'project_title' => 'Project for Closed Round',
            'images' => [
                UploadedFile::fake()->image('img1.jpg', 1000, 1000),
                UploadedFile::fake()->image('img2.jpg', 1000, 1000),
            ],
        ]);

        $response->assertStatus(201);
    }

    public function test_archived_round_strictly_rejects_project_submissions(): void
    {
        $this->roundA->update(['status' => 'archived']);

        $response = $this->actingAs($this->student1)->postJson("/api/v1/rounds/{$this->roundA->uuid}/projects", [
            'project_title' => 'Project for Archived Round',
            'images' => [
                UploadedFile::fake()->image('img1.jpg', 1000, 1000),
                UploadedFile::fake()->image('img2.jpg', 1000, 1000),
            ],
        ]);

        $response->assertStatus(422);
        $response->assertJsonValidationErrors(['round']);
    }

    public function test_cancelled_enrollment_cannot_submit_project(): void
    {
        $enrollment = RoundEnrollment::where('round_id', $this->roundA->id)
            ->where('user_id', $this->student1->id)
            ->first();
        $enrollment->update(['status' => 'cancelled']);

        $response = $this->actingAs($this->student1)->postJson("/api/v1/rounds/{$this->roundA->uuid}/projects", [
            'project_title' => 'Project for Cancelled Enrollment',
            'images' => [
                UploadedFile::fake()->image('img1.jpg', 1000, 1000),
                UploadedFile::fake()->image('img2.jpg', 1000, 1000),
            ],
        ]);

        $response->assertStatus(422);
        $response->assertJsonValidationErrors(['enrollment']);
    }

    public function test_student_resubmission_limits_enforced_strictly(): void
    {
        // max_resubmissions = 2. Total allowed revisions = 3 (1 initial + 2 resubmissions).
        // 1. Initial submission (Revision 1)
        $sub1 = $this->actingAs($this->student1)->postJson("/api/v1/rounds/{$this->roundA->uuid}/projects", [
            'project_title' => 'Revision 1',
            'images' => [
                UploadedFile::fake()->image('r1_1.jpg', 1000, 1000),
                UploadedFile::fake()->image('r1_2.jpg', 1000, 1000),
            ],
        ]);
        $sub1->assertStatus(201);
        $submissionUuid = $sub1->json('data.uuid');

        // Admin rejects Revision 1
        $this->actingAs($this->courseAdminA)->postJson("/api/v1/admin/submissions/{$submissionUuid}/review", [
            'decision' => 'reject',
            'admin_feedback' => 'Please adjust scale and planting plan.',
        ])->assertStatus(200);

        // 2. Resubmission 1 (Revision 2)
        $sub2 = $this->actingAs($this->student1)->postJson("/api/v1/rounds/{$this->roundA->uuid}/projects", [
            'project_title' => 'Revision 2',
            'images' => [
                UploadedFile::fake()->image('r2_1.jpg', 1000, 1000),
                UploadedFile::fake()->image('r2_2.jpg', 1000, 1000),
            ],
        ]);
        $sub2->assertStatus(201);
        $this->assertEquals(2, $sub2->json('data.current_revision_number'));
        $this->assertEquals('resubmitted', $sub2->json('data.status'));
        $this->assertEquals(1, $sub2->json('data.remaining_resubmissions'));

        // Admin rejects Revision 2
        $this->actingAs($this->courseAdminA)->postJson("/api/v1/admin/submissions/{$submissionUuid}/review", [
            'decision' => 'reject',
            'admin_feedback' => 'Still missing elevation details.',
        ])->assertStatus(200);

        // 3. Resubmission 2 (Revision 3 - last allowed)
        $sub3 = $this->actingAs($this->student1)->postJson("/api/v1/rounds/{$this->roundA->uuid}/projects", [
            'project_title' => 'Revision 3 Final',
            'images' => [
                UploadedFile::fake()->image('r3_1.jpg', 1000, 1000),
                UploadedFile::fake()->image('r3_2.jpg', 1000, 1000),
            ],
        ]);
        $sub3->assertStatus(201);
        $this->assertEquals(3, $sub3->json('data.current_revision_number'));
        $this->assertEquals(0, $sub3->json('data.remaining_resubmissions'));
        $this->assertFalse($sub3->json('data.can_resubmit'));

        // Admin rejects Revision 3
        $this->actingAs($this->courseAdminA)->postJson("/api/v1/admin/submissions/{$submissionUuid}/review", [
            'decision' => 'reject',
            'admin_feedback' => 'Final rejection.',
        ])->assertStatus(200);

        // 4. Attempting Revision 4 (exceeds limit)
        $sub4 = $this->actingAs($this->student1)->postJson("/api/v1/rounds/{$this->roundA->uuid}/projects", [
            'project_title' => 'Revision 4 Disallowed',
            'images' => [
                UploadedFile::fake()->image('r4_1.jpg', 1000, 1000),
                UploadedFile::fake()->image('r4_2.jpg', 1000, 1000),
            ],
        ]);
        $sub4->assertStatus(422);
        $sub4->assertJsonValidationErrors(['resubmission']);
    }

    public function test_admin_can_approve_and_publish_with_cover_image_selection(): void
    {
        $submit = $this->actingAs($this->student1)->postJson("/api/v1/rounds/{$this->roundA->uuid}/projects", [
            'project_title' => 'Palatial Landscape',
            'images' => [
                UploadedFile::fake()->image('render_a.jpg', 1920, 1080),
                UploadedFile::fake()->image('render_b.jpg', 1920, 1080),
            ],
        ]);
        $submit->assertStatus(201);

        $submissionUuid = $submit->json('data.uuid');
        $files = $submit->json('data.latest_revision.files');
        $coverUuid = $files[1]['uuid']; // Choose second image as cover

        $review = $this->actingAs($this->courseAdminA)->postJson("/api/v1/admin/submissions/{$submissionUuid}/review", [
            'decision' => 'approve_and_publish',
            'cover_file_uuid' => $coverUuid,
            'admin_feedback' => 'Exceptional landscape renders! Approved for public works gallery.',
        ]);

        $review->assertStatus(200);
        $data = $review->json('data');
        $this->assertEquals('approved', $data['status']);
        $this->assertTrue($data['is_published_to_works']);
        $this->assertNotNull($data['published_at']);

        // Verify DB files status
        $coverFile = ProjectSubmissionFile::where('uuid', $coverUuid)->first();
        $this->assertTrue($coverFile->is_cover);
        $this->assertTrue($coverFile->is_approved_for_public);

        $otherFile = ProjectSubmissionFile::where('uuid', $files[0]['uuid'])->first();
        $this->assertFalse($otherFile->is_cover);
        $this->assertTrue($otherFile->is_approved_for_public);
    }

    public function test_admin_can_approve_only_without_publishing(): void
    {
        $submit = $this->actingAs($this->student1)->postJson("/api/v1/rounds/{$this->roundA->uuid}/projects", [
            'project_title' => 'Private Client Landscape',
            'images' => [
                UploadedFile::fake()->image('render_a.jpg', 1920, 1080),
                UploadedFile::fake()->image('render_b.jpg', 1920, 1080),
            ],
        ]);
        $submissionUuid = $submit->json('data.uuid');

        $review = $this->actingAs($this->courseAdminA)->postJson("/api/v1/admin/submissions/{$submissionUuid}/review", [
            'decision' => 'approve_only',
            'admin_feedback' => 'Approved privately per NDA.',
        ]);

        $review->assertStatus(200);
        $data = $review->json('data');
        $this->assertEquals('approved', $data['status']);
        $this->assertFalse($data['is_published_to_works']);
    }

    public function test_previous_approved_version_remains_published_while_new_resubmission_is_pending(): void
    {
        // 1. Submit Revision 1
        $submit = $this->actingAs($this->student1)->postJson("/api/v1/rounds/{$this->roundA->uuid}/projects", [
            'project_title' => 'Version 1 Published',
            'images' => [
                UploadedFile::fake()->image('v1_a.jpg', 1920, 1080),
                UploadedFile::fake()->image('v1_b.jpg', 1920, 1080),
            ],
        ]);
        $submissionUuid = $submit->json('data.uuid');
        $v1CoverUuid = $submit->json('data.latest_revision.files.0.uuid');

        // 2. Admin approves and publishes Revision 1
        $this->actingAs($this->courseAdminA)->postJson("/api/v1/admin/submissions/{$submissionUuid}/review", [
            'decision' => 'approve_and_publish',
            'cover_file_uuid' => $v1CoverUuid,
        ])->assertStatus(200);

        // 3. Admin reopens submission so student can upload enhanced renders
        $this->actingAs($this->courseAdminA)->postJson("/api/v1/admin/submissions/{$submissionUuid}/reopen", [
            'reason' => 'Student requested to submit high-poly render enhancement.',
        ])->assertStatus(200);

        // 4. Student submits Revision 2
        $resubmit = $this->actingAs($this->student1)->postJson("/api/v1/rounds/{$this->roundA->uuid}/projects", [
            'project_title' => 'Version 2 Enhanced Renders',
            'images' => [
                UploadedFile::fake()->image('v2_a.jpg', 1920, 1080),
                UploadedFile::fake()->image('v2_b.jpg', 1920, 1080),
            ],
        ]);
        $resubmit->assertStatus(201);
        $v2CoverUuid = $resubmit->json('data.latest_revision.files.0.uuid');

        // Revision 1 cover file is still approved for public!
        $v1File = ProjectSubmissionFile::where('uuid', $v1CoverUuid)->first();
        $this->assertTrue($v1File->is_approved_for_public);

        // Revision 2 file is pending and not yet approved for public!
        $v2File = ProjectSubmissionFile::where('uuid', $v2CoverUuid)->first();
        $this->assertFalse($v2File->is_approved_for_public);
    }

    public function test_secure_file_streaming_endpoint_authorization(): void
    {
        $submit = $this->actingAs($this->student1)->postJson("/api/v1/rounds/{$this->roundA->uuid}/projects", [
            'project_title' => 'Security Test Asset',
            'images' => [
                UploadedFile::fake()->image('secure_img.jpg', 1920, 1080),
                UploadedFile::fake()->image('secure_img2.jpg', 1920, 1080),
            ],
        ]);
        $fileUuid = $submit->json('data.latest_revision.files.0.uuid');

        // Unauthenticated access to unpublished file -> 401
        $this->app['auth']->forgetGuards();
        $this->get("/api/v1/projects/files/{$fileUuid}")->assertStatus(401);

        // Unauthorized student access -> 403
        $this->actingAs($this->student2)->get("/api/v1/projects/files/{$fileUuid}")->assertStatus(403);

        // Unauthorized course admin (Admin for Course B) -> 403
        $this->actingAs($this->courseAdminB)->get("/api/v1/projects/files/{$fileUuid}")->assertStatus(403);

        // Owner student access -> 200
        $this->actingAs($this->student1)->get("/api/v1/projects/files/{$fileUuid}")->assertStatus(200);

        // Authorized course admin access -> 200
        $this->actingAs($this->courseAdminA)->get("/api/v1/projects/files/{$fileUuid}")->assertStatus(200);

        // Global supervisor access -> 200
        $this->actingAs($this->supervisor)->get("/api/v1/projects/files/{$fileUuid}")->assertStatus(200);

        // Make file public
        $dbFile = ProjectSubmissionFile::where('uuid', $fileUuid)->first();
        $dbFile->update(['is_approved_for_public' => true]);

        // Now accessible without authentication -> 200
        $this->app['auth']->forgetGuards();
        $this->get("/api/v1/projects/files/{$fileUuid}")->assertStatus(200);
    }

    public function test_course_scoped_admin_cannot_review_or_extend_submissions_in_other_course(): void
    {
        $submit = $this->actingAs($this->student1)->postJson("/api/v1/rounds/{$this->roundA->uuid}/projects", [
            'project_title' => 'Course A Project',
            'images' => [
                UploadedFile::fake()->image('img1.jpg', 1000, 1000),
                UploadedFile::fake()->image('img2.jpg', 1000, 1000),
            ],
        ]);
        $submissionUuid = $submit->json('data.uuid');

        // Admin B (only assigned to Course B) tries to review Course A submission -> 403
        $review = $this->actingAs($this->courseAdminB)->postJson("/api/v1/admin/submissions/{$submissionUuid}/review", [
            'decision' => 'approve_only',
        ]);
        $review->assertStatus(403);

        // Admin B tries to extend Course A submission -> 403
        $future = Carbon::now(ProjectSubmissionService::BUSINESS_TIMEZONE)->addDays(5);
        $extend = $this->actingAs($this->courseAdminB)->postJson("/api/v1/admin/submissions/{$submissionUuid}/extend", [
            'extended_deadline_at' => $future->toIso8601String(),
        ]);
        $extend->assertStatus(403);

        // Admin B tries to view Course A submissions list -> 403
        $this->actingAs($this->courseAdminB)->getJson("/api/v1/admin/rounds/{$this->roundA->uuid}/submissions")->assertStatus(403);
    }

    public function test_uuid_only_routing_and_no_numeric_ids_leaked(): void
    {
        $submit = $this->actingAs($this->student1)->postJson("/api/v1/rounds/{$this->roundA->uuid}/projects", [
            'project_title' => 'UUID Inspection',
            'images' => [
                UploadedFile::fake()->image('img1.jpg', 1000, 1000),
                UploadedFile::fake()->image('img2.jpg', 1000, 1000),
            ],
        ]);
        $submissionUuid = $submit->json('data.uuid');
        $dbSubmission = StudentProjectSubmission::where('uuid', $submissionUuid)->first();

        // 1. Numeric ID routing returns 404
        $this->actingAs($this->courseAdminA)->getJson("/api/v1/admin/submissions/{$dbSubmission->id}")->assertStatus(404);
        $this->actingAs($this->student1)->getJson("/api/v1/submissions/{$dbSubmission->id}")->assertStatus(404);
        $this->actingAs($this->student1)->postJson("/api/v1/rounds/{$this->roundA->id}/projects", [])->assertStatus(404);

        // 2. Response contains UUIDs and no private storage paths
        $show = $this->actingAs($this->student1)->getJson("/api/v1/submissions/{$submissionUuid}");
        $show->assertStatus(200);

        $jsonStr = $show->getContent();
        $this->assertStringNotContainsString('"id":', $jsonStr);
        $this->assertStringNotContainsString('storage/app', $jsonStr);
        $this->assertStringNotContainsString('contabo_s3', $jsonStr);
        $this->assertStringContainsString($this->student1->uuid, $jsonStr);
        $this->assertStringContainsString($this->roundA->uuid, $jsonStr);
    }

    public function test_project_image_requirements_are_frozen_once_first_submission_exists(): void
    {
        // 1. Before submission, image counts can be updated
        $updateBefore = $this->actingAs($this->courseAdminA)->putJson("/api/v1/admin/rounds/{$this->roundA->uuid}", [
            'project_requirements' => [
                'required_images_count' => 3,
                'max_optional_images_count' => 1,
            ],
        ]);
        $updateBefore->assertStatus(200);

        // 2. Student submits project
        $this->actingAs($this->student1)->postJson("/api/v1/rounds/{$this->roundA->uuid}/projects", [
            'project_title' => 'Freezing Test Project',
            'images' => [
                UploadedFile::fake()->image('img1.jpg', 1000, 1000),
                UploadedFile::fake()->image('img2.jpg', 1000, 1000),
                UploadedFile::fake()->image('img3.jpg', 1000, 1000),
            ],
        ])->assertStatus(201);

        // 3. Admin attempts to modify required_images_count -> 422 frozen
        $updateAfter = $this->actingAs($this->courseAdminA)->putJson("/api/v1/admin/rounds/{$this->roundA->uuid}", [
            'project_requirements' => [
                'required_images_count' => 4,
            ],
        ]);
        $updateAfter->assertStatus(422);
        $updateAfter->assertJsonValidationErrors(['project_requirements.required_images_count']);
    }
}
