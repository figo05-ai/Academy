<?php

namespace Tests\Feature;

use App\Models\Certificate;
use App\Models\Course;
use App\Models\Project;
use App\Models\Round;
use App\Models\RoundEnrollment;
use App\Models\RoundInvitationLink;
use App\Models\Session;
use App\Models\StudentProjectSubmission;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Str;
use Tests\TestCase;

class AcademyFrontendTest extends TestCase
{
    use RefreshDatabase;

    protected User $student;
    protected User $supervisor;
    protected User $courseAdmin;
    protected Course $course;
    protected Round $round;
    protected string $frontendUrl;

    protected function setUp(): void
    {
        parent::setUp();

        $this->frontendUrl = rtrim(config('app.frontend_url', 'http://localhost:3000'), '/');

        $this->supervisor = User::factory()->create([
            'is_admin' => true,
            'is_active' => true,
            'email' => 'supervisor@academy.test',
        ]);

        $this->courseAdmin = User::factory()->create([
            'is_admin' => true,
            'is_active' => true,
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

        $this->round = Round::create([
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
            'is_project_required' => true,
        ]);
    }

    /*
    |--------------------------------------------------------------------------
    | Core Entry Point & Authentication Redirect Tests
    |--------------------------------------------------------------------------
    */

    public function test_root_homepage_redirects_to_nextjs_frontend(): void
    {
        $response = $this->get(route('home'));

        $response->assertStatus(302);
        $response->assertRedirect($this->frontendUrl);
    }

    public function test_login_page_redirects_to_nextjs_signin(): void
    {
        $response = $this->get(route('login'));

        $response->assertStatus(302);
        $response->assertRedirect($this->frontendUrl . '/signin');
    }

    public function test_register_page_redirects_to_nextjs_signup(): void
    {
        $response = $this->get(route('register'));

        $response->assertStatus(302);
        $response->assertRedirect($this->frontendUrl . '/signup');
    }

    public function test_logout_invalidates_session_and_redirects_to_nextjs_signin(): void
    {
        $response = $this->actingAs($this->student)->post(route('logout'));

        $response->assertStatus(302);
        $response->assertRedirect($this->frontendUrl . '/signin');
        $this->assertGuest();
    }

    /*
    |--------------------------------------------------------------------------
    | Context-Preserving Course Deep-Link Redirect Tests
    |--------------------------------------------------------------------------
    */

    public function test_admin_course_rounds_deep_link_preserves_course_uuid(): void
    {
        // 1. When accessed using valid Course UUID
        $responseUuid = $this->actingAs($this->supervisor)->get(route('admin.academy.courses.rounds', $this->course->uuid));
        $responseUuid->assertStatus(302);
        $responseUuid->assertRedirect($this->frontendUrl . '/admin/academy/courses/' . $this->course->uuid . '/rounds');

        // 2. When accessed using internal numeric ID, resolves UUID and NEVER exposes numeric ID
        $responseNumeric = $this->actingAs($this->supervisor)->get(route('admin.academy.courses.rounds', (string) $this->course->id));
        $responseNumeric->assertStatus(302);
        $responseNumeric->assertRedirect($this->frontendUrl . '/admin/academy/courses/' . $this->course->uuid . '/rounds');
        $this->assertStringNotContainsString('/admin/academy/courses/' . $this->course->id . '/', $responseNumeric->headers->get('Location'));
    }

    public function test_admin_create_round_deep_link_preserves_course_uuid(): void
    {
        // 1. UUID deep link
        $responseUuid = $this->actingAs($this->supervisor)->get(route('admin.academy.rounds.create', $this->course->uuid));
        $responseUuid->assertStatus(302);
        $responseUuid->assertRedirect($this->frontendUrl . '/admin/academy/courses/' . $this->course->uuid . '/rounds/create');

        // 2. Numeric ID deep link
        $responseNumeric = $this->actingAs($this->supervisor)->get(route('admin.academy.rounds.create', (string) $this->course->id));
        $responseNumeric->assertStatus(302);
        $responseNumeric->assertRedirect($this->frontendUrl . '/admin/academy/courses/' . $this->course->uuid . '/rounds/create');
        $this->assertStringNotContainsString('/courses/' . $this->course->id . '/', $responseNumeric->headers->get('Location'));
    }

    public function test_admin_course_certificate_templates_deep_link_preserves_course_uuid(): void
    {
        $response = $this->actingAs($this->supervisor)->get(route('admin.academy.courses.templates', $this->course->uuid));

        $response->assertStatus(302);
        $response->assertRedirect($this->frontendUrl . '/admin/academy/courses/' . $this->course->uuid . '/certificate-templates');
    }

    public function test_nonexistent_course_safely_redirects_to_academy_index(): void
    {
        $fakeUuid = (string) Str::uuid();
        $response = $this->actingAs($this->supervisor)->get(route('admin.academy.courses.rounds', $fakeUuid));

        $response->assertStatus(302);
        $response->assertRedirect($this->frontendUrl . '/admin/academy');
    }

    /*
    |--------------------------------------------------------------------------
    | Context-Preserving Round Deep-Link Redirect Tests
    |--------------------------------------------------------------------------
    */

    public function test_admin_round_hub_deep_link_preserves_round_uuid(): void
    {
        // 1. Access by UUID
        $responseUuid = $this->actingAs($this->supervisor)->get(route('admin.academy.rounds.show', $this->round->uuid));
        $responseUuid->assertStatus(302);
        $responseUuid->assertRedirect($this->frontendUrl . '/admin/academy/rounds/' . $this->round->uuid);

        // 2. Access by numeric ID
        $responseNumeric = $this->actingAs($this->supervisor)->get(route('admin.academy.rounds.show', (string) $this->round->id));
        $responseNumeric->assertStatus(302);
        $this->assertNotEquals($this->frontendUrl . '/admin/academy/rounds/' . $this->round->id, $responseNumeric->headers->get('Location'));
        $this->assertMatchesRegularExpression('/\/admin\/academy\/rounds\/[0-9a-fA-F-]{36}$/', $responseNumeric->headers->get('Location'));
    }

    public function test_admin_round_edit_deep_link_preserves_round_uuid(): void
    {
        // 1. Access by UUID
        $responseUuid = $this->actingAs($this->supervisor)->get(route('admin.academy.rounds.edit', $this->round->uuid));
        $responseUuid->assertStatus(302);
        $responseUuid->assertRedirect($this->frontendUrl . '/admin/academy/rounds/' . $this->round->uuid . '/edit');

        // 2. Access by numeric ID
        $responseNumeric = $this->actingAs($this->supervisor)->get(route('admin.academy.rounds.edit', (string) $this->round->id));
        $responseNumeric->assertStatus(302);
        $responseNumeric->assertRedirect($this->frontendUrl . '/admin/academy/rounds/' . $this->round->uuid . '/edit');
    }

    public function test_admin_round_projects_deep_link_preserves_round_uuid(): void
    {
        $response = $this->actingAs($this->supervisor)->get(route('admin.academy.rounds.projects', $this->round->uuid));

        $response->assertStatus(302);
        $response->assertRedirect($this->frontendUrl . '/admin/academy/rounds/' . $this->round->uuid . '/projects');
    }

    public function test_admin_round_single_project_deep_link_preserves_both_uuids(): void
    {
        $submission = StudentProjectSubmission::create([
            'uuid' => (string) Str::uuid(),
            'round_id' => $this->round->id,
            'user_id' => $this->student->id,
            'status' => 'submitted',
        ]);

        // 1. By UUIDs
        $responseUuid = $this->actingAs($this->supervisor)->get(route('admin.academy.rounds.projects.show', [
            'round' => $this->round->uuid,
            'project' => $submission->uuid,
        ]));
        $responseUuid->assertStatus(302);
        $responseUuid->assertRedirect($this->frontendUrl . '/admin/academy/rounds/' . $this->round->uuid . '/projects/' . $submission->uuid);

        // 2. By numeric IDs
        $responseNumeric = $this->actingAs($this->supervisor)->get(route('admin.academy.rounds.projects.show', [
            'round' => (string) $this->round->id,
            'project' => (string) $submission->id,
        ]));
        $responseNumeric->assertStatus(302);
        $responseNumeric->assertRedirect($this->frontendUrl . '/admin/academy/rounds/' . $this->round->uuid . '/projects/' . $submission->uuid);
    }

    public function test_nonexistent_round_safely_redirects_to_academy_index(): void
    {
        $fakeUuid = (string) Str::uuid();
        $response = $this->actingAs($this->supervisor)->get(route('admin.academy.rounds.show', $fakeUuid));

        $response->assertStatus(302);
        $response->assertRedirect($this->frontendUrl . '/admin/academy');
    }

    /*
    |--------------------------------------------------------------------------
    | Student Course & Round Deep-Link Redirect Tests
    |--------------------------------------------------------------------------
    */

    public function test_student_course_details_deep_link_preserves_course_uuid(): void
    {
        // 1. By UUID
        $responseUuid = $this->actingAs($this->student)->get(route('user.course_details', $this->course->uuid));
        $responseUuid->assertStatus(302);
        $responseUuid->assertRedirect($this->frontendUrl . '/single-course?id=' . $this->course->uuid);

        // 2. By numeric ID
        $responseNumeric = $this->actingAs($this->student)->get(route('user.course_details', (string) $this->course->id));
        $responseNumeric->assertStatus(302);
        $responseNumeric->assertRedirect($this->frontendUrl . '/single-course?id=' . $this->course->uuid);
        $redirectQuery = [];
        parse_str((string) parse_url($responseNumeric->headers->get('Location'), PHP_URL_QUERY), $redirectQuery);
        $this->assertNotSame((string) $this->course->id, (string) ($redirectQuery['id'] ?? ''));
        $this->assertSame($this->course->uuid, (string) ($redirectQuery['id'] ?? ''));

        // 3. Nonexistent course
        $responseInvalid = $this->actingAs($this->student)->get(route('user.course_details', 'invalid-course-uuid'));
        $responseInvalid->assertStatus(302);
        $responseInvalid->assertRedirect($this->frontendUrl . '/course-list');
    }

    public function test_public_course_show_deep_link_preserves_course_uuid(): void
    {
        $response = $this->get(route('courses.show', $this->course->uuid));

        $response->assertStatus(302);
        $response->assertRedirect($this->frontendUrl . '/single-course?id=' . $this->course->uuid);
    }

    public function test_student_round_project_deep_link_preserves_round_uuid(): void
    {
        // 1. User round project route
        $response = $this->actingAs($this->student)->get(route('user.rounds.project', $this->round->uuid));
        $response->assertStatus(302);
        $response->assertRedirect($this->frontendUrl . '/user/rounds/' . $this->round->uuid . '/project');

        // 2. User round show route
        $responseShow = $this->actingAs($this->student)->get(route('user.rounds.show', (string) $this->round->id));
        $responseShow->assertStatus(302);
        $responseShow->assertRedirect($this->frontendUrl . '/user/rounds/' . $this->round->uuid . '/project');
    }

    /*
    |--------------------------------------------------------------------------
    | Student Dashboard, Certificates & Invitation Redirect Tests
    |--------------------------------------------------------------------------
    */

    public function test_student_dashboard_redirects_to_nextjs_dashboard(): void
    {
        $response = $this->actingAs($this->student)->get(route('user.dashboard'));

        $response->assertStatus(302);
        $response->assertRedirect($this->frontendUrl . '/user/dashboard');
    }

    public function test_student_explore_courses_redirects_to_nextjs_course_list(): void
    {
        $response = $this->actingAs($this->student)->get(route('user.explore_courses'));

        $response->assertStatus(302);
        $response->assertRedirect($this->frontendUrl . '/course-list');
    }

    public function test_student_my_courses_redirects_to_nextjs_dashboard(): void
    {
        $response = $this->actingAs($this->student)->get(route('user.my_courses'));

        $response->assertStatus(302);
        $response->assertRedirect($this->frontendUrl . '/user/dashboard');
    }

    public function test_student_certificates_redirects_to_nextjs_certificates(): void
    {
        $response = $this->actingAs($this->student)->get(route('user.certificates'));

        $response->assertStatus(302);
        $response->assertRedirect($this->frontendUrl . '/user/certificates');
    }

    public function test_public_courses_page_redirects_to_nextjs_course_list(): void
    {
        $response = $this->get(route('courses.index'));

        $response->assertStatus(302);
        $response->assertRedirect($this->frontendUrl . '/course-list');
    }

    public function test_student_invitation_landing_redirects_to_nextjs_invitation(): void
    {
        $rawToken = 'test-invitation-token-12345';
        $response = $this->get(route('invitations.web.show', $rawToken));

        $response->assertStatus(302);
        $response->assertRedirect($this->frontendUrl . '/invitation/' . $rawToken);
    }

    public function test_public_certificate_verification_redirects_to_nextjs(): void
    {
        $certUuid = (string) Str::uuid();
        $response = $this->get(route('certificates.verify.web', $certUuid));

        $response->assertStatus(302);
        $response->assertRedirect($this->frontendUrl . '/certificates/verify/' . $certUuid);
    }

    public function test_admin_root_and_overview_redirects(): void
    {
        $responseAdmin = $this->actingAs($this->supervisor)->get(route('admin.index'));
        $responseAdmin->assertStatus(302);
        $responseAdmin->assertRedirect($this->frontendUrl . '/admin/academy');

        $responseOverview = $this->actingAs($this->supervisor)->get(route('admin.academy.index'));
        $responseOverview->assertStatus(302);
        $responseOverview->assertRedirect($this->frontendUrl . '/admin/academy');

        $responseCerts = $this->actingAs($this->supervisor)->get(route('admin.academy.certificates'));
        $responseCerts->assertStatus(302);
        $responseCerts->assertRedirect($this->frontendUrl . '/admin/academy/certificates');
    }

    /*
    |--------------------------------------------------------------------------
    | Restored Meaningful Regression Coverage (Business Logic & Authorization)
    |--------------------------------------------------------------------------
    */

    public function test_student_draft_round_restricts_project_submission_access(): void
    {
        $draftRound = Round::create([
            'uuid' => (string) Str::uuid(),
            'course_id' => $this->course->id,
            'created_by_admin_id' => $this->supervisor->id,
            'round_number' => 99,
            'title' => 'Draft Cohort Test',
            'type' => 'online',
            'capacity' => 20,
            'status' => 'draft',
            'start_date' => now()->addDays(5),
            'end_date' => now()->addDays(35),
            'is_project_required' => true,
        ]);

        RoundEnrollment::create([
            'uuid' => (string) Str::uuid(),
            'round_id' => $draftRound->id,
            'user_id' => $this->student->id,
            'enrollment_type' => 'manual_admin',
            'enrolled_by_admin_id' => $this->supervisor->id,
            'status' => 'active',
            'enrolled_at' => now(),
        ]);

        // 1. Inspecting draft round project requirement returns can_submit = false
        $showResponse = $this->actingAs($this->student)->getJson('/api/v1/rounds/' . $draftRound->uuid . '/project');
        $showResponse->assertStatus(200);
        $showResponse->assertJsonPath('can_submit', false);
        $showResponse->assertJsonPath('round.status', 'draft');

        // 2. Attempting to submit project to a draft round must be forbidden (403)
        $file = \Illuminate\Http\UploadedFile::fake()->image('project.jpg');
        $response = $this->actingAs($this->student)->postJson('/api/v1/rounds/' . $draftRound->uuid . '/projects', [
            'project_title' => 'Early Submission Attempt',
            'images' => [$file],
        ]);

        $this->assertContains($response->getStatusCode(), [403, 422]);
    }

    public function test_invitation_link_validation_and_token_hash_lookup(): void
    {
        $rawToken = 'early-bird-token-' . Str::random(16);
        $link = RoundInvitationLink::create([
            'uuid' => (string) Str::uuid(),
            'round_id' => $this->round->id,
            'created_by_admin_id' => $this->supervisor->id,
            'name' => 'Early Bird Link',
            'token_hash' => hash('sha256', $rawToken),
            'max_uses' => 5,
            'used_count' => 0,
            'expires_at' => now()->addDays(7),
            'is_revoked' => false,
            'is_suspended' => false,
        ]);

        // 1. Valid invitation lookup returns 200 with correct round info
        $validResponse = $this->getJson('/api/v1/invitations/' . $rawToken);
        $validResponse->assertStatus(200);
        $validResponse->assertJsonPath('data.round.uuid', $this->round->uuid);
        $validResponse->assertJsonPath('data.link_name', 'Early Bird Link');

        // 2. Suspended link returns valid = false and is_suspended = true; enrollment returns 422
        $link->update(['is_suspended' => true]);
        $suspendedResponse = $this->getJson('/api/v1/invitations/' . $rawToken);
        $suspendedResponse->assertStatus(200);
        $suspendedResponse->assertJsonPath('data.valid', false);
        $suspendedResponse->assertJsonPath('data.is_suspended', true);

        $enrollSuspended = $this->actingAs($this->student)->postJson('/api/v1/invitations/' . $rawToken . '/enroll');
        $enrollSuspended->assertStatus(422);

        // 3. Invalid token returns 422 Validation Error
        $invalidResponse = $this->getJson('/api/v1/invitations/completely-bogus-token');
        $invalidResponse->assertStatus(422);
    }

    public function test_public_certificate_verification_api_returns_authentic_metadata(): void
    {
        $certUuid = (string) Str::uuid();

        // 1. Invalid certificate
        $invalidRes = $this->getJson('/api/v1/certificates/verify/' . $certUuid);
        $invalidRes->assertStatus(404);

        // 2. Active authentic certificate
        $cert = Certificate::create([
            'uuid' => $certUuid,
            'certificate_number' => 'LTOA-2026-REGRESS',
            'course_id' => $this->course->id,
            'user_id' => $this->student->id,
            'course_title' => $this->course->title,
            'student_name_arabic' => 'مهندس ديكور',
            'student_name_english' => 'Landscape Architect',
            'issue_date' => now()->toDateString(),
            'issuance_year' => 2026,
            'is_active' => true,
        ]);

        $validRes = $this->getJson('/api/v1/certificates/verify/' . $certUuid);
        $validRes->assertStatus(200);
        $validRes->assertJsonPath('data.certificate_number', 'LTOA-2026-REGRESS');
        $validRes->assertJsonPath('data.student_name_arabic', 'مهندس ديكور');
        $validRes->assertJsonPath('data.student_name_english', 'Landscape Architect');
        $validRes->assertJsonPath('data.is_verified', true);
    }

    public function test_public_gallery_api_includes_legacy_projects(): void
    {
        Project::create([
            'image_path' => 'projects/test_legacy.jpg',
            'facebook_link' => 'https://facebook.com/test',
            'drive_link' => 'https://drive.google.com/test',
        ]);

        $response = $this->getJson('/api/v1/gallery/projects');
        $response->assertStatus(200);
        $data = $response->json('data');
        $this->assertNotEmpty($data);
        $this->assertSame('legacy-1', $data[0]['uuid']);
        $this->assertSame('/storage/projects/test_legacy.jpg', $data[0]['cover_image']['view_url']);
    }

    public function test_course_content_api_and_drive_link_protection(): void
    {
        $session = Session::create([
            'course_id' => $this->course->id,
            'title' => 'Lecture 1: Foundations',
            'category_name' => 'Lectures',
            'drive_link' => 'https://drive.google.com/test-lecture',
            'order_number' => 1,
        ]);

        // 1. Unauthenticated / non-enrolled user sees course info and session titles, but drive_link is protected (null)
        $anonRes = $this->getJson('/api/v1/courses/' . $this->course->uuid . '/content');
        $anonRes->assertStatus(200);
        $anonRes->assertJsonPath('course.title', $this->course->title);
        $anonRes->assertJsonPath('course.is_enrolled', false);
        $anonRes->assertJsonPath('course.sessions.0.drive_link', null);

        // 2. Enrolled student receives drive_link access
        $this->student->courses()->attach($this->course->id, ['status' => 'active']);
        $enrolledRes = $this->actingAs($this->student)->getJson('/api/v1/courses/' . $this->course->uuid . '/content');
        $enrolledRes->assertStatus(200);
        $enrolledRes->assertJsonPath('course.is_enrolled', true);
        $enrolledRes->assertJsonPath('course.sessions.0.drive_link', 'https://drive.google.com/test-lecture');
    }

    public function test_student_dashboard_returns_legacy_courses(): void
    {
        $this->student->courses()->attach($this->course->id, ['status' => 'active']);

        $res = $this->actingAs($this->student)->getJson('/api/v1/student/dashboard');
        $res->assertStatus(200);
        $res->assertJsonPath('stats.active_courses_count', 1);
        $res->assertJsonPath('legacy_courses.0.uuid', $this->course->uuid);
        $res->assertJsonPath('legacy_courses.0.title', $this->course->title);
    }
}
