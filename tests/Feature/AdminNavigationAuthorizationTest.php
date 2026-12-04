<?php

namespace Tests\Feature;

use App\Models\Course;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

/**
 * Role-based navigation and admin authorization.
 *
 * Verifies that the backend (not the navbar) is the enforcement point for every
 * admin surface: guests are redirected to sign-in on legacy web routes and get
 * 401 on the API, students get 403, admins are allowed.
 */
class AdminNavigationAuthorizationTest extends TestCase
{
    use RefreshDatabase;

    private User $student;
    private User $admin;
    private User $supervisor;

    protected function setUp(): void
    {
        parent::setUp();

        $this->student = User::factory()->create([
            'name' => 'Regular Student',
            'is_admin' => false,
            'is_active' => true,
        ]);

        $this->admin = User::factory()->create([
            'name' => 'Course Admin',
            'is_admin' => true,
            'is_supervisor' => false,
            'is_active' => true,
        ]);

        $this->supervisor = User::factory()->create([
            'name' => 'Global Supervisor',
            'is_admin' => true,
            'is_supervisor' => true,
            'is_active' => true,
        ]);

        Course::create([
            'title' => 'Landscape Basics',
            'description' => 'Public course',
            'price' => 1000,
        ]);
    }

    public function test_guest_cannot_read_admin_api_endpoints(): void
    {
        $this->getJson('/api/v1/admin/courses')->assertStatus(401);
        $this->getJson('/api/v1/admin/certificates')->assertStatus(401);
        $this->getJson('/api/v1/admin/users')->assertStatus(401);
    }

    public function test_student_is_forbidden_from_admin_api_endpoints(): void
    {
        $this->actingAs($this->student, 'sanctum')
            ->getJson('/api/v1/admin/courses')
            ->assertStatus(403);

        $this->actingAs($this->student, 'sanctum')
            ->getJson('/api/v1/admin/certificates')
            ->assertStatus(403);

        $this->actingAs($this->student, 'sanctum')
            ->postJson('/api/v1/admin/courses', [
                'title' => 'Unauthorized course',
                'description' => 'nope',
                'price' => 1,
            ])
            ->assertStatus(403);

        $this->actingAs($this->student, 'sanctum')
            ->postJson('/api/v1/admin/certificates/historical/import', [])
            ->assertStatus(403);
    }

    public function test_admin_can_read_admin_api_endpoints(): void
    {
        $this->actingAs($this->admin, 'sanctum')
            ->getJson('/api/v1/admin/courses')
            ->assertOk();

        $this->actingAs($this->supervisor, 'sanctum')
            ->getJson('/api/v1/admin/certificates')
            ->assertOk();
    }

    public function test_guest_is_redirected_from_legacy_admin_pages_to_sign_in(): void
    {
        // The legacy guard sends guests to Laravel's /login, which itself
        // redirects to the Next.js /signin page.
        $this->get('/admin/academy')
            ->assertStatus(302)
            ->assertRedirectContains('/login');

        $this->get('/login')->assertStatus(302)->assertRedirectContains('/signin');

        $this->get('/admin/academy/courses')->assertStatus(302);
    }

    public function test_student_gets_403_on_legacy_admin_pages(): void
    {
        $this->actingAs($this->student)
            ->get('/admin/academy')
            ->assertStatus(403);

        $this->actingAs($this->student)
            ->get('/admin/academy/certificates')
            ->assertStatus(403);

        $this->actingAs($this->student)
            ->get('/admin/users')
            ->assertStatus(403);
    }

    public function test_admin_reaches_legacy_admin_redirects(): void
    {
        $this->actingAs($this->admin)
            ->get('/admin/academy')
            ->assertStatus(302)
            ->assertRedirectContains('/admin/academy');

        $this->actingAs($this->supervisor)
            ->get('/admin/users')
            ->assertStatus(302);
    }

    /**
     * Student-facing certificate flows must keep working while admin surfaces
     * stay closed (the certificates system is intentionally untouched).
     */
    public function test_student_certificate_services_still_work(): void
    {
        $this->actingAs($this->student, 'sanctum')
            ->getJson('/api/v1/student/certificates/eligibility')
            ->assertOk()
            ->assertJsonPath('data.has_certificate_access', false);

        $this->actingAs($this->student, 'sanctum')
            ->getJson('/api/v1/notifications')
            ->assertOk();

        // Public verification stays open to everyone.
        $this->postJson('/api/v1/certificates/verify', ['certificate_number' => 'LTO-9999-000000'])
            ->assertStatus(404);
    }
}
