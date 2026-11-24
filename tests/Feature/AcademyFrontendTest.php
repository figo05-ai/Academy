<?php

namespace Tests\Feature;

use App\Models\Course;
use App\Models\Round;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Str;
use Tests\TestCase;

class AcademyFrontendTest extends TestCase
{
    use RefreshDatabase;

    protected User $student;
    protected User $supervisor;
    protected Course $course;
    protected string $frontendUrl;

    protected function setUp(): void
    {
        parent::setUp();

        $this->frontendUrl = rtrim(config('app.frontend_url', 'http://localhost:3000'), '/');

        $this->supervisor = User::factory()->create([
            'is_admin' => true,
            'email' => 'supervisor@academy.test',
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

    public function test_root_homepage_redirects_to_nextjs_frontend(): void
    {
        $response = $this->get(route('home'));

        $response->assertRedirect($this->frontendUrl);
    }

    public function test_login_page_redirects_to_nextjs_signin(): void
    {
        $response = $this->get(route('login'));

        $response->assertRedirect($this->frontendUrl . '/signin');
    }

    public function test_register_page_redirects_to_nextjs_signup(): void
    {
        $response = $this->get(route('register'));

        $response->assertRedirect($this->frontendUrl . '/signup');
    }

    public function test_logout_invalidates_session_and_redirects_to_nextjs_signin(): void
    {
        $response = $this->actingAs($this->student)->post(route('logout'));

        $response->assertRedirect($this->frontendUrl . '/signin');
        $this->assertGuest();
    }

    public function test_student_dashboard_redirects_to_nextjs_dashboard(): void
    {
        $response = $this->actingAs($this->student)->get(route('user.dashboard'));

        $response->assertRedirect($this->frontendUrl . '/user/dashboard');
    }

    public function test_student_explore_courses_redirects_to_nextjs_course_list(): void
    {
        $response = $this->actingAs($this->student)->get(route('user.explore_courses'));

        $response->assertRedirect($this->frontendUrl . '/course-list');
    }

    public function test_student_my_courses_redirects_to_nextjs_dashboard(): void
    {
        $response = $this->actingAs($this->student)->get(route('user.my_courses'));

        $response->assertRedirect($this->frontendUrl . '/user/dashboard');
    }

    public function test_student_course_details_redirects_to_nextjs_course_list(): void
    {
        $response = $this->actingAs($this->student)->get(route('user.course_details', $this->course->uuid));

        $response->assertRedirect($this->frontendUrl . '/course-list');
    }

    public function test_public_courses_page_redirects_to_nextjs_course_list(): void
    {
        $response = $this->get(route('courses.index'));

        $response->assertRedirect($this->frontendUrl . '/course-list');
    }

    public function test_student_invitation_landing_redirects_to_nextjs_invitation(): void
    {
        $rawToken = 'test-invitation-token-12345';
        $response = $this->get(route('invitations.web.show', $rawToken));

        $response->assertRedirect($this->frontendUrl . '/invitation/' . $rawToken);
    }

    public function test_public_certificate_verification_redirects_to_nextjs(): void
    {
        $certUuid = (string) Str::uuid();
        $response = $this->get(route('certificates.verify.web', $certUuid));

        $response->assertRedirect($this->frontendUrl . '/certificates/verify/' . $certUuid);
    }

    public function test_admin_academy_pages_redirect_to_nextjs_admin_academy(): void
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

        // General admin root
        $responseAdmin = $this->get(route('admin.index'));
        $responseAdmin->assertRedirect($this->frontendUrl . '/admin/academy');

        // Admin academy overview
        $responseOverview = $this->get(route('admin.academy.index'));
        $responseOverview->assertRedirect($this->frontendUrl . '/admin/academy');

        // Admin course rounds
        $responseCourses = $this->get(route('admin.academy.courses.rounds', $this->course->uuid));
        $responseCourses->assertRedirect($this->frontendUrl . '/admin/academy/courses');

        // Admin create round
        $responseCreate = $this->get(route('admin.academy.rounds.create', $this->course->uuid));
        $responseCreate->assertRedirect($this->frontendUrl . '/admin/academy/rounds');

        // Admin round hub
        $responseRound = $this->get(route('admin.academy.rounds.show', $round->uuid));
        $responseRound->assertRedirect($this->frontendUrl . '/admin/academy/rounds');
    }
}
