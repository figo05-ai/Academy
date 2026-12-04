<?php

namespace Tests\Feature;

use App\Models\AutocadLicense;
use App\Models\Certificate;
use App\Models\Course;
use App\Models\QuestionnaireAnswer;
use App\Models\QuestionnaireQuestion;
use App\Models\QuestionnaireSubmission;
use App\Models\Round;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Tests\TestCase;

class BackendSecurityIntegrityBatchTest extends TestCase
{
    use RefreshDatabase;

    private User $supervisor1;
    private User $supervisor2;
    private User $courseAdmin;
    private User $student;
    private Course $course;
    private Round $round;

    protected function setUp(): void
    {
        parent::setUp();

        $this->supervisor1 = User::factory()->create([
            'name' => 'Supervisor One',
            'email' => 'sup1@academy.test',
            'is_admin' => true,
            'is_supervisor' => true,
            'is_active' => true,
        ]);

        $this->supervisor2 = User::factory()->create([
            'name' => 'Supervisor Two',
            'email' => 'sup2@academy.test',
            'is_admin' => true,
            'is_supervisor' => true,
            'is_active' => true,
        ]);

        $this->course = Course::create([
            'title' => 'Landscape Architectural Design',
            'description' => 'Test Course Description',
            'price' => 1500,
        ]);

        $this->courseAdmin = User::factory()->create([
            'name' => 'Course Admin',
            'email' => 'ca@academy.test',
            'is_admin' => true,
            'is_active' => true,
        ]);

        DB::table('admin_course_assignments')->insert([
            'user_id' => $this->courseAdmin->id,
            'course_id' => $this->course->id,
            'assigned_by_admin_id' => $this->supervisor1->id,
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        $this->student = User::factory()->create([
            'name' => 'Test Student',
            'email' => 'student@academy.test',
            'is_admin' => false,
            'is_active' => true,
        ]);

        $this->round = Round::create([
            'course_id' => $this->course->id,
            'round_number' => 1,
            'title' => 'Round 1',
            'type' => 'online',
            'status' => 'active',
            'capacity' => 30,
            'enrolled_count' => 0,
            'start_date' => now()->subDays(5),
            'end_date' => now()->addDays(25),
            'is_project_required' => false,
            'created_by_admin_id' => $this->supervisor1->id,
        ]);
    }

    public function test_questionnaire_question_creation_and_reordering(): void
    {
        $this->actingAs($this->courseAdmin, 'sanctum');

        $res1 = $this->postJson("/api/v1/admin/courses/{$this->course->uuid}/questionnaires", [
            'question_text' => 'How would you rate the instructor?',
            'question_type' => 'star_rating',
            'is_required' => true,
            'sort_order' => 1,
        ]);
        $res1->assertStatus(201);
        $q1Uuid = $res1->json('data.uuid');

        $res2 = $this->postJson("/api/v1/admin/courses/{$this->course->uuid}/questionnaires", [
            'question_text' => 'Was the course content clear?',
            'question_type' => 'single_choice',
            'options' => ['Yes', 'No', 'Partially'],
            'is_required' => true,
            'sort_order' => 2,
        ]);
        $res2->assertStatus(201);
        $q2Uuid = $res2->json('data.uuid');

        // Reorder questions
        $reorderRes = $this->postJson("/api/v1/admin/courses/{$this->course->uuid}/questionnaires/reorder", [
            'question_uuids' => [$q2Uuid, $q1Uuid],
        ]);
        $reorderRes->assertStatus(200);

        $q2 = QuestionnaireQuestion::where('uuid', $q2Uuid)->first();
        $this->assertEquals(0, $q2->sort_order);

        $q1 = QuestionnaireQuestion::where('uuid', $q1Uuid)->first();
        $this->assertEquals(1, $q1->sort_order);
    }

    public function test_questionnaire_version_immutability_when_answers_exist(): void
    {
        $q = QuestionnaireQuestion::create([
            'course_id' => $this->course->id,
            'version' => '1.0',
            'question_text' => 'Original Question Text',
            'question_type' => 'star_rating',
            'is_required' => true,
            'sort_order' => 0,
            'is_active' => true,
            'created_by_admin_id' => $this->courseAdmin->id,
        ]);

        $cert = Certificate::create([
            'user_id' => $this->student->id,
            'course_id' => $this->course->id,
            'round_id' => $this->round->id,
            'course_title' => $this->course->title,
            'certificate_number' => 'CERT-1001',
            'student_name_arabic' => 'طالب تجريبي',
            'student_name_english' => 'Test Student',
            'is_active' => true,
            'issued_at' => now(),
        ]);

        $submission = QuestionnaireSubmission::create([
            'certificate_id' => $cert->id,
            'course_id' => $this->course->id,
            'round_id' => $this->round->id,
            'user_id' => $this->student->id,
            'submitted_at' => now(),
        ]);

        QuestionnaireAnswer::create([
            'submission_id' => $submission->id,
            'question_id' => $q->id,
            'question_text_snapshot' => $q->question_text,
            'question_type_snapshot' => $q->question_type,
            'question_version_snapshot' => $q->version,
            'rating_value' => 5,
        ]);

        $this->actingAs($this->courseAdmin, 'sanctum');

        // Update the question's text
        $updateRes = $this->putJson("/api/v1/admin/courses/{$this->course->uuid}/questionnaires/{$q->uuid}", [
            'question_text' => 'Updated and Revised Question Text',
            'question_type' => 'star_rating',
        ]);

        $updateRes->assertStatus(200);

        // Original question MUST remain inactive and intact
        $qOriginal = $q->fresh();
        $this->assertFalse((bool) $qOriginal->is_active);
        $this->assertEquals('Original Question Text', $qOriginal->question_text);
        $this->assertEquals(1, $qOriginal->answers()->count());

        // A new question version MUST have been created
        $newQuestionUuid = $updateRes->json('data.uuid');
        $this->assertNotEquals($q->uuid, $newQuestionUuid);

        $newQ = QuestionnaireQuestion::where('uuid', $newQuestionUuid)->first();
        $this->assertTrue((bool) $newQ->is_active);
        $this->assertEquals('Updated and Revised Question Text', $newQ->question_text);
        $this->assertEquals('2.0', $newQ->version);
        $this->assertEquals(0, $newQ->answers()->count());
    }

    public function test_questionnaire_safe_deletion_preserves_historic_records(): void
    {
        $q = QuestionnaireQuestion::create([
            'course_id' => $this->course->id,
            'version' => '1.0',
            'question_text' => 'Question with historic submission',
            'question_type' => 'text',
            'is_required' => false,
            'is_active' => true,
            'created_by_admin_id' => $this->courseAdmin->id,
        ]);

        $cert = Certificate::create([
            'user_id' => $this->student->id,
            'course_id' => $this->course->id,
            'round_id' => $this->round->id,
            'course_title' => $this->course->title,
            'certificate_number' => 'CERT-1002',
            'student_name_arabic' => 'طالب تجريبي',
            'student_name_english' => 'Test Student',
            'is_active' => true,
            'issued_at' => now(),
        ]);

        $submission = QuestionnaireSubmission::create([
            'certificate_id' => $cert->id,
            'course_id' => $this->course->id,
            'round_id' => $this->round->id,
            'user_id' => $this->student->id,
            'submitted_at' => now(),
        ]);

        QuestionnaireAnswer::create([
            'submission_id' => $submission->id,
            'question_id' => $q->id,
            'question_text_snapshot' => $q->question_text,
            'question_type_snapshot' => $q->question_type,
            'question_version_snapshot' => $q->version,
            'text_answer' => 'Great experience',
        ]);

        $this->actingAs($this->courseAdmin, 'sanctum');

        $deleteRes = $this->deleteJson("/api/v1/admin/courses/{$this->course->uuid}/questionnaires/{$q->uuid}");
        $deleteRes->assertStatus(200);

        // Record must NOT be deleted from DB, but soft-deactivated
        $this->assertDatabaseHas('questionnaire_questions', [
            'id' => $q->id,
            'is_active' => false,
        ]);
        $this->assertDatabaseHas('questionnaire_answers', [
            'question_id' => $q->id,
            'text_answer' => 'Great experience',
        ]);
    }

    public function test_supervisor_role_backup_prevents_demoting_or_disabling_last_supervisor(): void
    {
        // supervisor1 demotes supervisor2 -> Allowed because supervisor1 remains
        $this->actingAs($this->supervisor1, 'sanctum');

        $res1 = $this->putJson("/api/v1/admin/users/{$this->supervisor2->uuid}", [
            'name' => $this->supervisor2->name,
            'email' => $this->supervisor2->email,
            'is_admin' => false,
        ]);
        $res1->assertStatus(200);

        // Now supervisor1 is the ONLY active supervisor
        $this->assertEquals(1, User::where('is_admin', true)->where('is_active', true)->whereDoesntHave('adminCourseAssignments')->count());

        // Attempting to demote supervisor1 through an API call
        $res2 = $this->putJson("/api/v1/admin/users/{$this->supervisor1->uuid}", [
            'name' => $this->supervisor1->name,
            'email' => $this->supervisor1->email,
            'is_admin' => false,
        ]);
        $res2->assertStatus(422);

        // Attempting to toggle active status of the only supervisor
        $res3 = $this->postJson("/api/v1/admin/users/{$this->supervisor1->uuid}/toggle-status");
        $res3->assertStatus(422);
    }

    public function test_cad_device_cryptographic_token_binding(): void
    {
        $device = bin2hex(random_bytes(32));
        $code = strtoupper(bin2hex(random_bytes(5)));
        $verifier = bin2hex(random_bytes(32));
        $challenge = hash('sha256', $verifier);

        DB::table('autocad_device_requests')->insert([
            'device_hash' => hash('sha256', $device),
            'code_hash' => hash('sha256', $code),
            'challenge' => $challenge,
            'remember' => true,
            'user_id' => $this->student->id,
            'expires_at' => now()->addMinutes(10),
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        AutocadLicense::create([
            'user_id' => $this->student->id,
            'is_active' => true,
            'activated_at' => now(),
        ]);

        // Exchange device token
        $exchangeRes = $this->postJson('/api/v1/autocad/auth/exchange', [
            'device_code' => $device,
            'verifier' => $verifier,
        ]);

        $exchangeRes->assertStatus(200);
        $exchangeRes->assertJson(['status' => 'success', 'device_bound' => true]);
        $token = $exchangeRes->json('token');

        // Status check with correct matching device
        $statusRes = $this->withHeader('Authorization', "Bearer {$token}")
            ->withHeader('X-Device-Code', $device)
            ->getJson('/api/v1/autocad/license/status');

        $statusRes->assertStatus(200);
        $statusRes->assertJson(['authorized' => true, 'is_licensed' => true]);

        // Status check with WRONG device code -> MUST fail with 403 DEVICE_MISMATCH
        $wrongDevice = bin2hex(random_bytes(32));
        $tamperedRes = $this->withHeader('Authorization', "Bearer {$token}")
            ->withHeader('X-Device-Code', $wrongDevice)
            ->getJson('/api/v1/autocad/license/status');

        $tamperedRes->assertStatus(403);
        $tamperedRes->assertJson(['error_code' => 'DEVICE_MISMATCH']);
    }
}
