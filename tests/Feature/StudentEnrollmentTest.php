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

class StudentEnrollmentTest extends TestCase
{
    use RefreshDatabase;

    private User $supervisor;
    private User $courseAdmin;
    private User $student1;
    private User $student2;
    private Course $course;
    private Round $activeRound;
    private Round $draftRound;
    private RoundInvitationLink $activeLink;
    private string $rawToken;

    protected function setUp(): void
    {
        parent::setUp();

        $this->supervisor = User::factory()->create([
            'is_admin' => true,
            'is_active' => true,
        ]);

        $this->courseAdmin = User::factory()->create([
            'is_admin' => true,
            'is_active' => true,
        ]);

        $this->student1 = User::factory()->create([
            'is_admin' => false,
            'is_active' => true,
        ]);

        $this->student2 = User::factory()->create([
            'is_admin' => false,
            'is_active' => true,
        ]);

        $this->course = Course::create([
            'title' => 'Mastering Lumion & SketchUp',
            'price' => 1500,
        ]);

        $this->courseAdmin->assignedCourses()->attach($this->course->id, [
            'assigned_by_admin_id' => $this->supervisor->id,
        ]);

        $this->activeRound = Round::create([
            'course_id' => $this->course->id,
            'round_number' => 1,
            'title' => 'Active Round 1',
            'type' => 'online',
            'capacity' => 10,
            'status' => 'active',
            'start_date' => Carbon::now('Africa/Cairo')->addDays(2),
            'end_date' => Carbon::now('Africa/Cairo')->addDays(30),
            'is_project_required' => false,
            'created_by_admin_id' => $this->supervisor->id,
        ]);

        $this->draftRound = Round::create([
            'course_id' => $this->course->id,
            'round_number' => 2,
            'title' => 'Draft Round 2',
            'type' => 'online',
            'capacity' => 10,
            'status' => 'draft',
            'start_date' => Carbon::now('Africa/Cairo')->addDays(15),
            'end_date' => Carbon::now('Africa/Cairo')->addDays(45),
            'is_project_required' => false,
            'created_by_admin_id' => $this->supervisor->id,
        ]);

        $this->rawToken = Str::random(40);
        $this->activeLink = RoundInvitationLink::create([
            'round_id' => $this->activeRound->id,
            'token_hash' => hash('sha256', $this->rawToken),
            'name' => 'General Admission Link',
            'max_uses' => 5,
            'used_count' => 0,
            'expires_at' => Carbon::now('Africa/Cairo')->addDays(10),
            'created_by_admin_id' => $this->supervisor->id,
        ]);
    }

    public function test_student_can_enroll_via_valid_invitation_link(): void
    {
        $response = $this->actingAs($this->student1)
            ->postJson("/api/v1/invitations/{$this->rawToken}/enroll");

        $response->assertOk()
            ->assertJsonPath('message', 'Enrolled successfully.')
            ->assertJsonPath('enrollment.user.uuid', $this->student1->uuid)
            ->assertJsonPath('enrollment.round.uuid', $this->activeRound->uuid)
            ->assertJsonPath('enrollment.enrollment_type', 'link')
            ->assertJsonPath('enrollment.status', 'active')
            ->assertJsonPath('is_waiting_notice', false)
            ->assertJsonMissing(['id' => true])
            ->assertJsonMissing(['user_id' => true])
            ->assertJsonMissing(['round_id' => true]);

        // Verify round seat and link usage counts
        $this->assertEquals(1, $this->activeRound->fresh()->enrolled_count);
        $this->assertEquals(1, $this->activeLink->fresh()->used_count);

        // Verify student linked in course pivot
        $this->assertTrue($this->student1->courses()->where('courses.id', $this->course->id)->exists());
    }

    public function test_student_enrollment_in_draft_round_returns_waiting_notice(): void
    {
        $draftToken = Str::random(40);
        RoundInvitationLink::create([
            'round_id' => $this->draftRound->id,
            'token_hash' => hash('sha256', $draftToken),
            'name' => 'Draft Registration',
            'max_uses' => 5,
            'used_count' => 0,
            'expires_at' => Carbon::now('Africa/Cairo')->addDays(5),
            'created_by_admin_id' => $this->supervisor->id,
        ]);

        $response = $this->actingAs($this->student1)
            ->postJson("/api/v1/invitations/{$draftToken}/enroll");

        $response->assertOk()
            ->assertJsonPath('is_waiting_notice', true);
        $this->assertNotNull($response->json('notice'));

        $this->assertEquals(1, $this->draftRound->fresh()->enrolled_count);
    }

    public function test_duplicate_enrollment_idempotency_does_not_double_count_seat_or_quota(): void
    {
        // First enrollment
        $this->actingAs($this->student1)
            ->postJson("/api/v1/invitations/{$this->rawToken}/enroll")
            ->assertOk();

        $this->assertEquals(1, $this->activeRound->fresh()->enrolled_count);
        $this->assertEquals(1, $this->activeLink->fresh()->used_count);

        // Second enrollment by same student with same token
        $resSecond = $this->actingAs($this->student1)
            ->postJson("/api/v1/invitations/{$this->rawToken}/enroll");

        $resSecond->assertOk()
            ->assertJsonPath('enrollment.status', 'active');

        // Verify no double counting occurred
        $this->assertEquals(1, $this->activeRound->fresh()->enrolled_count);
        $this->assertEquals(1, $this->activeLink->fresh()->used_count);
        $this->assertEquals(1, RoundEnrollment::where('round_id', $this->activeRound->id)->where('user_id', $this->student1->id)->count());
    }

    public function test_enrollment_fails_when_round_is_full(): void
    {
        // Reduce capacity to 1
        $this->activeRound->update(['capacity' => 1]);

        // Student 1 fills the capacity
        $this->actingAs($this->student1)
            ->postJson("/api/v1/invitations/{$this->rawToken}/enroll")
            ->assertOk();

        $this->assertEquals(1, $this->activeRound->fresh()->enrolled_count);

        // Student 2 attempts to enroll
        $response = $this->actingAs($this->student2)
            ->postJson("/api/v1/invitations/{$this->rawToken}/enroll");

        $response->assertStatus(422)
            ->assertJsonPath('message', 'This round is full. Maximum capacity has been reached.');

        $this->assertEquals(1, $this->activeRound->fresh()->enrolled_count);
        $this->assertEquals(1, $this->activeLink->fresh()->used_count);
    }

    public function test_enrollment_fails_when_link_is_exhausted(): void
    {
        // Link with max_uses = 1
        $this->activeLink->update(['max_uses' => 1]);

        // Student 1 uses the 1 slot
        $this->actingAs($this->student1)
            ->postJson("/api/v1/invitations/{$this->rawToken}/enroll")
            ->assertOk();

        // Student 2 tries to use the exhausted link
        $response = $this->actingAs($this->student2)
            ->postJson("/api/v1/invitations/{$this->rawToken}/enroll");

        $response->assertStatus(422)
            ->assertJsonPath('message', 'This invitation link has reached its maximum usage limit.');
    }

    public function test_enrollment_fails_when_link_is_suspended_or_revoked_or_expired(): void
    {
        // 1. Suspended
        $this->activeLink->update(['is_suspended' => true]);
        $this->actingAs($this->student1)
            ->postJson("/api/v1/invitations/{$this->rawToken}/enroll")
            ->assertStatus(422);

        // 2. Revoked
        $this->activeLink->update(['is_suspended' => false, 'is_revoked' => true]);
        $this->actingAs($this->student1)
            ->postJson("/api/v1/invitations/{$this->rawToken}/enroll")
            ->assertStatus(422);

        // 3. Expired
        $this->activeLink->update(['is_revoked' => false, 'expires_at' => Carbon::now('Africa/Cairo')->subDays(2)]);
        $this->actingAs($this->student1)
            ->postJson("/api/v1/invitations/{$this->rawToken}/enroll")
            ->assertStatus(422);
    }

    public function test_manual_admin_enrollment_without_link_quota_consumption(): void
    {
        $response = $this->actingAs($this->courseAdmin)
            ->postJson("/api/v1/admin/rounds/{$this->activeRound->uuid}/enrollments", [
                'user_uuid' => $this->student1->uuid,
            ]);

        $response->assertStatus(201)
            ->assertJsonPath('data.enrollment_type', 'manual_admin')
            ->assertJsonPath('data.status', 'active')
            ->assertJsonPath('data.enrolled_by_admin.uuid', $this->courseAdmin->uuid)
            ->assertJsonPath('data.invitation_link_uuid', null);

        // Verify round occupancy increased, but link quota was not touched
        $this->assertEquals(1, $this->activeRound->fresh()->enrolled_count);
        $this->assertEquals(0, $this->activeLink->fresh()->used_count);
    }

    public function test_enrollment_cancellation_releases_seat_and_link_quota(): void
    {
        // Student enrolls via link
        $this->actingAs($this->student1)
            ->postJson("/api/v1/invitations/{$this->rawToken}/enroll")
            ->assertOk();

        $this->assertEquals(1, $this->activeRound->fresh()->enrolled_count);
        $this->assertEquals(1, $this->activeLink->fresh()->used_count);

        $enrollment = RoundEnrollment::where('round_id', $this->activeRound->id)
            ->where('user_id', $this->student1->id)
            ->first();

        // Admin cancels enrollment
        $response = $this->actingAs($this->courseAdmin)
            ->postJson("/api/v1/admin/enrollments/{$enrollment->uuid}/cancel", [
                'cancellation_reason' => 'Student requested course transfer',
            ]);

        $response->assertOk()
            ->assertJsonPath('data.status', 'cancelled')
            ->assertJsonPath('data.cancellation_reason', 'Student requested course transfer')
            ->assertJsonPath('data.cancelled_by_admin.uuid', $this->courseAdmin->uuid);

        // Verify seat and link quota are released
        $this->assertEquals(0, $this->activeRound->fresh()->enrolled_count);
        $this->assertEquals(0, $this->activeLink->fresh()->used_count);
    }

    public function test_admin_reactivation_of_cancelled_enrollment(): void
    {
        // Create cancelled enrollment
        $enrollment = RoundEnrollment::create([
            'round_id' => $this->activeRound->id,
            'user_id' => $this->student1->id,
            'invitation_link_id' => $this->activeLink->id,
            'enrollment_type' => 'link',
            'status' => 'cancelled',
            'cancellation_reason' => 'Previous cancellation',
            'enrolled_at' => now()->subDays(5),
            'cancelled_at' => now()->subDay(),
        ]);

        $this->assertEquals(0, $this->activeRound->fresh()->enrolled_count);
        $this->assertEquals(0, $this->activeLink->fresh()->used_count);

        // Admin reactivates
        $response = $this->actingAs($this->courseAdmin)
            ->postJson("/api/v1/admin/enrollments/{$enrollment->uuid}/reactivate");

        $response->assertOk()
            ->assertJsonPath('data.status', 'active')
            ->assertJsonPath('data.cancellation_reason', null);

        // Verify occupancy re-applied
        $this->assertEquals(1, $this->activeRound->fresh()->enrolled_count);
        $this->assertEquals(1, $this->activeLink->fresh()->used_count);
    }

    public function test_reactivation_fails_when_round_capacity_is_full(): void
    {
        $this->activeRound->update(['capacity' => 1, 'enrolled_count' => 1]);

        $enrollment = RoundEnrollment::create([
            'round_id' => $this->activeRound->id,
            'user_id' => $this->student1->id,
            'invitation_link_id' => $this->activeLink->id,
            'enrollment_type' => 'link',
            'status' => 'cancelled',
            'enrolled_at' => now()->subDays(5),
            'cancelled_at' => now()->subDay(),
        ]);

        $response = $this->actingAs($this->courseAdmin)
            ->postJson("/api/v1/admin/enrollments/{$enrollment->uuid}/reactivate");

        $response->assertStatus(422)
            ->assertJsonPath('message', 'Round has reached maximum capacity. Cannot reactivate enrollment.');
    }
}
