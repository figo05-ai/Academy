<?php

namespace Tests\Feature;

use App\Models\AuditLog;
use App\Models\AutocadLicense;
use App\Models\Course;
use App\Models\MaxtreeLicense;
use App\Models\SketchupLicense;
use App\Models\User;
use App\Services\Routing\LegacyRedirectService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Tests\TestCase;

class Phase04BUserManagementTest extends TestCase
{
    use RefreshDatabase;

    private User $supervisor;
    private User $courseAdmin;
    private User $student;
    private Course $course1;
    private Course $course2;

    protected function setUp(): void
    {
        parent::setUp();

        $this->supervisor = User::factory()->create([
            'name' => 'المشرف العام',
            'email' => 'supervisor@example.com',
            'is_admin' => true,
            'is_supervisor' => true,
            'is_active' => true,
        ]);

        $this->courseAdmin = User::factory()->create([
            'name' => 'مشرف كورس',
            'email' => 'admin@example.com',
            'is_admin' => true,
            'is_active' => true,
        ]);

        $this->student = User::factory()->create([
            'name' => 'طالب تجريبي',
            'email' => 'student@example.com',
            'official_english_name' => 'Student Demo',
            'is_admin' => false,
            'is_active' => true,
        ]);

        $this->course1 = Course::create([
            'title' => 'كورس اللآندسكيب 1',
            'description' => 'وصف الكورس 1',
            'price' => 1000,
            'status' => 'published',
            'is_active' => true,
        ]);

        $this->course2 = Course::create([
            'title' => 'كورس اللآندسكيب 2',
            'description' => 'وصف الكورس 2',
            'price' => 1200,
            'status' => 'published',
            'is_active' => true,
        ]);

        // Assign courseAdmin to course1 in admin_course_assignments table
        DB::table('admin_course_assignments')->insert([
            'user_id' => $this->courseAdmin->id,
            'course_id' => $this->course1->id,
            'assigned_by_admin_id' => $this->supervisor->id,
            'created_at' => now(),
            'updated_at' => now(),
        ]);
    }

    public function test_supervisor_can_list_users_with_stats_and_pagination(): void
    {
        $response = $this->actingAs($this->supervisor)
            ->getJson('/api/v1/admin/users?per_page=10');

        $response->assertOk()
            ->assertJsonStructure([
                'stats' => ['total', 'students', 'course_admins', 'supervisors', 'active', 'inactive'],
                'courses',
                'users',
                'meta' => ['total', 'per_page', 'current_page', 'last_page'],
            ]);

        $this->assertEquals(3, $response->json('stats.total'));
        $this->assertEquals(1, $response->json('stats.students'));
        $this->assertEquals(1, $response->json('stats.course_admins'));
        $this->assertEquals(1, $response->json('stats.supervisors'));
        $this->assertEquals(3, $response->json('meta.total'));
    }

    public function test_supervisor_can_filter_users_by_role_status_and_cad(): void
    {
        // Grant student an active AutoCAD license
        AutocadLicense::create([
            'user_id' => $this->student->id,
            'is_active' => true,
        ]);

        // Filter by role student
        $resRole = $this->actingAs($this->supervisor)->getJson('/api/v1/admin/users?role=student');
        $resRole->assertOk();
        $this->assertEquals(1, $resRole->json('meta.total'));
        $this->assertEquals($this->student->uuid, $resRole->json('users.0.uuid'));

        // Filter by CAD autocad
        $resCad = $this->actingAs($this->supervisor)->getJson('/api/v1/admin/users?cad=autocad');
        $resCad->assertOk();
        $this->assertEquals(1, $resCad->json('meta.total'));
        $this->assertEquals($this->student->uuid, $resCad->json('users.0.uuid'));

        // Filter by inactive status
        $this->student->forceFill(['is_active' => false])->save();
        $resInactive = $this->actingAs($this->supervisor)->getJson('/api/v1/admin/users?status=inactive');
        $resInactive->assertOk();
        $this->assertEquals(1, $resInactive->json('meta.total'));
        $this->assertEquals($this->student->uuid, $resInactive->json('users.0.uuid'));

        // Search by keyword
        $resSearch = $this->actingAs($this->supervisor)->getJson('/api/v1/admin/users?search=student@example.com');
        $resSearch->assertOk();
        $this->assertEquals(1, $resSearch->json('meta.total'));
    }

    public function test_supervisor_can_view_single_user_details(): void
    {
        $response = $this->actingAs($this->supervisor)
            ->getJson("/api/v1/admin/users/{$this->student->uuid}");

        $response->assertOk()
            ->assertJson([
                'user' => [
                    'uuid' => $this->student->uuid,
                    'name' => 'طالب تجريبي',
                    'email' => 'student@example.com',
                ],
            ])
            ->assertJsonStructure([
                'user' => [
                    'uuid',
                    'legacy_courses',
                    'round_enrollments',
                    'assigned_courses',
                    'licenses' => [
                        'autocad',
                        'sketchup',
                        'maxtree',
                    ],
                ],
            ]);
    }

    public function test_supervisor_can_update_user_profile_and_role(): void
    {
        $response = $this->actingAs($this->supervisor)
            ->putJson("/api/v1/admin/users/{$this->student->uuid}", [
                'name' => 'طالب محدث',
                'email' => 'student.updated@example.com',
                'official_english_name' => 'Updated Student',
                'is_admin' => true,
                'is_active' => true,
            ]);

        $response->assertOk()
            ->assertJson([
                'message' => 'تم تحديث بيانات المستخدم بنجاح.',
            ]);

        $this->student->refresh();
        $this->assertEquals('طالب محدث', $this->student->name);
        $this->assertEquals('student.updated@example.com', $this->student->email);
        $this->assertEquals('Updated Student', $this->student->official_english_name);
        $this->assertTrue((bool) $this->student->is_admin);

        // Verify audit log
        $this->assertDatabaseHas('audit_logs', [
            'action' => 'user_updated',
            'entity_type' => 'User',
            'entity_id' => $this->student->id,
        ]);
    }

    public function test_supervisor_can_toggle_user_status(): void
    {
        $response = $this->actingAs($this->supervisor)
            ->postJson("/api/v1/admin/users/{$this->student->uuid}/toggle-status");

        $response->assertOk()
            ->assertJson([
                'is_active' => false,
            ]);

        $this->student->refresh();
        $this->assertFalse((bool) $this->student->is_active);

        // Verify audit log
        $this->assertDatabaseHas('audit_logs', [
            'action' => 'user_status_toggled',
            'entity_type' => 'User',
            'entity_id' => $this->student->id,
        ]);
    }

    public function test_supervisor_cannot_deactivate_self(): void
    {
        $response = $this->actingAs($this->supervisor)
            ->postJson("/api/v1/admin/users/{$this->supervisor->uuid}/toggle-status");

        $response->assertStatus(422)
            ->assertJson([
                'message' => 'لا يمكنك تعطيل حسابك الشخصي.',
            ]);

        $this->supervisor->refresh();
        $this->assertTrue((bool) $this->supervisor->is_active);
    }

    public function test_supervisor_can_sync_legacy_courses_and_assigned_courses(): void
    {
        // Sync direct course_user enrollments
        $resCourses = $this->actingAs($this->supervisor)
            ->putJson("/api/v1/admin/users/{$this->student->uuid}/courses", [
                'course_uuids' => [$this->course1->uuid, $this->course2->uuid],
            ]);

        $resCourses->assertOk()
            ->assertJson(['message' => 'تم تحديث الدورات المباشرة للمستخدم بنجاح.']);

        $this->assertEquals(2, $this->student->courses()->count());

        // Sync admin_course_assignments for courseAdmin
        $resAssigned = $this->actingAs($this->supervisor)
            ->putJson("/api/v1/admin/users/{$this->courseAdmin->uuid}/assigned-courses", [
                'course_uuids' => [$this->course2->uuid],
            ]);

        $resAssigned->assertOk()
            ->assertJson(['message' => 'تم تحديث صلاحيات إدارة الكورسات بنجاح.']);

        $this->assertEquals(1, $this->courseAdmin->assignedCourses()->count());
        $this->assertEquals($this->course2->id, $this->courseAdmin->assignedCourses()->first()->id);
    }

    public function test_supervisor_can_manage_cad_licenses_via_api(): void
    {
        $expiry = Carbon::now()->addMonths(6)->toDateString();

        // 1. AutoCAD License
        $resCad = $this->actingAs($this->supervisor)
            ->putJson("/api/v1/admin/users/{$this->student->uuid}/autocad-license", [
                'is_active' => true,
                'expires_at' => $expiry,
                'notes' => 'AutoCAD License granted via API',
            ]);
        $resCad->assertOk()
            ->assertJson([
                'message' => 'تم تحديث ترخيص AutoCAD بنجاح.',
                'license' => [
                    'is_active' => true,
                    'notes' => 'AutoCAD License granted via API',
                ],
            ]);
        $this->assertDatabaseHas('autocad_licenses', [
            'user_id' => $this->student->id,
            'is_active' => true,
            'notes' => 'AutoCAD License granted via API',
        ]);

        // 2. SketchUp License
        $resSketchup = $this->actingAs($this->supervisor)
            ->putJson("/api/v1/admin/users/{$this->student->uuid}/sketchup-license", [
                'is_active' => true,
                'expires_at' => $expiry,
                'notes' => 'SketchUp License granted via API',
            ]);
        $resSketchup->assertOk()
            ->assertJson([
                'message' => 'تم تحديث ترخيص SketchUp بنجاح.',
                'license' => [
                    'is_active' => true,
                    'notes' => 'SketchUp License granted via API',
                ],
            ]);
        $this->assertDatabaseHas('sketchup_licenses', [
            'user_id' => $this->student->id,
            'is_active' => true,
            'notes' => 'SketchUp License granted via API',
        ]);

        // 3. Maxtree License
        $resMaxtree = $this->actingAs($this->supervisor)
            ->putJson("/api/v1/admin/users/{$this->student->uuid}/maxtree-license", [
                'is_active' => true,
                'expires_at' => $expiry,
                'notes' => 'Maxtree License granted via API',
            ]);
        $resMaxtree->assertOk()
            ->assertJson([
                'message' => 'تم تحديث ترخيص Maxtree بنجاح.',
                'license' => [
                    'is_active' => true,
                    'notes' => 'Maxtree License granted via API',
                ],
            ]);
        $this->assertDatabaseHas('maxtree_licenses', [
            'user_id' => $this->student->id,
            'is_active' => true,
            'notes' => 'Maxtree License granted via API',
        ]);
    }

    public function test_course_admin_and_student_forbidden_from_user_management(): void
    {
        // Course Admin cannot list users
        $this->actingAs($this->courseAdmin)
            ->getJson('/api/v1/admin/users')
            ->assertForbidden();

        // Student cannot list users
        $this->actingAs($this->student)
            ->getJson('/api/v1/admin/users')
            ->assertForbidden();

        // Course Admin cannot edit users
        $this->actingAs($this->courseAdmin)
            ->putJson("/api/v1/admin/users/{$this->student->uuid}", ['name' => 'Hack', 'email' => 'hack@example.com'])
            ->assertForbidden();

        // Course Admin cannot toggle status
        $this->actingAs($this->courseAdmin)
            ->postJson("/api/v1/admin/users/{$this->student->uuid}/toggle-status")
            ->assertForbidden();

        // Course Admin cannot grant CAD licenses
        $this->actingAs($this->courseAdmin)
            ->putJson("/api/v1/admin/users/{$this->student->uuid}/autocad-license", ['is_active' => true])
            ->assertForbidden();
    }

    public function test_guest_unauthorized_from_user_management(): void
    {
        $this->getJson('/api/v1/admin/users')
            ->assertUnauthorized();

        $this->putJson("/api/v1/admin/users/{$this->student->uuid}", ['name' => 'Guest', 'email' => 'guest@example.com'])
            ->assertUnauthorized();
    }

    public function test_legacy_blade_routes_redirect_to_nextjs_frontend(): void
    {
        // /admin/users redirects to Next.js users hub
        $response = $this->actingAs($this->supervisor)->get('/admin/users');
        $response->assertRedirect(LegacyRedirectService::frontendUrl('admin/academy/users'));

        // /admin/users/{id}/sketchup-license/edit redirects to Next.js users hub
        $response2 = $this->actingAs($this->supervisor)->get("/admin/users/{$this->student->id}/sketchup-license/edit");
        $response2->assertRedirect(LegacyRedirectService::frontendUrl('admin/academy/users'));
    }
}
