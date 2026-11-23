<?php

namespace Tests\Feature;

use App\Models\Course;
use App\Models\Round;
use App\Models\RoundEnrollment;
use App\Models\RoundInvitationLink;
use App\Models\Setting;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Str;
use Tests\TestCase;

class AcademyFrontendTest extends TestCase
{
    use RefreshDatabase;

    protected User $supervisor;
    protected User $courseAdmin;
    protected User $student;
    protected Course $course;

    protected function setUp(): void
    {
        parent::setUp();

        Setting::firstOrCreate([], [
            'master_drive_link' => 'https://drive.google.com/test',
            'sketchup_link' => 'https://test.com/sketchup',
            'max_link' => 'https://test.com/max',
            'autocad_link' => 'https://test.com/autocad',
            'manual_link' => 'https://test.com/manual',
            'landscape_link' => 'https://test.com/landscape',
        ]);

        $this->supervisor = User::factory()->create([
            'is_admin' => true,
            'email' => 'supervisor@academy.test',
        ]);

        $this->courseAdmin = User::factory()->create([
            'is_admin' => true,
            'email' => 'courseadmin@academy.test',
        ]);

        $this->student = User::factory()->create([
            'is_admin' => false,
            'is_active' => true,
            'email' => 'student@academy.test',
        ]);

        $this->course = Course::create([
            'title' => 'Landscape Design Masterclass',
            'description' => 'Comprehensive Landscape Architecture course',
            'price' => 1000,
        ]);
    }

    public function test_student_dashboard_displays_enrolled_rounds(): void
    {
        $round = Round::create([
            'uuid' => (string) Str::uuid(),
            'course_id' => $this->course->id,
            'created_by_admin_id' => $this->supervisor->id,
            'round_number' => 1,
            'title' => 'Spring 2026 Cohort',
            'type' => 'online',
            'capacity' => 30,
            'status' => 'active',
            'start_date' => now()->subDay(),
            'end_date' => now()->addDays(30),
            'is_project_required' => false,
        ]);

        RoundEnrollment::create([
            'uuid' => (string) Str::uuid(),
            'round_id' => $round->id,
            'user_id' => $this->student->id,
            'enrollment_type' => 'manual_admin',
            'enrolled_by_admin_id' => $this->supervisor->id,
            'status' => 'active',
            'enrolled_at' => now(),
        ]);

        $response = $this->actingAs($this->student)->get(route('user.dashboard'));

        $response->assertStatus(200);
        $response->assertSee('Spring 2026 Cohort');
        $response->assertSee('Landscape Design Masterclass');
        $response->assertSee('جارية الآن');
    }

    public function test_student_dashboard_displays_draft_round_notice_and_blocks_direct_content_access(): void
    {
        $round = Round::create([
            'uuid' => (string) Str::uuid(),
            'course_id' => $this->course->id,
            'created_by_admin_id' => $this->supervisor->id,
            'round_number' => 2,
            'title' => 'Summer 2026 Upcoming Cohort',
            'type' => 'online',
            'capacity' => 25,
            'status' => 'draft',
            'start_date' => now()->addDays(10),
            'end_date' => now()->addDays(40),
            'is_project_required' => false,
        ]);

        RoundEnrollment::create([
            'uuid' => (string) Str::uuid(),
            'round_id' => $round->id,
            'user_id' => $this->student->id,
            'enrollment_type' => 'manual_admin',
            'enrolled_by_admin_id' => $this->supervisor->id,
            'status' => 'active',
            'enrolled_at' => now(),
        ]);

        // Dashboard should display draft badge & notice
        $response = $this->actingAs($this->student)->get(route('user.dashboard'));
        $response->assertStatus(200);
        $response->assertSee('Summer 2026 Upcoming Cohort');
        $response->assertSee('قيد التجهيز (مسودة)');
        $response->assertSee('المحتوى يفتح فور تفعيل الدفعة');

        // Accessing course details directly should be rejected because round is in draft
        $courseResponse = $this->actingAs($this->student)->get(route('user.course_details', $this->course->uuid));
        $courseResponse->assertRedirect(route('user.dashboard'));
        $courseResponse->assertSessionHas('error');
    }

    public function test_invitation_landing_page_renders_valid_and_allows_student_enrollment(): void
    {
        $round = Round::create([
            'uuid' => (string) Str::uuid(),
            'course_id' => $this->course->id,
            'created_by_admin_id' => $this->supervisor->id,
            'round_number' => 3,
            'title' => 'Autumn 2026 Cohort',
            'type' => 'online',
            'capacity' => 20,
            'status' => 'active',
            'start_date' => now()->addDay(),
            'end_date' => now()->addDays(30),
            'is_project_required' => false,
        ]);

        $rawToken = 'test-token-valid-abc1234567890';
        $link = RoundInvitationLink::create([
            'uuid' => (string) Str::uuid(),
            'round_id' => $round->id,
            'created_by_admin_id' => $this->supervisor->id,
            'name' => 'Early Bird Link',
            'token_hash' => hash('sha256', $rawToken),
            'max_uses' => 10,
            'used_count' => 0,
            'expires_at' => now()->addDays(5),
            'is_revoked' => false,
            'is_suspended' => false,
        ]);

        // 1. Show invitation landing page
        $landingResponse = $this->actingAs($this->student)->get(route('invitations.web.show', $rawToken));
        $landingResponse->assertStatus(200);
        $landingResponse->assertSee('Autumn 2026 Cohort');
        $landingResponse->assertSee('Early Bird Link');
        $landingResponse->assertSee('تأكيد الانضمام وحجز مقعدك بالدفعة');

        // 2. Enroll via invitation POST route
        $enrollResponse = $this->actingAs($this->student)->post(route('invitations.web.enroll', $rawToken));
        $enrollResponse->assertRedirect(route('user.dashboard'));
        $enrollResponse->assertSessionHas('success');

        // Verify database enrollment
        $this->assertDatabaseHas('round_enrollments', [
            'round_id' => $round->id,
            'user_id' => $this->student->id,
            'status' => 'active',
            'enrollment_type' => 'link',
        ]);
    }

    public function test_invitation_landing_page_handles_invalid_or_expired_tokens(): void
    {
        $round = Round::create([
            'uuid' => (string) Str::uuid(),
            'course_id' => $this->course->id,
            'created_by_admin_id' => $this->supervisor->id,
            'round_number' => 4,
            'title' => 'Expired Cohort',
            'type' => 'online',
            'capacity' => 10,
            'status' => 'active',
            'start_date' => now()->subDays(10),
            'end_date' => now()->addDays(10),
            'is_project_required' => false,
        ]);

        $rawToken = 'test-expired-token-xyz987654';
        RoundInvitationLink::create([
            'uuid' => (string) Str::uuid(),
            'round_id' => $round->id,
            'created_by_admin_id' => $this->supervisor->id,
            'name' => 'Expired Link',
            'token_hash' => hash('sha256', $rawToken),
            'max_uses' => 5,
            'used_count' => 0,
            'expires_at' => now()->subDay(), // Expired!
            'is_revoked' => false,
            'is_suspended' => false,
        ]);

        $response = $this->actingAs($this->student)->get(route('invitations.web.show', $rawToken));
        $response->assertStatus(200);
        $response->assertSee('رابط الدعوة غير متاح');
        $response->assertSee('انتهت صلاحية رابط الدعوة هذا');
    }

    public function test_admin_academy_overview_and_course_rounds_pages(): void
    {
        $response = $this->actingAs($this->supervisor)->get(route('admin.academy.index'));
        $response->assertStatus(200);
        $response->assertSee('منظومة الدفعات التدريبية والاشتراكات');
        $response->assertSee($this->course->title);

        $courseRoundsResponse = $this->actingAs($this->supervisor)->get(route('admin.academy.courses.rounds', $this->course->uuid));
        $courseRoundsResponse->assertStatus(200);
        $courseRoundsResponse->assertSee($this->course->title);
        $courseRoundsResponse->assertSee('إنشاء دفعة جديدة');
    }

    public function test_admin_create_round_store_and_lifecycle_flow(): void
    {
        // 1. Visit Create Round form
        $createForm = $this->actingAs($this->supervisor)->get(route('admin.academy.rounds.create', $this->course->uuid));
        $createForm->assertStatus(200);
        $createForm->assertSee('إعداد دفعة جديدة لكورس');

        // 2. Store Round
        $postData = [
            'round_number' => 10,
            'title' => 'Web Design Cohort 10',
            'type' => 'online',
            'capacity' => 25,
            'start_date' => now()->addDays(3)->format('Y-m-d H:i:s'),
            'end_date' => now()->addDays(33)->format('Y-m-d H:i:s'),
            'grace_period_ends_at' => now()->addDays(40)->format('Y-m-d H:i:s'),
            'is_project_required' => 1,
            'project_title' => 'Final Architectural Landscape Presentation',
            'project_description' => 'Comprehensive blueprints and high-res renders.',
            'required_images_count' => 4,
            'max_optional_images_count' => 6,
            'max_resubmissions' => 2,
        ];

        $storeResponse = $this->actingAs($this->supervisor)->post(route('admin.academy.rounds.store', $this->course->uuid), $postData);
        $round = Round::where('title', 'Web Design Cohort 10')->firstOrFail();
        $storeResponse->assertRedirect(route('admin.academy.rounds.show', $round->uuid));

        $this->assertEquals('draft', $round->status);
        $this->assertEquals(25, $round->capacity);

        // 3. Visit Round Management Hub
        $hubResponse = $this->actingAs($this->supervisor)->get(route('admin.academy.rounds.show', $round->uuid));
        $hubResponse->assertStatus(200);
        $hubResponse->assertSee('Web Design Cohort 10');
        $hubResponse->assertSee('تفعيل الدفعة الآن');

        // 4. Activate Round
        $activateResponse = $this->actingAs($this->supervisor)->post(route('admin.academy.rounds.activate', $round->uuid));
        $activateResponse->assertSessionHas('success');
        $this->assertEquals('active', $round->fresh()->status);

        // 5. Close Round
        $closeResponse = $this->actingAs($this->supervisor)->post(route('admin.academy.rounds.close', $round->uuid));
        $closeResponse->assertSessionHas('success');
        $this->assertEquals('closed', $round->fresh()->status);

        // 6. Archive Round
        $archiveResponse = $this->actingAs($this->supervisor)->post(route('admin.academy.rounds.archive', $round->uuid));
        $archiveResponse->assertSessionHas('success');
        $this->assertEquals('archived', $round->fresh()->status);

        // 7. Restore Round
        $restoreResponse = $this->actingAs($this->supervisor)->post(route('admin.academy.rounds.restore', $round->uuid));
        $restoreResponse->assertSessionHas('success');
        $this->assertEquals('closed', $round->fresh()->status);
    }

    public function test_admin_invitation_links_management(): void
    {
        $round = Round::create([
            'uuid' => (string) Str::uuid(),
            'course_id' => $this->course->id,
            'created_by_admin_id' => $this->supervisor->id,
            'round_number' => 11,
            'title' => 'Links Cohort 11',
            'type' => 'online',
            'capacity' => 30,
            'status' => 'active',
            'start_date' => now()->addDay(),
            'end_date' => now()->addDays(30),
            'is_project_required' => false,
        ]);

        // 1. Create Invitation Link
        $createLinkResponse = $this->actingAs($this->supervisor)->post(route('admin.academy.links.store', $round->uuid), [
            'name' => 'Marketing Campaign A',
            'max_uses' => 15,
            'expires_at' => now()->addDays(7)->format('Y-m-d H:i:s'),
        ]);
        $createLinkResponse->assertSessionHas('new_link_url');
        $link = RoundInvitationLink::where('name', 'Marketing Campaign A')->firstOrFail();

        // 2. Suspend Link
        $this->actingAs($this->supervisor)->post(route('admin.academy.links.suspend', $link->uuid))
            ->assertSessionHas('success');
        $this->assertTrue($link->fresh()->is_suspended);

        // 3. Reactivate Link
        $this->actingAs($this->supervisor)->post(route('admin.academy.links.reactivate', $link->uuid))
            ->assertSessionHas('success');
        $this->assertFalse($link->fresh()->is_suspended);

        // 4. Revoke Link
        $this->actingAs($this->supervisor)->post(route('admin.academy.links.revoke', $link->uuid))
            ->assertSessionHas('success');
        $this->assertTrue($link->fresh()->is_revoked);
    }

    public function test_admin_manual_enrollment_and_cancellation(): void
    {
        $round = Round::create([
            'uuid' => (string) Str::uuid(),
            'course_id' => $this->course->id,
            'created_by_admin_id' => $this->supervisor->id,
            'round_number' => 12,
            'title' => 'Manual Enroll Cohort 12',
            'type' => 'online',
            'capacity' => 10,
            'status' => 'active',
            'start_date' => now()->addDay(),
            'end_date' => now()->addDays(30),
            'is_project_required' => false,
        ]);

        // 1. Manual Enroll Student
        $enrollResponse = $this->actingAs($this->supervisor)->post(route('admin.academy.enrollments.store', $round->uuid), [
            'user_uuid' => $this->student->uuid,
            'notes' => 'VIP Registration by Supervisor',
        ]);
        $enrollResponse->assertSessionHas('success');
        $enrollment = RoundEnrollment::where('round_id', $round->id)->where('user_id', $this->student->id)->firstOrFail();
        $this->assertEquals('active', $enrollment->status);
        $this->assertEquals(1, $round->fresh()->enrolled_count);

        // 2. Cancel Enrollment
        $cancelResponse = $this->actingAs($this->supervisor)->post(route('admin.academy.enrollments.cancel', $enrollment->uuid), [
            'reason' => 'Student requested cancellation due to scheduling conflict',
        ]);
        $cancelResponse->assertSessionHas('success');
        $this->assertEquals('cancelled', $enrollment->fresh()->status);
        $this->assertEquals('Student requested cancellation due to scheduling conflict', $enrollment->fresh()->cancellation_reason);
        $this->assertEquals(0, $round->fresh()->enrolled_count);

        // 3. Reactivate Enrollment
        $reactivateResponse = $this->actingAs($this->supervisor)->post(route('admin.academy.enrollments.reactivate', $enrollment->uuid));
        $reactivateResponse->assertSessionHas('success');
        $this->assertEquals('active', $enrollment->fresh()->status);
        $this->assertEquals(1, $round->fresh()->enrolled_count);
    }

    public function test_supervisor_assign_and_remove_course_admin(): void
    {
        // 1. Assign Course Admin
        $assignResponse = $this->actingAs($this->supervisor)->post(route('admin.academy.courses.admins.assign', $this->course->uuid), [
            'admin_uuid' => $this->courseAdmin->uuid,
        ]);
        $assignResponse->assertSessionHas('success');
        $this->assertTrue($this->course->assignedAdmins()->where('user_id', $this->courseAdmin->id)->exists());

        // 2. Non-supervisor cannot assign or remove
        $unauthorizedResponse = $this->actingAs($this->courseAdmin)->post(route('admin.academy.courses.admins.assign', $this->course->uuid), [
            'admin_uuid' => $this->supervisor->uuid,
        ]);
        $unauthorizedResponse->assertStatus(403);

        // 3. Supervisor removes Course Admin
        $removeResponse = $this->actingAs($this->supervisor)->delete(route('admin.academy.courses.admins.remove', [
            'course' => $this->course->uuid,
            'admin' => $this->courseAdmin->uuid,
        ]));
        $removeResponse->assertSessionHas('success');
        $this->assertFalse($this->course->assignedAdmins()->where('user_id', $this->courseAdmin->id)->exists());
    }

    public function test_public_certificate_verification_page(): void
    {
        $certUuid = (string) Str::uuid();

        // 1. Unknown / non-existent certificate
        $invalidResponse = $this->get(route('certificates.verify.web', $certUuid));
        $invalidResponse->assertStatus(200);
        $invalidResponse->assertSee('شهادة غير معتمدة أو ملغاة');

        // 2. Valid active certificate
        \App\Models\Certificate::create([
            'uuid' => $certUuid,
            'certificate_number' => 'LTOA-2026-0001',
            'course_id' => $this->course->id,
            'user_id' => $this->student->id,
            'course_title' => $this->course->title,
            'student_name_arabic' => 'أحمد المهندس',
            'student_name_english' => 'Ahmed Al-Mohandes',
            'issue_date' => now()->toDateString(),
            'issuance_year' => 2026,
            'is_active' => true,
        ]);

        $validResponse = $this->get(route('certificates.verify.web', $certUuid));
        $validResponse->assertStatus(200);
        $validResponse->assertSee('شهادة رسمية معتمدة وموثقة');
        $validResponse->assertSee('LTOA-2026-0001');
        $validResponse->assertSee('أحمد المهندس');
        $validResponse->assertSee('Ahmed Al-Mohandes');
    }
}
