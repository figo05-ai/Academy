<?php

namespace Tests\Feature;

use App\Jobs\GenerateCertificatePdfJob;
use App\Models\Certificate;
use App\Models\CertificateDownloadGrant;
use App\Models\CertificateRequest;
use App\Models\Course;
use App\Models\Round;
use App\Models\RoundEnrollment;
use App\Models\User;
use App\Services\CertificateNotificationService;
use Carbon\Carbon;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Queue;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class CertificateEligibilityWorkflowTest extends TestCase
{
    use RefreshDatabase;

    private User $supervisor;
    private User $courseAdmin;
    private User $student1;
    private User $student2;
    private Course $course;
    private Round $round;
    private RoundEnrollment $enrollment1;
    private RoundEnrollment $enrollment2;

    protected function setUp(): void
    {
        parent::setUp();

        Storage::fake('contabo_s3');
        Queue::fake();

        $this->supervisor = User::factory()->create([
            'name' => 'Supervisor User',
            'is_admin' => true,
            'is_supervisor' => true,
            'is_active' => true,
        ]);

        $this->courseAdmin = User::factory()->create([
            'name' => 'Course Admin',
            'is_admin' => true,
            'is_active' => true,
        ]);

        $this->student1 = User::factory()->create([
            'name' => 'Ahmed Mohamed',
            'official_english_name' => 'Ahmed Mohamed Ali',
            'is_admin' => false,
            'is_active' => true,
        ]);

        $this->student2 = User::factory()->create([
            'name' => 'Sara Ibrahim',
            'official_english_name' => null,
            'is_admin' => false,
            'is_active' => true,
        ]);

        $this->course = Course::create([
            'title' => 'Landscape Architectural Detailing',
            'description' => 'Master landscape technical details',
            'price' => 2000,
        ]);

        $this->courseAdmin->assignedCourses()->attach($this->course->id, [
            'assigned_by_admin_id' => $this->supervisor->id,
        ]);

        $this->round = Round::create([
            'course_id' => $this->course->id,
            'round_number' => 1,
            'title' => 'Round 1 - Detailing',
            'status' => 'active',
            'type' => 'online',
            'capacity' => 30,
            'is_project_required' => false,
            'start_date' => Carbon::now('Africa/Cairo')->subDays(20),
            'end_date' => Carbon::now('Africa/Cairo')->addDays(10),
            'grace_period_ends_at' => Carbon::now('Africa/Cairo')->addDays(15),
            'created_by_admin_id' => $this->supervisor->id,
        ]);

        $this->enrollment1 = RoundEnrollment::create([
            'round_id' => $this->round->id,
            'user_id' => $this->student1->id,
            'enrollment_type' => 'manual_admin',
            'status' => 'active',
            'enrolled_at' => now(),
        ]);

        $this->enrollment2 = RoundEnrollment::create([
            'round_id' => $this->round->id,
            'user_id' => $this->student2->id,
            'enrollment_type' => 'manual_admin',
            'status' => 'active',
            'enrolled_at' => now(),
        ]);
    }

    private function makeApprovedRequest(User $student, RoundEnrollment $enrollment, string $status = 'approved'): CertificateRequest
    {
        return CertificateRequest::create([
            'round_enrollment_id' => $enrollment->id,
            'user_id' => $student->id,
            'round_id' => $enrollment->round_id,
            'eligibility_source' => 'admin_manual',
            'status' => $status,
            'is_exception' => false,
            'approved_by_admin_id' => $this->courseAdmin->id,
            'approved_at' => now(),
        ]);
    }

    private function makeCertificate(User $student, array $overrides = []): Certificate
    {
        static $sequence = 100;

        return Certificate::create(array_merge([
            'user_id' => $student->id,
            'round_id' => $this->round->id,
            'course_id' => $this->course->id,
            'certificate_number' => '2026-' . (++$sequence),
            'numeric_sequence' => $sequence,
            'issue_date' => now()->toDateString(),
            'issuance_year' => (int) now()->format('Y'),
            'student_name_arabic' => $student->name,
            'student_name_english' => $student->official_english_name ?? 'Student Name',
            'course_title' => $this->course->title,
            'round_title' => $this->round->title,
            'template_version' => '1.0',
            'is_active' => true,
            'is_historical' => false,
        ], $overrides));
    }

    /** 1 */
    public function test_new_student_has_no_certificate_access(): void
    {
        $response = $this->actingAs($this->student1, 'sanctum')
            ->getJson('/api/v1/student/certificates/eligibility');

        $response->assertOk()
            ->assertJsonPath('data.has_certificate_access', false)
            ->assertJsonCount(0, 'data.items');
    }

    /** 2 */
    public function test_active_enrollment_without_completion_has_no_access(): void
    {
        $this->assertDatabaseHas('round_enrollments', ['id' => $this->enrollment1->id, 'status' => 'active']);

        $this->actingAs($this->student1, 'sanctum')
            ->getJson('/api/v1/student/certificates/eligibility')
            ->assertOk()
            ->assertJsonPath('data.has_certificate_access', false);
    }

    /** 3 */
    public function test_rejected_certificate_request_does_not_grant_access(): void
    {
        $this->makeApprovedRequest($this->student1, $this->enrollment1, 'rejected');

        $this->actingAs($this->student1, 'sanctum')
            ->getJson('/api/v1/student/certificates/eligibility')
            ->assertOk()
            ->assertJsonPath('data.has_certificate_access', false);
    }

    /** 4 */
    public function test_eligible_course_appears_and_enables_the_section(): void
    {
        $this->makeApprovedRequest($this->student1, $this->enrollment1);

        $this->actingAs($this->student1, 'sanctum')
            ->getJson('/api/v1/student/certificates/eligibility')
            ->assertOk()
            ->assertJsonPath('data.has_certificate_access', true)
            ->assertJsonPath('data.items.0.state', 'eligible')
            ->assertJsonPath('data.items.0.state_label', 'مستحقة للاستلام')
            ->assertJsonPath('data.items.0.can_claim', true)
            ->assertJsonPath('data.items.0.course_uuid', $this->course->uuid);
    }

    /** 4 + 5 (backend eligibility is created by the admin/supervisor flow) */
    public function test_manual_eligibility_grants_access_and_sends_one_notification(): void
    {
        $this->actingAs($this->supervisor, 'sanctum')->postJson(
            "/api/v1/admin/rounds/{$this->round->uuid}/certificates/manual-eligibility",
            ['enrollment_uuid' => $this->enrollment1->uuid]
        )->assertStatus(201);

        $this->actingAs($this->student1, 'sanctum')
            ->getJson('/api/v1/student/certificates/eligibility')
            ->assertOk()
            ->assertJsonPath('data.has_certificate_access', true);

        $this->assertSame(1, $this->student1->notifications()->count());
        $notification = $this->student1->notifications()->first();
        $this->assertStringContainsString('أتممت دورة', $notification->data['message']);
        $this->assertSame('/certificates/claim', $notification->data['url']);

        // Re-running the notifier (e.g. repeated approval or page refresh) must not duplicate it.
        $request = CertificateRequest::where('user_id', $this->student1->id)->firstOrFail();
        app(CertificateNotificationService::class)->notifyEligibleRequest($request);
        app(CertificateNotificationService::class)->notifyEligibleRequest($request);

        $this->assertSame(1, $this->student1->notifications()->count());
    }

    /** 5 */
    public function test_notification_read_state_is_tracked(): void
    {
        $request = $this->makeApprovedRequest($this->student1, $this->enrollment1);
        app(CertificateNotificationService::class)->notifyEligibleRequest($request);

        $notifications = $this->actingAs($this->student1, 'sanctum')
            ->getJson('/api/v1/notifications')
            ->assertOk()
            ->assertJsonPath('meta.unread_count', 1)
            ->json('data');

        $id = $notifications[0]['id'];

        $this->actingAs($this->student1, 'sanctum')
            ->postJson("/api/v1/notifications/{$id}/read")
            ->assertOk()
            ->assertJsonPath('data.is_read', true);

        $this->assertSame(0, $this->student1->unreadNotifications()->count());
        $this->assertNotNull($this->student1->notifications()->first()->read_at);
    }

    /** 6 + 7 + 8 + 10 */
    public function test_student_can_claim_certificate_once_and_pdf_job_is_queued_once(): void
    {
        $this->makeApprovedRequest($this->student1, $this->enrollment1);

        $first = $this->actingAs($this->student1, 'sanctum')
            ->postJson('/api/v1/student/certificates/claim', ['course_uuid' => $this->course->uuid])
            ->assertStatus(201);

        $uuid = $first->json('data.uuid');
        $this->assertNotEmpty($uuid);
        $this->assertSame(1, Certificate::where('user_id', $this->student1->id)->count());
        Queue::assertPushed(GenerateCertificatePdfJob::class, 1);

        $second = $this->actingAs($this->student1, 'sanctum')
            ->postJson('/api/v1/student/certificates/claim', ['course_uuid' => $this->course->uuid])
            ->assertOk();

        $this->assertSame($uuid, $second->json('data.uuid'));
        $this->assertSame(1, Certificate::where('user_id', $this->student1->id)->count());
        $this->assertSame(1, Certificate::where('user_id', $this->student1->id)->distinct()->count('certificate_number'));
        Queue::assertPushed(GenerateCertificatePdfJob::class, 1);
    }

    /** 10 (course level guard) */
    public function test_claim_never_duplicates_a_certificate_already_issued_for_the_course(): void
    {
        $existing = $this->makeCertificate($this->student1);
        // A separate request for the same course without a linked certificate.
        $this->makeApprovedRequest($this->student1, $this->enrollment1);

        $response = $this->actingAs($this->student1, 'sanctum')
            ->postJson('/api/v1/student/certificates/claim', ['course_uuid' => $this->course->uuid])
            ->assertOk();

        $this->assertSame($existing->uuid, $response->json('data.uuid'));
        $this->assertSame(1, Certificate::where('user_id', $this->student1->id)->count());
        Queue::assertNothingPushed();
    }

    /** 11 */
    public function test_two_eligible_courses_are_listed(): void
    {
        $secondCourse = Course::create([
            'title' => 'Lumion Exterior Rendering',
            'description' => 'Photorealistic rendering',
            'price' => 1800,
        ]);
        $secondRound = Round::create([
            'course_id' => $secondCourse->id,
            'round_number' => 1,
            'title' => 'Round 1 - Lumion',
            'status' => 'active',
            'type' => 'online',
            'capacity' => 30,
            'is_project_required' => false,
            'start_date' => Carbon::now('Africa/Cairo')->subDays(10),
            'end_date' => Carbon::now('Africa/Cairo')->addDays(20),
            'created_by_admin_id' => $this->supervisor->id,
        ]);
        $secondEnrollment = RoundEnrollment::create([
            'round_id' => $secondRound->id,
            'user_id' => $this->student1->id,
            'enrollment_type' => 'manual_admin',
            'status' => 'active',
            'enrolled_at' => now(),
        ]);

        $this->makeApprovedRequest($this->student1, $this->enrollment1);
        CertificateRequest::create([
            'round_enrollment_id' => $secondEnrollment->id,
            'user_id' => $this->student1->id,
            'round_id' => $secondRound->id,
            'eligibility_source' => 'admin_manual',
            'status' => 'approved',
            'is_exception' => false,
            'approved_by_admin_id' => $this->courseAdmin->id,
            'approved_at' => now(),
        ]);

        $this->actingAs($this->student1, 'sanctum')
            ->getJson('/api/v1/student/certificates/eligibility')
            ->assertOk()
            ->assertJsonCount(2, 'data.items');
    }

    /** 12 */
    public function test_student_cannot_access_another_students_certificate(): void
    {
        $request = $this->makeApprovedRequest($this->student2, $this->enrollment2, 'awaiting_english_name');
        $certificate = $this->makeCertificate($this->student2, [
            'certificate_request_id' => $request->id,
            'student_name_english' => 'Sara Ibrahim',
        ]);

        $this->actingAs($this->student1, 'sanctum')
            ->getJson("/api/v1/student/certificates/{$certificate->uuid}")
            ->assertStatus(403);

        $this->actingAs($this->student1, 'sanctum')
            ->postJson("/api/v1/student/certificates/{$certificate->uuid}/request-download")
            ->assertStatus(403);
    }

    /** Claim requires the official English name (existing issuance rule) */
    public function test_claim_requires_official_english_name(): void
    {
        $this->makeApprovedRequest($this->student2, $this->enrollment2, 'awaiting_english_name');

        $this->actingAs($this->student2, 'sanctum')
            ->postJson('/api/v1/student/certificates/claim', ['course_uuid' => $this->course->uuid])
            ->assertStatus(422);

        $this->assertSame(0, Certificate::where('user_id', $this->student2->id)->count());
    }

    /** 13 + 14 + 15 + 16 + 17 */
    public function test_public_verification_by_number_reports_valid_inactive_and_missing(): void
    {
        $certificate = $this->makeCertificate($this->student1);

        // Valid, without any authentication.
        $valid = $this->postJson('/api/v1/certificates/verify', [
            'certificate_number' => $certificate->certificate_number,
        ])->assertOk();

        $valid->assertJsonPath('data.status', 'valid')
            ->assertJsonPath('data.is_verified', true)
            ->assertJsonPath('data.certificate_number', $certificate->certificate_number)
            ->assertJsonPath('data.course_title', $this->course->title);

        $payload = $valid->json('data');
        $this->assertArrayNotHasKey('email', $payload);
        $this->assertArrayNotHasKey('user_id', $payload);

        // Deactivated by an administrator -> inactive, with no personal data.
        $certificate->update(['is_active' => false, 'deactivated_at' => now()]);

        $inactive = $this->postJson('/api/v1/certificates/verify', [
            'certificate_number' => $certificate->certificate_number,
        ])->assertOk();

        $inactive->assertJsonPath('data.status', 'inactive')
            ->assertJsonPath('data.is_verified', false);
        $this->assertArrayNotHasKey('student_name_arabic', $inactive->json('data'));

        // Re-activated -> valid again.
        $certificate->update(['is_active' => true, 'deactivated_at' => null]);

        $this->postJson('/api/v1/certificates/verify', [
            'certificate_number' => $certificate->certificate_number,
        ])->assertOk()->assertJsonPath('data.status', 'valid');

        // Unknown number -> Arabic not-found message.
        $this->postJson('/api/v1/certificates/verify', [
            'certificate_number' => 'LTO-2026-999999',
        ])->assertStatus(404)
            ->assertJsonPath(
                'message',
                'لم يتم العثور على شهادة مطابقة لهذا الرقم. يرجى التأكد من رقم الشهادة والمحاولة مرة أخرى.'
            );
    }

    /** 18 */
    public function test_qr_verification_url_targets_the_public_page(): void
    {
        $certificate = $this->makeCertificate($this->student1);

        $response = $this->getJson("/api/v1/certificates/verify/{$certificate->uuid}")
            ->assertOk()
            ->assertJsonPath('data.is_verified', true);

        $this->assertSame(
            rtrim(config('app.url'), '/') . "/certificates/verify/{$certificate->uuid}",
            $response->json('data.verification_url')
        );
    }

    /** 9 */
    public function test_student_can_download_generated_pdf_with_grant_token(): void
    {
        $certificate = $this->makeCertificate($this->student1, [
            'pdf_storage_disk' => 'contabo_s3',
            'pdf_storage_path' => 'certificates/test.pdf',
            'pdf_generated_at' => now(),
        ]);

        Storage::disk('contabo_s3')->put('certificates/test.pdf', '%PDF-1.4 test certificate');

        CertificateDownloadGrant::create([
            'certificate_id' => $certificate->id,
            'user_id' => $this->student1->id,
            'token_hash' => hash('sha256', 'valid-token'),
            'grant_type' => 'initial_post_evaluation',
            'max_downloads' => 1,
            'download_count' => 0,
            'is_used' => false,
            'is_perpetual' => true,
            'status' => 'granted',
        ]);

        $response = $this->get("/api/v1/certificates/{$certificate->uuid}/download?token=valid-token");

        $response->assertOk();
        $this->assertStringContainsString('application/pdf', $response->headers->get('content-type'));

        // Single-use entitlement: a second attempt is rejected.
        $this->get("/api/v1/certificates/{$certificate->uuid}/download?token=valid-token")
            ->assertStatus(403);
    }

    /** Resulting state after the queue worker finishes. */
    public function test_issued_certificate_reports_ready_or_processing_state(): void
    {
        $request = $this->makeApprovedRequest($this->student1, $this->enrollment1);
        $certificate = $this->makeCertificate($this->student1, [
            'certificate_request_id' => $request->id,
        ]);
        $request->update(['status' => 'processing']);

        $this->actingAs($this->student1, 'sanctum')
            ->getJson('/api/v1/student/certificates/eligibility')
            ->assertOk()
            ->assertJsonPath('data.items.0.state', 'processing')
            ->assertJsonPath('data.items.0.can_claim', false);

        $certificate->update([
            'pdf_storage_disk' => 'contabo_s3',
            'pdf_storage_path' => 'certificates/ready.pdf',
            'pdf_generated_at' => now(),
        ]);

        $this->actingAs($this->student1, 'sanctum')
            ->getJson('/api/v1/student/certificates/eligibility')
            ->assertOk()
            ->assertJsonPath('data.items.0.state', 'ready')
            ->assertJsonPath('data.items.0.can_download', true);
    }

    /** Deactivated certificates are surfaced as inactive, never downloadable. */
    public function test_deactivated_certificate_reports_inactive_state(): void
    {
        $request = $this->makeApprovedRequest($this->student1, $this->enrollment1);
        $this->makeCertificate($this->student1, [
            'certificate_request_id' => $request->id,
            'is_active' => false,
            'deactivated_at' => now(),
            'pdf_storage_path' => 'certificates/ready.pdf',
            'pdf_generated_at' => now(),
        ]);

        $this->actingAs($this->student1, 'sanctum')
            ->getJson('/api/v1/student/certificates/eligibility')
            ->assertOk()
            ->assertJsonPath('data.items.0.state', 'inactive')
            ->assertJsonPath('data.items.0.can_download', false)
            ->assertJsonPath('data.items.0.can_claim', false);
    }

    /** Guests never get the student eligibility registry. */
    public function test_guests_cannot_read_eligibility_but_can_verify_publicly(): void
    {
        $this->getJson('/api/v1/student/certificates/eligibility')->assertStatus(401);

        $certificate = $this->makeCertificate($this->student1);
        $this->postJson('/api/v1/certificates/verify', [
            'certificate_number' => $certificate->certificate_number,
        ])->assertOk();
    }

    /** Validation messages stay Arabic. */
    public function test_public_verification_validation_is_arabic(): void
    {
        $this->postJson('/api/v1/certificates/verify', ['certificate_number' => ''])
            ->assertStatus(422)
            ->assertJsonPath('errors.certificate_number.0', 'يرجى إدخال رقم الشهادة.');
    }
}
