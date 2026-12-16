<?php

namespace Tests\Feature;

use App\Models\Course;
use App\Models\Round;
use App\Models\RoundEnrollment;
use App\Models\RoundProjectRequirement;
use App\Models\StudentProjectSubmission;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class Batch3StudentAndOperationalBatchTest extends TestCase
{
    use RefreshDatabase;

    protected User $supervisor;
    protected User $student;
    protected Course $course;
    protected Round $round;

    protected function setUp(): void
    {
        parent::setUp();

        $this->supervisor = User::factory()->create([
            'name' => 'Supervisor User',
            'email' => 'supervisor@academy.test',
            'is_admin' => true,
            'is_supervisor' => true,
            'is_active' => true,
        ]);

        $this->student = User::factory()->create([
            'name' => 'Ahmed Student',
            'email' => 'student@academy.test',
            'password' => Hash::make('password123'),
            'official_english_name' => 'Ahmed Student',
            'is_admin' => false,
            'is_active' => true,
            'is_english_name_locked' => false,
        ]);

        $this->course = Course::create([
            'title' => 'Photoshop AI Course',
            'description' => 'Course description',
            'price' => 300,
        ]);

        $this->round = Round::create([
            'course_id' => $this->course->id,
            'round_number' => 1,
            'title' => 'Round 1',
            'type' => 'online',
            'status' => 'active',
            'start_date' => now()->toDateString(),
            'end_date' => now()->addMonths(2)->toDateString(),
            'is_project_required' => true,
            'created_by_admin_id' => $this->supervisor->id,
            'capacity' => 20,
            'enrolled_count' => 1,
        ]);

        RoundEnrollment::create([
            'round_id' => $this->round->id,
            'user_id' => $this->student->id,
            'enrollment_type' => 'manual_admin',
            'status' => 'active',
            'enrolled_at' => now(),
        ]);
    }

    public function test_public_courses_catalog_endpoint(): void
    {
        // Unauthenticated request
        $res = $this->getJson('/api/v1/courses');
        $res->assertStatus(200);
        $res->assertJsonPath('success', true);
        $res->assertJsonFragment([
            'title' => 'Photoshop AI Course',
            'price' => 300,
            'is_enrolled' => false,
        ]);

        // Authenticated request with enrolled student
        Sanctum::actingAs($this->student);
        $resAuth = $this->getJson('/api/v1/courses');
        $resAuth->assertStatus(200);
        $resAuth->assertJsonFragment([
            'title' => 'Photoshop AI Course',
            'is_enrolled' => true,
        ]);
    }

    public function test_student_profile_update_and_name_lock(): void
    {
        Sanctum::actingAs($this->student);

        // Valid update
        $res = $this->putJson('/api/v1/auth/profile', [
            'name' => 'Ahmed M. Student',
            'official_english_name' => 'Ahmed Mohamed Student',
        ]);

        $res->assertStatus(200);
        $this->assertDatabaseHas('users', [
            'id' => $this->student->id,
            'name' => 'Ahmed M. Student',
            'official_english_name' => 'Ahmed Mohamed Student',
        ]);

        // Lock English name
        $this->student->forceFill(['is_english_name_locked' => true])->save();

        // Attempting to change locked English name fails with 422
        $resLocked = $this->putJson('/api/v1/auth/profile', [
            'official_english_name' => 'Different Name',
        ]);
        $resLocked->assertStatus(422);
    }

    public function test_gallery_publication_toggle(): void
    {
        $requirement = RoundProjectRequirement::create([
            'round_id' => $this->round->id,
            'title' => 'Final Project',
            'description' => 'Test project requirement',
            'required_images_count' => 2,
            'max_optional_images_count' => 2,
            'max_resubmissions' => 2,
            'grace_period_days' => 3,
            'submissions_open_at' => now()->subDay(),
            'submissions_close_at' => now()->addDays(7),
            'grace_period_ends_at' => now()->addDays(10),
            'is_active' => true,
        ]);

        $submission = StudentProjectSubmission::create([
            'round_id' => $this->round->id,
            'user_id' => $this->student->id,
            'project_requirement_id' => $requirement->id,
            'status' => 'approved',
            'is_published_to_works' => true,
            'published_at' => now(),
            'current_revision_number' => 1,
            'max_allowed_revisions' => 3,
        ]);

        // Student cannot unpublish
        Sanctum::actingAs($this->student);
        $resStudent = $this->postJson("/api/v1/admin/submissions/{$submission->uuid}/toggle-publication", [
            'is_published' => false,
        ]);
        $resStudent->assertStatus(403);

        // Supervisor unpublishes
        Sanctum::actingAs($this->supervisor);
        $resSupervisor = $this->postJson("/api/v1/admin/submissions/{$submission->uuid}/toggle-publication", [
            'is_published' => false,
        ]);
        $resSupervisor->assertStatus(200);
        $resSupervisor->assertJsonPath('is_published_to_works', false);

        $this->assertDatabaseHas('student_project_submissions', [
            'id' => $submission->id,
            'is_published_to_works' => false,
        ]);
    }

    public function test_admin_overview_returns_system_health(): void
    {
        Sanctum::actingAs($this->supervisor);

        $res = $this->getJson('/api/v1/admin/academy/overview');
        $res->assertStatus(200);
        $res->assertJsonStructure([
            'is_supervisor',
            'stats',
            'warnings',
            'recent_audit_logs',
            'courses',
            'system_health' => [
                'database' => ['status', 'name', 'latency_ms'],
                'storage' => ['status', 'disk'],
                'queue_worker' => ['status', 'pending_jobs', 'failed_jobs'],
                'cad_licensing' => ['status', 'active_licenses'],
                'runtime' => ['php_version', 'laravel_version', 'memory_usage_mb'],
            ],
        ]);
    }
}
