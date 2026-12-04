<?php

namespace Tests\Feature;

use App\Models\Course;
use App\Models\Round;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Carbon;
use Tests\TestCase;

class RoundManagementTest extends TestCase
{
    use RefreshDatabase;

    private User $supervisor;
    private User $courseAdmin;
    private User $unassignedAdmin;
    private User $student;
    private Course $courseA;
    private Course $courseB;

    protected function setUp(): void
    {
        parent::setUp();

        // Global Supervisor (is_admin = true, no adminCourseAssignments)
        $this->supervisor = User::factory()->create([
            'is_admin' => true,
            'is_supervisor' => true,
            'is_active' => true,
        ]);

        // Course Admin for Course A
        $this->courseAdmin = User::factory()->create([
            'is_admin' => true,
            'is_active' => true,
        ]);

        // Unassigned Admin
        $this->unassignedAdmin = User::factory()->create([
            'is_admin' => true,
            'is_active' => true,
        ]);

        // Student
        $this->student = User::factory()->create([
            'is_admin' => false,
            'is_active' => true,
        ]);

        $this->courseA = Course::create([
            'title' => 'AutoCAD Landscape Design',
            'description' => 'Comprehensive AutoCAD course',
            'price' => 1000,
        ]);

        $this->courseB = Course::create([
            'title' => '3ds Max Architecture',
            'description' => 'Comprehensive 3ds Max course',
            'price' => 1500,
        ]);

        // Assign courseAdmin to Course A
        $this->courseAdmin->assignedCourses()->attach($this->courseA->id, [
            'assigned_by_admin_id' => $this->supervisor->id,
        ]);
    }

    public function test_supervisor_can_create_round_with_auto_incremented_number_and_project_requirements(): void
    {
        $payload1 = [
            'title' => 'Winter Online Batch 1',
            'type' => 'online',
            'capacity' => 25,
            'is_project_required' => true,
            'start_date' => Carbon::now('Africa/Cairo')->addDays(2)->toIso8601String(),
            'end_date' => Carbon::now('Africa/Cairo')->addDays(30)->toIso8601String(),
            'project_requirements' => [
                'title' => 'Final Landscape Masterplan',
                'description' => 'Submit PDF masterplan and rendered images',
                'required_images_count' => 3,
                'max_optional_images_count' => 5,
                'max_resubmissions' => 2,
                'grace_period_days' => 5,
                'grace_period_ends_at' => Carbon::now('Africa/Cairo')->addDays(35)->toIso8601String(),
                'submissions_open_at' => Carbon::now('Africa/Cairo')->addDays(20)->toIso8601String(),
                'submissions_close_at' => Carbon::now('Africa/Cairo')->addDays(30)->toIso8601String(),
            ],
        ];

        $response1 = $this->actingAs($this->supervisor)
            ->postJson("/api/v1/admin/courses/{$this->courseA->uuid}/rounds", $payload1);

        $response1->assertStatus(201)
            ->assertJsonPath('data.round_number', 1)
            ->assertJsonPath('data.title', 'Winter Online Batch 1')
            ->assertJsonPath('data.type', 'online')
            ->assertJsonPath('data.status', 'draft')
            ->assertJsonPath('data.capacity', 25)
            ->assertJsonPath('data.is_project_required', true)
            ->assertJsonPath('data.project_requirements.required_images_count', 3)
            ->assertJsonPath('data.project_requirements.max_optional_images_count', 5)
            ->assertJsonPath('data.project_requirements.max_resubmissions', 2)
            ->assertJsonMissing(['id' => 1])
            ->assertJsonMissing(['course_id' => $this->courseA->id]);

        $round1Uuid = $response1->json('data.uuid');
        $this->assertNotNull($round1Uuid);

        // Create second round under same course
        $payload2 = [
            'title' => 'Recorded Batch 2',
            'type' => 'recorded',
            'capacity' => 50,
            'is_project_required' => false,
            'start_date' => Carbon::now('Africa/Cairo')->addDays(1)->toIso8601String(),
            'end_date' => Carbon::now('Africa/Cairo')->addDays(60)->toIso8601String(),
        ];

        $response2 = $this->actingAs($this->supervisor)
            ->postJson("/api/v1/admin/courses/{$this->courseA->uuid}/rounds", $payload2);

        $response2->assertStatus(201)
            ->assertJsonPath('data.round_number', 2)
            ->assertJsonPath('data.type', 'recorded')
            ->assertJsonPath('data.is_project_required', false);
    }

    public function test_round_creation_validations_mandatory_capacity_and_project_required(): void
    {
        // Missing capacity & is_project_required & dates
        $response = $this->actingAs($this->supervisor)
            ->postJson("/api/v1/admin/courses/{$this->courseA->uuid}/rounds", [
                'title' => 'Incomplete Round',
                'type' => 'online',
            ]);

        $response->assertStatus(422)
            ->assertJsonValidationErrors(['capacity', 'is_project_required', 'start_date', 'end_date']);

        // Missing project requirements when is_project_required is true
        $responseProject = $this->actingAs($this->supervisor)
            ->postJson("/api/v1/admin/courses/{$this->courseA->uuid}/rounds", [
                'title' => 'Missing Requirements Round',
                'type' => 'online',
                'capacity' => 20,
                'is_project_required' => true,
                'start_date' => Carbon::now('Africa/Cairo')->addDay()->toIso8601String(),
                'end_date' => Carbon::now('Africa/Cairo')->addDays(10)->toIso8601String(),
            ]);

        $responseProject->assertStatus(422)
            ->assertJsonValidationErrors(['project_requirements']);
    }

    public function test_supervisor_and_course_admin_permissions(): void
    {
        // Supervisor can list rounds of any course
        $this->actingAs($this->supervisor)
            ->getJson("/api/v1/admin/courses/{$this->courseA->uuid}/rounds")
            ->assertOk();

        $this->actingAs($this->supervisor)
            ->getJson("/api/v1/admin/courses/{$this->courseB->uuid}/rounds")
            ->assertOk();

        // Course Admin can list rounds of assigned Course A
        $this->actingAs($this->courseAdmin)
            ->getJson("/api/v1/admin/courses/{$this->courseA->uuid}/rounds")
            ->assertOk();

        // Course Admin CANNOT access unassigned Course B
        $this->actingAs($this->courseAdmin)
            ->getJson("/api/v1/admin/courses/{$this->courseB->uuid}/rounds")
            ->assertForbidden();

        // Student receives 403 Forbidden
        $this->actingAs($this->student)
            ->getJson("/api/v1/admin/courses/{$this->courseA->uuid}/rounds")
            ->assertForbidden();
    }

    public function test_only_supervisor_can_assign_or_remove_course_admins(): void
    {
        // Course Admin cannot assign admins (forbidden)
        $this->actingAs($this->courseAdmin)
            ->postJson("/api/v1/admin/courses/{$this->courseA->uuid}/admins", [
                'user_uuid' => $this->unassignedAdmin->uuid,
            ])
            ->assertForbidden();

        // Supervisor can assign admin
        $this->actingAs($this->supervisor)
            ->postJson("/api/v1/admin/courses/{$this->courseA->uuid}/admins", [
                'user_uuid' => $this->unassignedAdmin->uuid,
            ])
            ->assertOk();

        $this->assertTrue($this->courseA->courseAdmins()->where('users.id', $this->unassignedAdmin->id)->exists());

        // Supervisor can remove admin
        $this->actingAs($this->supervisor)
            ->deleteJson("/api/v1/admin/courses/{$this->courseA->uuid}/admins/{$this->unassignedAdmin->uuid}")
            ->assertOk();

        $this->assertFalse($this->courseA->courseAdmins()->where('users.id', $this->unassignedAdmin->id)->exists());
    }

    public function test_round_lifecycle_draft_to_active_close_reopen_archive_restore(): void
    {
        $round = Round::create([
            'course_id' => $this->courseA->id,
            'round_number' => 1,
            'title' => 'Lifecycle Round',
            'type' => 'online',
            'capacity' => 30,
            'status' => 'draft',
            'start_date' => Carbon::now('Africa/Cairo')->addDay(),
            'end_date' => Carbon::now('Africa/Cairo')->addDays(30),
            'is_project_required' => false,
            'created_by_admin_id' => $this->supervisor->id,
        ]);

        // 1. Activate
        $resActivate = $this->actingAs($this->supervisor)
            ->postJson("/api/v1/admin/rounds/{$round->uuid}/activate");

        $resActivate->assertOk()
            ->assertJsonPath('data.status', 'active');
        $this->assertEquals('active', $round->fresh()->status);

        // 2. Close early
        $resClose = $this->actingAs($this->supervisor)
            ->postJson("/api/v1/admin/rounds/{$round->uuid}/close");

        $resClose->assertOk()
            ->assertJsonPath('data.status', 'closed');
        $this->assertEquals('closed', $round->fresh()->status);
        $this->assertNotNull($round->fresh()->closed_at);

        // 3. Reopen with new future end_date
        $newEnd = Carbon::now('Africa/Cairo')->addDays(45)->toIso8601String();
        $resReopen = $this->actingAs($this->supervisor)
            ->postJson("/api/v1/admin/rounds/{$round->uuid}/reopen", [
                'end_date' => $newEnd,
            ]);

        $resReopen->assertOk()
            ->assertJsonPath('data.status', 'active');
        $this->assertEquals('active', $round->fresh()->status);

        // Close again so we can archive
        $round->close();

        // 4. Archive
        $resArchive = $this->actingAs($this->supervisor)
            ->postJson("/api/v1/admin/rounds/{$round->uuid}/archive");

        $resArchive->assertOk()
            ->assertJsonPath('data.status', 'archived');
        $this->assertEquals('archived', $round->fresh()->status);

        // 5. Restore to Closed
        $resRestore = $this->actingAs($this->supervisor)
            ->postJson("/api/v1/admin/rounds/{$round->uuid}/restore");

        $resRestore->assertOk()
            ->assertJsonPath('data.status', 'closed');
        $this->assertEquals('closed', $round->fresh()->status);
    }

    public function test_auto_close_expired_rounds_artisan_command(): void
    {
        // Expired active round
        $expiredRound = Round::create([
            'course_id' => $this->courseA->id,
            'round_number' => 1,
            'title' => 'Expired Round',
            'type' => 'online',
            'capacity' => 20,
            'status' => 'active',
            'start_date' => Carbon::now('Africa/Cairo')->subDays(20),
            'end_date' => Carbon::now('Africa/Cairo')->subMinutes(5),
            'is_project_required' => false,
            'created_by_admin_id' => $this->supervisor->id,
        ]);

        // Future active round
        $futureRound = Round::create([
            'course_id' => $this->courseA->id,
            'round_number' => 2,
            'title' => 'Future Round',
            'type' => 'online',
            'capacity' => 20,
            'status' => 'active',
            'start_date' => Carbon::now('Africa/Cairo')->subDays(5),
            'end_date' => Carbon::now('Africa/Cairo')->addDays(10),
            'is_project_required' => false,
            'created_by_admin_id' => $this->supervisor->id,
        ]);

        $this->artisan('rounds:auto-close')
            ->assertSuccessful();

        $this->assertEquals('closed', $expiredRound->fresh()->status);
        $this->assertNotNull($expiredRound->fresh()->closed_at);
        $this->assertEquals('active', $futureRound->fresh()->status);
    }

    public function test_delete_empty_draft_round_and_prevent_deleting_active_or_non_empty_rounds(): void
    {
        // 1. Empty draft round can be deleted
        $draftRound = Round::create([
            'course_id' => $this->courseA->id,
            'round_number' => 1,
            'title' => 'Empty Draft',
            'type' => 'online',
            'capacity' => 20,
            'status' => 'draft',
            'start_date' => Carbon::now('Africa/Cairo')->addDay(),
            'end_date' => Carbon::now('Africa/Cairo')->addDays(10),
            'is_project_required' => false,
            'created_by_admin_id' => $this->supervisor->id,
        ]);

        $this->actingAs($this->supervisor)
            ->deleteJson("/api/v1/admin/rounds/{$draftRound->uuid}")
            ->assertOk();

        $this->assertDatabaseMissing('rounds', ['id' => $draftRound->id]);

        // 2. Active round cannot be deleted
        $activeRound = Round::create([
            'course_id' => $this->courseA->id,
            'round_number' => 2,
            'title' => 'Active Round',
            'type' => 'online',
            'capacity' => 20,
            'status' => 'active',
            'start_date' => Carbon::now('Africa/Cairo')->addDay(),
            'end_date' => Carbon::now('Africa/Cairo')->addDays(10),
            'is_project_required' => false,
            'created_by_admin_id' => $this->supervisor->id,
        ]);

        $this->actingAs($this->supervisor)
            ->deleteJson("/api/v1/admin/rounds/{$activeRound->uuid}")
            ->assertStatus(422);

        $this->assertDatabaseHas('rounds', ['id' => $activeRound->id]);
    }

    public function test_strict_uuid_routing_resolution(): void
    {
        // Accessing with numeric ID instead of UUID results in 404
        $round = Round::create([
            'course_id' => $this->courseA->id,
            'round_number' => 1,
            'title' => 'UUID Test Round',
            'type' => 'online',
            'capacity' => 20,
            'status' => 'draft',
            'start_date' => Carbon::now('Africa/Cairo')->addDay(),
            'end_date' => Carbon::now('Africa/Cairo')->addDays(10),
            'is_project_required' => false,
            'created_by_admin_id' => $this->supervisor->id,
        ]);

        $this->actingAs($this->supervisor)
            ->getJson("/api/v1/admin/rounds/{$round->id}")
            ->assertNotFound();

        // Accessing with valid UUID returns 200
        $this->actingAs($this->supervisor)
            ->getJson("/api/v1/admin/rounds/{$round->uuid}")
            ->assertOk()
            ->assertJsonPath('data.uuid', $round->uuid)
            ->assertJsonMissing(['id' => $round->id]);
    }
}
