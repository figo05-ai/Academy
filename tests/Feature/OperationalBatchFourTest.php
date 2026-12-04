<?php

namespace Tests\Feature;

use App\Models\AuditLog;
use App\Models\Certificate;
use App\Models\CertificateRequest;
use App\Models\ConsentOutbox;
use App\Models\Course;
use App\Models\Round;
use App\Models\RoundEnrollment;
use App\Models\User;
use App\Services\ConsentOutboxService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class OperationalBatchFourTest extends TestCase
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
            'name' => 'Test Student',
            'email' => 'student@academy.test',
            'password' => Hash::make('password123'),
            'official_english_name' => 'Test Student',
            'is_admin' => false,
            'is_active' => true,
        ]);

        $this->course = Course::create([
            'title' => 'Design & CAD Mastery',
            'description' => 'Course description',
            'price' => 500,
        ]);

        $this->round = Round::create([
            'course_id' => $this->course->id,
            'round_number' => 1,
            'title' => 'Round 1 Fall',
            'type' => 'online',
            'status' => 'active',
            'start_date' => now()->toDateString(),
            'end_date' => now()->addMonths(2)->toDateString(),
            'capacity' => 30,
            'is_project_required' => false,
            'created_by_admin_id' => $this->supervisor->id,
        ]);
    }

    public function test_student_registration_records_consent_outbox_event(): void
    {
        $payload = [
            'name' => 'New Student',
            'email' => 'newstudent@academy.test',
            'password' => 'secret1234',
            'password_confirmation' => 'secret1234',
            'official_english_name' => 'New Student Official',
        ];

        $response = $this->postJson('/api/v1/auth/register', $payload);
        $response->assertStatus(201);

        $user = User::where('email', 'newstudent@academy.test')->first();
        $this->assertNotNull($user);

        // Assert consent record in outbox
        $consent = ConsentOutbox::where('user_id', $user->id)->first();
        $this->assertNotNull($consent);
        $this->assertEquals('terms_and_privacy', $consent->consent_type);
        $this->assertEquals('pending', $consent->status);
        $this->assertEquals(0, $consent->attempts);

        // Process outbox via Artisan command
        $exitCode = Artisan::call('consent:process-outbox', ['--limit' => 10]);
        $this->assertEquals(0, $exitCode);

        $consent->refresh();
        $this->assertEquals('processed', $consent->status);
        $this->assertNotNull($consent->processed_at);
    }

    public function test_supervisor_can_access_and_manage_failed_queue_jobs(): void
    {
        // Insert a simulated failed job
        $jobId = DB::table('failed_jobs')->insertGetId([
            'uuid' => (string) \Illuminate\Support\Str::uuid(),
            'connection' => 'database',
            'queue' => 'default',
            'payload' => json_encode(['displayName' => 'App\\Jobs\\GenerateCertificatePdfJob']),
            'exception' => "RuntimeException: PDF renderer timed out after 60s\nin /app/Services/PdfCertificateService.php",
            'failed_at' => now(),
        ]);

        // Student forbidden
        Sanctum::actingAs($this->student);
        $resForbidden = $this->getJson('/api/v1/admin/queue/failed-jobs');
        $resForbidden->assertStatus(403);

        // Supervisor authorized
        Sanctum::actingAs($this->supervisor);
        $resSupervisor = $this->getJson('/api/v1/admin/queue/failed-jobs');
        $resSupervisor->assertStatus(200)
            ->assertJsonPath('success', true)
            ->assertJsonPath('data.failed_jobs_count', 1);

        // Delete / forget failed job
        $resForget = $this->deleteJson("/api/v1/admin/queue/failed-jobs/{$jobId}");
        $resForget->assertStatus(200);

        $this->assertDatabaseMissing('failed_jobs', ['id' => $jobId]);
    }

    public function test_certificate_toggle_status_and_audit_logging(): void
    {
        $cert = Certificate::create([
            'course_id' => $this->course->id,
            'course_title' => $this->course->title,
            'round_id' => $this->round->id,
            'user_id' => $this->student->id,
            'certificate_number' => 'LT-2026-CERT-001',
            'student_name_english' => 'Test Student',
            'student_name_arabic' => 'متدرب تجريبي',
            'issue_date' => now()->toDateString(),
            'issuance_year' => 2026,
            'is_active' => true,
            'is_historical' => false,
            'template_version' => '1.0',
            'template_layout_snapshot' => [],
            'created_by_admin_id' => $this->supervisor->id,
        ]);

        Sanctum::actingAs($this->supervisor);

        // Deactivate certificate
        $resDeactivate = $this->postJson("/api/v1/admin/certificates/{$cert->uuid}/toggle-status", [
            'is_active' => false,
            'reason' => 'Administrative review pending',
        ]);
        $resDeactivate->assertStatus(200)
            ->assertJsonPath('data.is_active', false);

        $cert->refresh();
        $this->assertFalse((bool) $cert->is_active);

        // Check audit log
        $this->assertDatabaseHas('audit_logs', [
            'action' => 'certificate_deactivated',
            'entity_type' => 'Certificate',
            'entity_id' => $cert->id,
        ]);

        // Reactivate certificate
        $resReactivate = $this->postJson("/api/v1/admin/certificates/{$cert->uuid}/toggle-status", [
            'is_active' => true,
            'reason' => 'Verification resolved',
        ]);
        $resReactivate->assertStatus(200)
            ->assertJsonPath('data.is_active', true);

        $cert->refresh();
        $this->assertTrue((bool) $cert->is_active);

        $this->assertDatabaseHas('audit_logs', [
            'action' => 'certificate_activated',
            'entity_type' => 'Certificate',
            'entity_id' => $cert->id,
        ]);
    }

    public function test_supervisor_can_grant_manual_eligibility_and_exception(): void
    {
        $enrollment = RoundEnrollment::create([
            'round_id' => $this->round->id,
            'user_id' => $this->student->id,
            'enrolled_by_admin_id' => $this->supervisor->id,
            'enrolled_at' => now(),
            'enrollment_type' => 'manual_admin',
            'status' => 'active',
        ]);

        Sanctum::actingAs($this->supervisor);

        // Grant manual eligibility for no-project round
        $resManual = $this->postJson("/api/v1/admin/rounds/{$this->round->uuid}/certificates/manual-eligibility", [
            'enrollment_uuid' => $enrollment->uuid,
            'notes' => 'Completed all sessions successfully',
        ]);
        $resManual->assertStatus(201);

        $this->assertDatabaseHas('certificate_requests', [
            'round_id' => $this->round->id,
            'user_id' => $this->student->id,
            'eligibility_source' => 'admin_manual',
        ]);
    }
}
