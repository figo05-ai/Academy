<?php

namespace Tests\Feature;

use App\Models\Course;
use App\Models\ProjectSubmissionFile;
use App\Models\ProjectSubmissionRevision;
use App\Models\Round;
use App\Models\RoundEnrollment;
use App\Models\RoundProjectRequirement;
use App\Models\StudentProjectSubmission;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Tests\TestCase;

class Phase02c3Step1RegressionTest extends TestCase
{
    use RefreshDatabase;

    protected User $supervisor;
    protected User $student;
    protected Course $course;
    protected Round $round;
    protected RoundProjectRequirement $requirement;

    protected function setUp(): void
    {
        parent::setUp();

        \Illuminate\Support\Facades\Storage::fake('contabo_s3');

        $this->supervisor = User::factory()->create([
            'name' => 'Supervisor Eng',
            'email' => 'supervisor@regression.com',
            'is_admin' => true,
        ]);

        $this->student = User::factory()->create([
            'name' => 'Student Eng',
            'email' => 'student@regression.com',
            'is_admin' => false,
        ]);

        $this->course = Course::create([
            'title' => 'Advanced Landscape Design',
            'description' => 'Course description',
            'price' => 1000,
        ]);
        $this->supervisor->assignedCourses()->attach($this->course->id, [
            'assigned_by_admin_id' => $this->supervisor->id,
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        $this->round = Round::create([
            'course_id' => $this->course->id,
            'created_by_admin_id' => $this->supervisor->id,
            'round_number' => 10,
            'title' => 'Regression Round 10',
            'type' => 'online',
            'capacity' => 25,
            'enrolled_count' => 1,
            'status' => 'active',
            'is_project_required' => true,
            'start_date' => now()->subDays(10),
            'end_date' => now()->addDays(20),
        ]);

        $this->requirement = RoundProjectRequirement::create([
            'round_id' => $this->round->id,
            'title' => 'Final Graduation Project',
            'description' => 'Landscape Architecture Portfolio',
            'required_images_count' => 2,
            'max_optional_images_count' => 2,
            'min_images' => 2,
            'max_images' => 4,
            'max_resubmissions' => 2,
            'submissions_open_at' => now()->subDays(5),
            'submissions_close_at' => now()->addDays(5),
        ]);

        RoundEnrollment::create([
            'round_id' => $this->round->id,
            'user_id' => $this->student->id,
            'status' => 'active',
            'enrollment_type' => 'manual_admin',
            'enrolled_at' => now()->subDays(10),
        ]);
    }

    public function test_initial_submission_does_not_consume_resubmission_attempts(): void
    {
        // Initial submission
        $response = $this->actingAs($this->student)->postJson("/api/v1/rounds/{$this->round->uuid}/projects", [
            'project_title' => 'Initial Masterpiece',
            'images' => [
                UploadedFile::fake()->image('img1.jpg', 1200, 800),
                UploadedFile::fake()->image('img2.jpg', 1200, 800),
            ],
        ]);

        $response->assertStatus(201);

        $submission = StudentProjectSubmission::where('round_id', $this->round->id)
            ->where('user_id', $this->student->id)
            ->first();

        $this->assertNotNull($submission);
        $this->assertEquals(1, $submission->current_revision_number);
        // Initial submission must NOT consume resubmission attempts
        $this->assertEquals(2, $submission->remainingResubmissions());
        $this->assertTrue($submission->canResubmit());

        // Reject without feedback (feedback is optional)
        $reviewRes = $this->actingAs($this->supervisor)->postJson("/api/v1/admin/submissions/{$submission->uuid}/review", [
            'decision' => 'reject',
            // No admin_feedback passed -> must succeed because feedback is optional
        ]);
        $reviewRes->assertStatus(200);

        $submission->refresh();
        $this->assertEquals('rejected', $submission->status);
        $this->assertEquals(2, $submission->remainingResubmissions());

        // Now perform actual resubmission (Revision 2)
        $resubmitRes = $this->actingAs($this->student)->postJson("/api/v1/rounds/{$this->round->uuid}/projects", [
            'project_title' => 'Revised Masterpiece',
            'images' => [
                UploadedFile::fake()->image('rev1.jpg', 1200, 800),
                UploadedFile::fake()->image('rev2.jpg', 1200, 800),
            ],
        ]);
        $resubmitRes->assertStatus(201);

        $submission->refresh();
        $this->assertEquals(2, $submission->current_revision_number);
        // Now 1 attempt consumed -> 1 remaining
        $this->assertEquals(1, $submission->remainingResubmissions());
        $this->assertTrue($submission->canResubmit());
    }

    public function test_previously_approved_public_revisions_remain_visible_in_gallery_while_replacement_is_pending(): void
    {
        // 1. Initial submission
        $this->actingAs($this->student)->postJson("/api/v1/rounds/{$this->round->uuid}/projects", [
            'project_title' => 'Approved First Revision',
            'images' => [
                UploadedFile::fake()->image('img1.jpg', 1200, 800),
                UploadedFile::fake()->image('img2.jpg', 1200, 800),
            ],
        ])->assertStatus(201);

        $submission = StudentProjectSubmission::where('round_id', $this->round->id)
            ->where('user_id', $this->student->id)
            ->first();

        $coverFile = $submission->latestRevision->files()->first();

        // 2. Approve and publish Revision 1
        $this->actingAs($this->supervisor)->postJson("/api/v1/admin/submissions/{$submission->uuid}/review", [
            'decision' => 'approve_and_publish',
            'cover_file_uuid' => $coverFile->uuid,
        ])->assertStatus(200);

        // Verify public gallery shows Revision 1
        $galleryBefore = $this->getJson('/api/v1/gallery/projects');
        $galleryBefore->assertStatus(200);
        $galleryBefore->assertJsonFragment(['project_title' => 'Approved First Revision']);

        // 3. Reject to allow student resubmission
        $submission->update(['status' => 'rejected']);

        // 4. Student submits replacement Revision 2
        $this->actingAs($this->student)->postJson("/api/v1/rounds/{$this->round->uuid}/projects", [
            'project_title' => 'Pending Replacement Revision 2',
            'images' => [
                UploadedFile::fake()->image('rev1.jpg', 1200, 800),
                UploadedFile::fake()->image('rev2.jpg', 1200, 800),
            ],
        ])->assertStatus(201);

        $submission->refresh();
        $this->assertEquals('resubmitted', $submission->status);
        $this->assertEquals(2, $submission->current_revision_number);

        // 5. Verify public gallery STILL displays the previously approved revision
        $galleryWhilePending = $this->getJson('/api/v1/gallery/projects');
        $galleryWhilePending->assertStatus(200);
        // It must still include the previously approved project with Revision 1 details
        $galleryWhilePending->assertJsonFragment(['project_title' => 'Approved First Revision']);
    }
}
