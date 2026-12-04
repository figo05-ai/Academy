<?php

namespace Tests\Feature;

use App\Models\AuditLog;
use App\Models\Certificate;
use App\Models\Course;
use App\Models\Round;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Tests\TestCase;

class Phase04AAuthorizationRemediationTest extends TestCase
{
    use RefreshDatabase;

    private User $supervisor;
    private User $courseAdmin;
    private User $studentA;
    private User $studentB;
    private Course $courseA;
    private Course $courseB;
    private Round $roundA;
    private Round $roundB;

    protected function setUp(): void
    {
        parent::setUp();

        $this->supervisor = User::factory()->create([
            'name' => 'Global Supervisor',
            'is_admin' => true,
            'is_supervisor' => true,
            'is_active' => true,
        ]);

        $this->courseAdmin = User::factory()->create([
            'name' => 'Course A Admin',
            'is_admin' => true,
            'is_active' => true,
        ]);

        $this->studentA = User::factory()->create([
            'name' => 'Student Alpha',
            'email' => 'alpha@student.test',
            'is_admin' => false,
            'is_active' => true,
        ]);

        $this->studentB = User::factory()->create([
            'name' => 'Student Beta',
            'email' => 'beta@student.test',
            'is_admin' => false,
            'is_active' => true,
        ]);

        $this->courseA = Course::create([
            'title' => 'Assigned Landscape Course',
            'description' => 'Assigned course description',
            'price' => 1500,
        ]);

        $this->courseB = Course::create([
            'title' => 'Secret Unassigned Course',
            'description' => 'Unassigned course description',
            'price' => 2500,
        ]);

        // Assign courseAdmin strictly to courseA
        DB::table('admin_course_assignments')->insert([
            'user_id' => $this->courseAdmin->id,
            'course_id' => $this->courseA->id,
            'assigned_by_admin_id' => $this->supervisor->id,
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        $this->roundA = Round::create([
            'course_id' => $this->courseA->id,
            'round_number' => 1,
            'title' => 'Round A1',
            'type' => 'online',
            'status' => 'active',
            'capacity' => 20,
            'enrolled_count' => 0,
            'start_date' => now()->subDay(),
            'end_date' => now()->addMonth(),
            'is_project_required' => true,
            'created_by_admin_id' => $this->supervisor->id,
        ]);

        $this->roundB = Round::create([
            'course_id' => $this->courseB->id,
            'round_number' => 1,
            'title' => 'Round B1',
            'type' => 'online',
            'status' => 'active',
            'capacity' => 20,
            'enrolled_count' => 0,
            'start_date' => now()->subDay(),
            'end_date' => now()->addMonth(),
            'is_project_required' => true,
            'created_by_admin_id' => $this->supervisor->id,
        ]);
    }

    public function test_global_supervisor_can_import_historical_certificate(): void
    {
        $response = $this->actingAs($this->supervisor)
            ->postJson('/api/v1/admin/certificates/historical/import', [
                'certificate_number' => 'HIST-2024-001',
                'issue_date' => '2024-05-15',
                'student_name_english' => 'Ahmed Hassan',
                'student_name_arabic' => 'أحمد حسن',
                'course_title' => $this->courseA->title,
                'round_title' => '2024 Cohort',
            ]);

        $response->assertStatus(201);
        $this->assertDatabaseHas('certificates', [
            'certificate_number' => 'HIST-2024-001',
            'is_historical' => true,
        ]);
    }

    public function test_course_admin_cannot_import_historical_certificate(): void
    {
        $response = $this->actingAs($this->courseAdmin)
            ->postJson('/api/v1/admin/certificates/historical/import', [
                'certificate_number' => 'HIST-2024-002',
                'issue_date' => '2024-05-15',
                'student_name_english' => 'Unauthorized Import',
                'course_title' => $this->courseA->title,
            ]);

        $response->assertStatus(403);
        $this->assertDatabaseMissing('certificates', [
            'certificate_number' => 'HIST-2024-002',
        ]);
    }

    public function test_student_cannot_import_historical_certificate(): void
    {
        $response = $this->actingAs($this->studentA)
            ->postJson('/api/v1/admin/certificates/historical/import', [
                'certificate_number' => 'HIST-2024-003',
                'issue_date' => '2024-05-15',
                'student_name_english' => 'Student Import',
                'course_title' => $this->courseA->title,
            ]);

        $response->assertStatus(403);
    }

    public function test_course_admin_can_access_assigned_course_details_without_admin_directory_leak(): void
    {
        $response = $this->actingAs($this->courseAdmin)
            ->getJson("/api/v1/admin/courses/{$this->courseA->uuid}/details");

        $response->assertStatus(200)
            ->assertJsonPath('course.uuid', $this->courseA->uuid)
            ->assertJsonPath('course.title', $this->courseA->title)
            ->assertJsonPath('candidate_admins', []);
    }

    public function test_course_admin_cannot_access_unassigned_course_details(): void
    {
        $response = $this->actingAs($this->courseAdmin)
            ->getJson("/api/v1/admin/courses/{$this->courseB->uuid}/details");

        $response->assertStatus(403);
    }

    public function test_course_admin_can_list_students_within_assigned_round_or_course_with_search_and_pagination(): void
    {
        $response = $this->actingAs($this->courseAdmin)
            ->getJson("/api/v1/admin/students?round_uuid={$this->roundA->uuid}&search=Alpha&per_page=10");

        $response->assertStatus(200)
            ->assertJsonCount(1, 'students')
            ->assertJsonPath('students.0.uuid', $this->studentA->uuid)
            ->assertJsonPath('students.0.email', 'alpha@student.test')
            ->assertJsonStructure([
                'students' => [['uuid', 'name', 'email']],
                'meta' => ['current_page', 'last_page', 'per_page', 'total'],
            ]);

        // Ensure no sensitive or numeric ID fields are leaked
        $studentPayload = $response->json('students.0');
        $this->assertArrayNotHasKey('id', $studentPayload);
        $this->assertArrayNotHasKey('password', $studentPayload);
        $this->assertArrayNotHasKey('remember_token', $studentPayload);
        $this->assertArrayNotHasKey('google_id', $studentPayload);
    }

    public function test_course_admin_cannot_list_students_without_scope_or_for_unassigned_course_or_round(): void
    {
        // Unscoped request (attempting to dump full academy student directory)
        $this->actingAs($this->courseAdmin)
            ->getJson('/api/v1/admin/students')
            ->assertStatus(403);

        // Unassigned round
        $this->actingAs($this->courseAdmin)
            ->getJson("/api/v1/admin/students?round_uuid={$this->roundB->uuid}")
            ->assertStatus(403);

        // Unassigned course
        $this->actingAs($this->courseAdmin)
            ->getJson("/api/v1/admin/students?course_uuid={$this->courseB->uuid}")
            ->assertStatus(403);
    }

    public function test_global_supervisor_can_list_all_students_with_pagination(): void
    {
        $response = $this->actingAs($this->supervisor)
            ->getJson('/api/v1/admin/students?per_page=1');

        $response->assertStatus(200)
            ->assertJsonCount(1, 'students')
            ->assertJsonPath('meta.total', 2)
            ->assertJsonPath('meta.last_page', 2);
    }

    public function test_course_admin_cannot_access_catalog_compare_or_import_catalog_course(): void
    {
        $this->actingAs($this->courseAdmin)
            ->getJson('/api/v1/admin/courses/catalog-compare')
            ->assertStatus(403);

        $this->actingAs($this->courseAdmin)
            ->postJson('/api/v1/admin/courses', [
                'title' => 'Catalog Imported Course',
                'description' => 'Imported description',
                'price' => 1500,
            ])
            ->assertStatus(403);
    }

    public function test_global_supervisor_can_access_catalog_compare_and_import_course(): void
    {
        $this->actingAs($this->supervisor)
            ->getJson('/api/v1/admin/courses/catalog-compare')
            ->assertStatus(200)
            ->assertJsonStructure(['comparison']);

        $this->actingAs($this->supervisor)
            ->postJson('/api/v1/admin/courses', [
                'title' => 'دبلومة المكتب الفني الشاملة',
                'description' => 'وصف معتمد من الكتالوج',
                'price' => 3500,
            ])
            ->assertStatus(201);
    }

    public function test_course_admin_overview_isolates_metrics_historical_claims_and_audit_logs(): void
    {
        // Historical claim on Course A (assigned) vs Course B (unassigned)
        Certificate::create([
            'certificate_number' => 'CLM-A-001',
            'issue_date' => now(),
            'issuance_year' => now()->year,
            'student_name_english' => 'Student A',
            'student_name_arabic' => 'طالب أ',
            'course_id' => $this->courseA->id,
            'course_title' => $this->courseA->title,
            'is_historical' => true,
            'claim_status' => 'pending_approval',
            'is_active' => true,
        ]);

        Certificate::create([
            'certificate_number' => 'CLM-B-001',
            'issue_date' => now(),
            'issuance_year' => now()->year,
            'student_name_english' => 'Student B',
            'student_name_arabic' => 'طالب ب',
            'course_id' => $this->courseB->id,
            'course_title' => $this->courseB->title,
            'is_historical' => true,
            'claim_status' => 'pending_approval',
            'is_active' => true,
        ]);

        // Audit log on Course A vs Course B vs Global User
        AuditLog::record($this->supervisor, 'course_updated', $this->courseA, null, ['title' => 'Updated A']);
        AuditLog::record($this->supervisor, 'course_updated', $this->courseB, null, ['title' => 'Secret Course B Log']);
        AuditLog::record($this->supervisor, 'official_english_name_corrected', $this->studentB, null, ['name' => 'Secret Student']);

        $response = $this->actingAs($this->courseAdmin)
            ->getJson('/api/v1/admin/academy/overview');

        $response->assertStatus(200)
            ->assertJsonPath('is_supervisor', false)
            ->assertJsonPath('stats.total_courses', 1)
            ->assertJsonPath('stats.pending_historical_claims', 1)
            ->assertJsonPath('stats.total_registered_students', 0)
            ->assertJsonCount(1, 'courses')
            ->assertJsonPath('courses.0.uuid', $this->courseA->uuid)
            ->assertJsonCount(1, 'recent_audit_logs')
            ->assertJsonPath('recent_audit_logs.0.entity_type', 'Course');

        // Ensure unassigned Course B title or student audit log is not leaked anywhere in JSON
        $json = $response->getContent();
        $this->assertStringNotContainsString($this->courseB->uuid, $json);
        $this->assertStringNotContainsString($this->courseB->title, $json);
        $this->assertStringNotContainsString('official_english_name_corrected', $json);
    }

    public function test_guest_receives_401_on_all_admin_endpoints(): void
    {
        $this->getJson('/api/v1/admin/academy/overview')->assertStatus(401);
        $this->getJson("/api/v1/admin/courses/{$this->courseA->uuid}/details")->assertStatus(401);
        $this->getJson('/api/v1/admin/students')->assertStatus(401);
        $this->getJson('/api/v1/admin/courses/catalog-compare')->assertStatus(401);
        $this->postJson('/api/v1/admin/certificates/historical/import', [])->assertStatus(401);
    }
}
