<?php

namespace Tests\Feature;

use App\Models\Course;
use App\Models\Round;
use App\Models\RoundEnrollment;
use App\Models\RoundInvitationLink;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Carbon;
use Illuminate\Support\Str;
use Tests\TestCase;

class InvitationLinkTest extends TestCase
{
    use RefreshDatabase;

    private User $supervisor;
    private User $courseAdmin;
    private User $unassignedAdmin;
    private User $student;
    private Course $courseA;
    private Course $courseB;
    private Round $roundA;
    private Round $roundB;

    protected function setUp(): void
    {
        parent::setUp();

        $this->supervisor = User::factory()->create([
            'is_admin' => true,
            'is_supervisor' => true,
            'is_active' => true,
        ]);

        $this->courseAdmin = User::factory()->create([
            'is_admin' => true,
            'is_active' => true,
        ]);

        $this->unassignedAdmin = User::factory()->create([
            'is_admin' => true,
            'is_active' => true,
        ]);

        $this->student = User::factory()->create([
            'is_admin' => false,
            'is_active' => true,
        ]);

        $this->courseA = Course::create([
            'title' => 'Landscape AutoCAD',
            'price' => 1200,
        ]);

        $this->courseB = Course::create([
            'title' => 'Revit Architecture',
            'price' => 1800,
        ]);

        $this->courseAdmin->assignedCourses()->attach($this->courseA->id, [
            'assigned_by_admin_id' => $this->supervisor->id,
        ]);

        $this->roundA = Round::create([
            'course_id' => $this->courseA->id,
            'round_number' => 1,
            'title' => 'Batch 1 AutoCAD',
            'type' => 'online',
            'capacity' => 30,
            'status' => 'active',
            'start_date' => Carbon::now('Africa/Cairo')->addDay(),
            'end_date' => Carbon::now('Africa/Cairo')->addDays(30),
            'is_project_required' => false,
            'created_by_admin_id' => $this->supervisor->id,
        ]);

        $this->roundB = Round::create([
            'course_id' => $this->courseB->id,
            'round_number' => 1,
            'title' => 'Batch 1 Revit',
            'type' => 'online',
            'capacity' => 20,
            'status' => 'active',
            'start_date' => Carbon::now('Africa/Cairo')->addDay(),
            'end_date' => Carbon::now('Africa/Cairo')->addDays(30),
            'is_project_required' => false,
            'created_by_admin_id' => $this->supervisor->id,
        ]);
    }

    public function test_admin_can_create_invitation_link_and_receives_raw_token_once(): void
    {
        $payload = [
            'name' => 'Early Bird Discount Link',
            'max_uses' => 15,
            'expires_at' => Carbon::now('Africa/Cairo')->addDays(7)->toIso8601String(),
        ];

        $response = $this->actingAs($this->courseAdmin)
            ->postJson("/api/v1/admin/rounds/{$this->roundA->uuid}/invitation-links", $payload);

        $response->assertStatus(201)
            ->assertJsonPath('data.name', 'Early Bird Discount Link')
            ->assertJsonPath('data.max_uses', 15)
            ->assertJsonPath('data.used_count', 0)
            ->assertJsonPath('data.remaining_uses', 15)
            ->assertJsonPath('data.is_valid', true)
            ->assertJsonMissing(['token_hash' => true]);

        $rawToken = $response->json('data.raw_token');
        $this->assertNotEmpty($rawToken);
        $this->assertEquals(40, strlen($rawToken));

        $invitationUrl = $response->json('data.invitation_url');
        $this->assertStringContainsString($rawToken, $invitationUrl);

        // Verify database stores only the SHA-256 hash
        $expectedHash = hash('sha256', $rawToken);
        $this->assertDatabaseHas('round_invitation_links', [
            'round_id' => $this->roundA->id,
            'token_hash' => $expectedHash,
            'max_uses' => 15,
        ]);
    }

    public function test_subsequent_view_or_list_never_exposes_raw_token_or_token_hash(): void
    {
        $rawToken = Str::random(40);
        $link = RoundInvitationLink::create([
            'round_id' => $this->roundA->id,
            'token_hash' => hash('sha256', $rawToken),
            'name' => 'VIP Access',
            'max_uses' => 10,
            'used_count' => 0,
            'expires_at' => Carbon::now('Africa/Cairo')->addDays(5),
            'created_by_admin_id' => $this->supervisor->id,
        ]);

        // GET single link
        $resShow = $this->actingAs($this->courseAdmin)
            ->getJson("/api/v1/admin/invitation-links/{$link->uuid}");

        $resShow->assertOk()
            ->assertJsonPath('data.uuid', $link->uuid)
            ->assertJsonMissing(['raw_token' => $rawToken])
            ->assertJsonMissing(['token_hash' => $link->token_hash])
            ->assertJsonMissing(['id' => $link->id]);

        // GET list of links
        $resList = $this->actingAs($this->courseAdmin)
            ->getJson("/api/v1/admin/rounds/{$this->roundA->uuid}/invitation-links");

        $resList->assertOk()
            ->assertJsonMissing(['raw_token' => $rawToken])
            ->assertJsonMissing(['token_hash' => $link->token_hash]);
    }

    public function test_invitation_link_creation_validations(): void
    {
        // 1. Missing max_uses and expires_at
        $this->actingAs($this->supervisor)
            ->postJson("/api/v1/admin/rounds/{$this->roundA->uuid}/invitation-links", [
                'name' => 'Bad Link',
            ])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['max_uses', 'expires_at']);

        // 2. Zero or negative max_uses
        $this->actingAs($this->supervisor)
            ->postJson("/api/v1/admin/rounds/{$this->roundA->uuid}/invitation-links", [
                'name' => 'Zero Uses Link',
                'max_uses' => 0,
                'expires_at' => Carbon::now('Africa/Cairo')->addDays(2)->toIso8601String(),
            ])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['max_uses']);

        // 3. Expiration date in past
        $this->actingAs($this->supervisor)
            ->postJson("/api/v1/admin/rounds/{$this->roundA->uuid}/invitation-links", [
                'name' => 'Expired Link',
                'max_uses' => 5,
                'expires_at' => Carbon::now('Africa/Cairo')->subDay()->toIso8601String(),
            ])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['expires_at']);
    }

    public function test_admin_can_update_max_uses_and_cannot_reduce_below_used_count(): void
    {
        $rawToken = Str::random(40);
        $link = RoundInvitationLink::create([
            'round_id' => $this->roundA->id,
            'token_hash' => hash('sha256', $rawToken),
            'name' => 'Flexible Link',
            'max_uses' => 5,
            'used_count' => 3,
            'expires_at' => Carbon::now('Africa/Cairo')->addDays(5),
            'created_by_admin_id' => $this->supervisor->id,
        ]);

        // Increase max_uses to 10 -> OK
        $resIncrease = $this->actingAs($this->courseAdmin)
            ->putJson("/api/v1/admin/invitation-links/{$link->uuid}", [
                'max_uses' => 10,
            ]);

        $resIncrease->assertOk()
            ->assertJsonPath('data.max_uses', 10)
            ->assertJsonPath('data.remaining_uses', 7);

        // Attempt to reduce max_uses to 2 (below used_count 3) -> 422
        $resReduce = $this->actingAs($this->courseAdmin)
            ->putJson("/api/v1/admin/invitation-links/{$link->uuid}", [
                'max_uses' => 2,
            ]);

        $resReduce->assertStatus(422);
    }

    public function test_invitation_link_lifecycle_suspend_reactivate_revoke(): void
    {
        $rawToken = Str::random(40);
        $link = RoundInvitationLink::create([
            'round_id' => $this->roundA->id,
            'token_hash' => hash('sha256', $rawToken),
            'name' => 'Lifecycle Link',
            'max_uses' => 10,
            'used_count' => 0,
            'expires_at' => Carbon::now('Africa/Cairo')->addDays(5),
            'created_by_admin_id' => $this->supervisor->id,
        ]);

        // 1. Suspend
        $resSuspend = $this->actingAs($this->courseAdmin)
            ->postJson("/api/v1/admin/invitation-links/{$link->uuid}/suspend");

        $resSuspend->assertOk()
            ->assertJsonPath('data.is_suspended', true)
            ->assertJsonPath('data.is_valid', false);

        // 2. Reactivate
        $resReactivate = $this->actingAs($this->courseAdmin)
            ->postJson("/api/v1/admin/invitation-links/{$link->uuid}/reactivate");

        $resReactivate->assertOk()
            ->assertJsonPath('data.is_suspended', false)
            ->assertJsonPath('data.is_valid', true);

        // 3. Revoke
        $resRevoke = $this->actingAs($this->courseAdmin)
            ->postJson("/api/v1/admin/invitation-links/{$link->uuid}/revoke");

        $resRevoke->assertOk()
            ->assertJsonPath('data.is_revoked', true)
            ->assertJsonPath('data.is_valid', false);
        $this->assertNotNull($link->fresh()->revoked_at);
    }

    public function test_public_invitation_link_inspection(): void
    {
        $rawToken = Str::random(40);
        $link = RoundInvitationLink::create([
            'round_id' => $this->roundA->id,
            'token_hash' => hash('sha256', $rawToken),
            'name' => 'Public Test Link',
            'max_uses' => 20,
            'used_count' => 2,
            'expires_at' => Carbon::now('Africa/Cairo')->addDays(4),
            'created_by_admin_id' => $this->supervisor->id,
        ]);

        // Public inspection without authentication
        $response = $this->getJson("/api/v1/invitations/{$rawToken}");

        $response->assertOk()
            ->assertJsonPath('data.valid', true)
            ->assertJsonPath('data.link_name', 'Public Test Link')
            ->assertJsonPath('data.round.uuid', $this->roundA->uuid)
            ->assertJsonPath('data.round.title', $this->roundA->title)
            ->assertJsonPath('data.course.title', $this->courseA->title)
            ->assertJsonMissing(['token_hash' => true])
            ->assertJsonMissing(['id' => $link->id]);

        // Inspecting Draft round returns waiting notice
        $draftRound = Round::create([
            'course_id' => $this->courseA->id,
            'round_number' => 2,
            'title' => 'Draft Round with Notice',
            'type' => 'online',
            'capacity' => 15,
            'status' => 'draft',
            'start_date' => Carbon::now('Africa/Cairo')->addDay(),
            'end_date' => Carbon::now('Africa/Cairo')->addDays(30),
            'is_project_required' => false,
            'created_by_admin_id' => $this->supervisor->id,
        ]);

        $draftToken = Str::random(40);
        RoundInvitationLink::create([
            'round_id' => $draftRound->id,
            'token_hash' => hash('sha256', $draftToken),
            'name' => 'Draft Waiting Link',
            'max_uses' => 10,
            'used_count' => 0,
            'expires_at' => Carbon::now('Africa/Cairo')->addDays(4),
            'created_by_admin_id' => $this->supervisor->id,
        ]);

        $resDraft = $this->getJson("/api/v1/invitations/{$draftToken}");
        $resDraft->assertOk()
            ->assertJsonPath('data.round.status', 'draft');
        $this->assertNotNull($resDraft->json('data.round.status_notice'));

        // Unknown token returns 422
        $this->getJson("/api/v1/invitations/invalid-non-existent-token")
            ->assertStatus(422);
    }

    public function test_link_usage_report(): void
    {
        $rawToken = Str::random(40);
        $link = RoundInvitationLink::create([
            'round_id' => $this->roundA->id,
            'token_hash' => hash('sha256', $rawToken),
            'name' => 'Reporting Link',
            'max_uses' => 10,
            'used_count' => 1,
            'expires_at' => Carbon::now('Africa/Cairo')->addDays(5),
            'created_by_admin_id' => $this->supervisor->id,
        ]);

        RoundEnrollment::create([
            'round_id' => $this->roundA->id,
            'user_id' => $this->student->id,
            'invitation_link_id' => $link->id,
            'enrollment_type' => 'link',
            'status' => 'active',
            'enrolled_at' => now(),
        ]);

        $response = $this->actingAs($this->courseAdmin)
            ->getJson("/api/v1/admin/invitation-links/{$link->uuid}/report");

        $response->assertOk()
            ->assertJsonPath('report.uuid', $link->uuid)
            ->assertJsonPath('report.max_uses', 10)
            ->assertJsonPath('report.active_enrollments_count', 1)
            ->assertJsonPath('report.cancelled_enrollments_count', 0)
            ->assertJsonPath('report.recent_students.0.student_uuid', $this->student->uuid);
    }

    public function test_course_admin_scoped_access_to_invitation_links(): void
    {
        // Course Admin for Course A can access Round A links
        $this->actingAs($this->courseAdmin)
            ->getJson("/api/v1/admin/rounds/{$this->roundA->uuid}/invitation-links")
            ->assertOk();

        // Course Admin for Course A CANNOT access Round B links (Course B)
        $this->actingAs($this->courseAdmin)
            ->getJson("/api/v1/admin/rounds/{$this->roundB->uuid}/invitation-links")
            ->assertForbidden();

        $this->actingAs($this->courseAdmin)
            ->postJson("/api/v1/admin/rounds/{$this->roundB->uuid}/invitation-links", [
                'name' => 'Unauthorized Link',
                'max_uses' => 5,
                'expires_at' => Carbon::now('Africa/Cairo')->addDays(2)->toIso8601String(),
            ])
            ->assertForbidden();
    }
}
