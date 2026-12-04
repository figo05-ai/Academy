<?php

namespace Tests\Feature;

use App\Models\Course;
use App\Models\Round;
use App\Models\RoundEnrollment;
use App\Models\Session;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class CourseManagementTest extends TestCase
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
        Storage::fake('public');

        // Global Supervisor
        $this->supervisor = User::factory()->create([
            'is_admin' => true,
            'is_supervisor' => true,
            'is_active' => true,
        ]);

        // Course Admin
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

        // Course A
        $this->courseA = Course::create([
            'title' => 'AutoCAD Landscape Design',
            'description' => 'Comprehensive AutoCAD course',
            'price' => 1000,
        ]);

        // Course B
        $this->courseB = Course::create([
            'title' => '3ds Max & Corona Render',
            'description' => 'Advanced 3ds Max course',
            'price' => 1500,
        ]);

        // Assign courseAdmin to Course A only
        $this->courseA->assignedAdmins()->attach($this->courseAdmin->id, [
            'assigned_by_admin_id' => $this->supervisor->id,
            'created_at' => now(),
            'updated_at' => now(),
        ]);
    }

    public function test_supervisor_can_list_all_courses(): void
    {
        $response = $this->actingAs($this->supervisor, 'sanctum')
            ->getJson('/api/v1/admin/courses');

        $response->assertOk()
            ->assertJsonCount(2, 'data')
            ->assertJsonStructure([
                'data' => [
                    '*' => [
                        'uuid',
                        'title',
                        'description',
                        'price',
                        'rounds_count',
                        'total_students_count',
                        'can_delete',
                    ],
                ],
            ]);
    }

    public function test_course_admin_only_sees_assigned_courses(): void
    {
        $response = $this->actingAs($this->courseAdmin, 'sanctum')
            ->getJson('/api/v1/admin/courses');

        $response->assertOk()
            ->assertJsonCount(1, 'data');

        $this->assertEquals($this->courseA->uuid, $response->json('data.0.uuid'));
    }

    public function test_student_cannot_access_admin_courses(): void
    {
        $response = $this->actingAs($this->student, 'sanctum')
            ->getJson('/api/v1/admin/courses');

        $response->assertForbidden();
    }

    public function test_supervisor_can_create_course(): void
    {
        $image = UploadedFile::fake()->image('course_cover.jpg');

        $response = $this->actingAs($this->supervisor, 'sanctum')
            ->postJson('/api/v1/admin/courses', [
                'title' => 'New Test Landscape Course',
                'description' => 'In-depth landscape training description.',
                'price' => 2500,
                'image' => $image,
            ]);

        $response->assertCreated()
            ->assertJsonPath('data.title', 'New Test Landscape Course')
            ->assertJsonPath('data.price', 2500);

        $this->assertDatabaseHas('courses', [
            'title' => 'New Test Landscape Course',
            'price' => 2500,
        ]);

        $this->assertDatabaseHas('audit_logs', [
            'action' => 'course_created',
        ]);
    }

    public function test_course_admin_cannot_create_course(): void
    {
        $response = $this->actingAs($this->courseAdmin, 'sanctum')
            ->postJson('/api/v1/admin/courses', [
                'title' => 'Unauthorized Course',
                'description' => 'Should fail',
                'price' => 500,
            ]);

        $response->assertForbidden();
    }

    public function test_supervisor_and_assigned_admin_can_update_course(): void
    {
        // Assigned admin updates Course A
        $response = $this->actingAs($this->courseAdmin, 'sanctum')
            ->putJson("/api/v1/admin/courses/{$this->courseA->uuid}", [
                'title' => 'AutoCAD Landscape Design Updated',
                'description' => 'Updated description content.',
                'price' => 1200,
            ]);

        $response->assertOk()
            ->assertJsonPath('data.title', 'AutoCAD Landscape Design Updated')
            ->assertJsonPath('data.price', 1200);

        // Unassigned admin cannot update Course B
        $responseDenied = $this->actingAs($this->courseAdmin, 'sanctum')
            ->putJson("/api/v1/admin/courses/{$this->courseB->uuid}", [
                'title' => 'Malicious Rename',
                'description' => 'Hacked',
                'price' => 1,
            ]);

        $responseDenied->assertForbidden();
    }

    public function test_cannot_delete_course_with_dependent_rounds(): void
    {
        // Create a round under Course A
        Round::create([
            'course_id' => $this->courseA->id,
            'round_number' => 1,
            'title' => 'Round 1',
            'type' => 'online',
            'status' => 'active',
            'capacity' => 25,
            'start_date' => now(),
            'end_date' => now()->addMonth(),
            'is_project_required' => true,
            'created_by_admin_id' => $this->supervisor->id,
        ]);

        $response = $this->actingAs($this->supervisor, 'sanctum')
            ->deleteJson("/api/v1/admin/courses/{$this->courseA->uuid}");

        $response->assertStatus(422)
            ->assertJsonStructure(['errors' => ['course']]);

        $this->assertDatabaseHas('courses', ['id' => $this->courseA->id]);
    }

    public function test_supervisor_can_delete_empty_clean_course(): void
    {
        $emptyCourse = Course::create([
            'title' => 'Temporary Clean Course',
            'description' => 'To be deleted',
            'price' => 500,
        ]);

        $response = $this->actingAs($this->supervisor, 'sanctum')
            ->deleteJson("/api/v1/admin/courses/{$emptyCourse->uuid}");

        $response->assertOk()
            ->assertJson(['success' => true]);

        $this->assertDatabaseMissing('courses', ['id' => $emptyCourse->id]);
        $this->assertDatabaseHas('audit_logs', [
            'action' => 'course_deleted',
        ]);
    }

    public function test_course_sessions_crud(): void
    {
        // 1. Create session
        $storeRes = $this->actingAs($this->supervisor, 'sanctum')
            ->postJson("/api/v1/admin/courses/{$this->courseA->uuid}/sessions", [
                'title' => 'المحاضرة الأولى: مقدمة في التصميم',
                'category_name' => 'المقدمة',
                'description' => 'شرح واجهة البرنامج',
                'drive_link' => 'https://drive.google.com/test',
            ]);

        $storeRes->assertCreated()
            ->assertJsonPath('session.title', 'المحاضرة الأولى: مقدمة في التصميم')
            ->assertJsonPath('session.order_number', 1);

        $sessionId = $storeRes->json('session.id');

        // 2. Update session
        $updateRes = $this->actingAs($this->supervisor, 'sanctum')
            ->putJson("/api/v1/admin/courses/{$this->courseA->uuid}/sessions/{$sessionId}", [
                'title' => 'المحاضرة الأولى: مقدمة معدلة',
            ]);

        $updateRes->assertOk()
            ->assertJsonPath('session.title', 'المحاضرة الأولى: مقدمة معدلة');

        // 3. List sessions
        $listRes = $this->actingAs($this->supervisor, 'sanctum')
            ->getJson("/api/v1/admin/courses/{$this->courseA->uuid}/sessions");

        $listRes->assertOk()
            ->assertJsonCount(1, 'sessions');

        // 4. Delete session
        $deleteRes = $this->actingAs($this->supervisor, 'sanctum')
            ->deleteJson("/api/v1/admin/courses/{$this->courseA->uuid}/sessions/{$sessionId}");

        $deleteRes->assertOk();
        $this->assertDatabaseMissing('course_sessions', ['id' => $sessionId]);
    }

    public function test_catalog_comparison_returns_accurate_status(): void
    {
        $response = $this->actingAs($this->supervisor, 'sanctum')
            ->getJson('/api/v1/admin/courses/catalog-compare');

        $response->assertOk()
            ->assertJsonStructure([
                'comparison' => [
                    '*' => [
                        'id',
                        'title',
                        'title_en',
                        'category',
                        'catalog_source',
                        'description',
                        'image_path',
                        'suggested_price',
                        'exists_in_database',
                    ],
                ],
                'summary' => [
                    'total_catalog_courses',
                    'existing_in_database',
                    'missing_from_database',
                ],
            ]);

        $this->assertEquals(6, $response->json('summary.total_catalog_courses'));
    }

    public function test_admin_overview_returns_enriched_metrics(): void
    {
        $response = $this->actingAs($this->supervisor, 'sanctum')
            ->getJson('/api/v1/admin/academy/overview');

        $response->assertOk()
            ->assertJsonStructure([
                'is_supervisor',
                'stats' => [
                    'total_rounds',
                    'active_rounds',
                    'draft_rounds',
                    'closed_rounds',
                    'archived_rounds',
                    'total_courses',
                    'courses_with_active_rounds',
                    'courses_without_rounds',
                    'round_students_count',
                    'legacy_students_count',
                    'total_students',
                    'total_registered_students',
                    'total_capacity',
                    'active_enrolled',
                    'occupancy_pct',
                    'pending_project_reviews',
                    'approved_projects',
                    'published_projects',
                    'pending_certificate_requests',
                    'issued_certificates',
                    'pending_historical_claims',
                    'total_questionnaire_submissions',
                ],
                'warnings',
                'recent_audit_logs',
                'courses',
            ]);
    }

    public function test_paginated_listing_returns_meta_and_respects_page_size(): void
    {
        for ($i = 1; $i <= 25; $i++) {
            Course::create([
                'title' => "Pagination Course {$i}",
                'description' => 'Pagination coverage course',
                'price' => 500 + $i,
            ]);
        }

        $response = $this->actingAs($this->supervisor, 'sanctum')
            ->getJson('/api/v1/admin/courses?per_page=9&page=1');

        $response->assertOk()
            ->assertJsonCount(9, 'data')
            ->assertJsonPath('meta.current_page', 1)
            ->assertJsonPath('meta.per_page', 9)
            ->assertJsonPath('meta.total', 27)
            ->assertJsonPath('meta.last_page', 3);

        $this->actingAs($this->supervisor, 'sanctum')
            ->getJson('/api/v1/admin/courses?per_page=9&page=3')
            ->assertOk()
            ->assertJsonCount(9, 'data')
            ->assertJsonPath('meta.current_page', 3);
    }

    public function test_paginated_listing_keeps_search_and_filters_applied_across_pages(): void
    {
        for ($i = 1; $i <= 12; $i++) {
            $course = Course::create([
                'title' => "Landscape Batch {$i}",
                'description' => 'Landscape design track',
                'price' => 1000,
            ]);
            if ($i <= 10) {
                Round::create([
                    'course_id' => $course->id,
                    'title' => "Active Round {$i}",
                    'round_number' => $i,
                    'type' => 'online',
                    'capacity' => 30,
                    'status' => 'active',
                    'start_date' => now()->addDays($i),
                    'end_date' => now()->addDays($i + 30),
                    'is_project_required' => false,
                    'created_by_admin_id' => $this->supervisor->id,
                ]);
            }
        }

        $page1 = $this->actingAs($this->supervisor, 'sanctum')
            ->getJson('/api/v1/admin/courses?per_page=9&page=1&search=Landscape&round_status=active');
        $page2 = $this->actingAs($this->supervisor, 'sanctum')
            ->getJson('/api/v1/admin/courses?per_page=9&page=2&search=Landscape&round_status=active');

        $page1->assertOk()->assertJsonCount(9, 'data')->assertJsonPath('meta.total', 10)->assertJsonPath('meta.last_page', 2);
        $page2->assertOk()->assertJsonCount(1, 'data')->assertJsonPath('meta.current_page', 2);

        $page1Uuids = collect($page1->json('data'))->pluck('uuid');
        $page2Uuids = collect($page2->json('data'))->pluck('uuid');
        $this->assertCount(0, $page1Uuids->intersect($page2Uuids));
    }

    public function test_paginated_listing_scopes_course_admin_to_assigned_courses(): void
    {
        $response = $this->actingAs($this->courseAdmin, 'sanctum')
            ->getJson('/api/v1/admin/courses?per_page=9&page=1');

        $response->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('meta.total', 1)
            ->assertJsonPath('meta.last_page', 1);
    }

    public function test_paginated_listing_rejects_invalid_per_page_and_sort(): void
    {
        $this->actingAs($this->supervisor, 'sanctum')
            ->getJson('/api/v1/admin/courses?per_page=500')
            ->assertStatus(422);

        $this->actingAs($this->supervisor, 'sanctum')
            ->getJson('/api/v1/admin/courses?sort_by=bogus')
            ->assertStatus(422);
    }
}
