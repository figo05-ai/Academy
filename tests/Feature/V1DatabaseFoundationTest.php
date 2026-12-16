<?php

namespace Tests\Feature;

use App\Models\AdminCourseAssignment;
use App\Models\AuditLog;
use App\Models\Certificate;
use App\Models\CertificateDownloadGrant;
use App\Models\CertificateRequest;
use App\Models\CertificateSequence;
use App\Models\CertificateTemplate;
use App\Models\Course;
use App\Models\CourseEvaluation;
use App\Models\ProjectReviewLog;
use App\Models\ProjectSubmissionFile;
use App\Models\ProjectSubmissionRevision;
use App\Models\QuestionnaireAnswer;
use App\Models\QuestionnaireQuestion;
use App\Models\QuestionnaireSubmission;
use App\Models\Round;
use App\Models\RoundEnrollment;
use App\Models\RoundInvitationLink;
use App\Models\RoundProjectRequirement;
use App\Models\StudentProjectSubmission;
use App\Models\User;
use Illuminate\Database\QueryException;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Tests\TestCase;

class V1DatabaseFoundationTest extends TestCase
{
    use RefreshDatabase;

    public function test_users_and_courses_have_v1_fields(): void
    {
        $user = User::factory()->create([
            'name' => 'محمد أحمد',
            'official_english_name' => 'Mohamed Ahmed',
        ]);

        $course = Course::create([
            'title' => 'دورة اللآندسكيب والتنفيذ',
            'description' => 'دورة هندسية للمكتب الفني',
            'price' => 500.00,
            'certificate_template' => 'landscape_gold',
        ]);

        $this->assertEquals('Mohamed Ahmed', $user->fresh()->official_english_name);
        $this->assertEquals('landscape_gold', $course->fresh()->certificate_template);
    }

    public function test_rounds_can_be_created_with_constraints(): void
    {
        $admin = User::factory()->create(['is_admin' => true]);
        $course = Course::create(['title' => 'Course 1', 'price' => 100]);

        $round = Round::create([
            'course_id' => $course->id,
            'round_number' => 1,
            'title' => 'فوج 1 - مباشر',
            'type' => 'online',
            'status' => 'active',
            'capacity' => 30,
            'start_date' => now(),
            'end_date' => now()->addDays(30),
            'is_project_required' => true,
            'created_by_admin_id' => $admin->id,
        ]);

        $this->assertDatabaseHas('rounds', [
            'id' => $round->id,
            'round_number' => 1,
            'type' => 'online',
            'status' => 'active',
        ]);

        // Verify unique constraint on course_id and round_number
        $this->expectException(QueryException::class);
        Round::create([
            'course_id' => $course->id,
            'round_number' => 1, // Duplicate round_number in same course
            'title' => 'فوج مكرر',
            'type' => 'recorded',
            'capacity' => 30,
            'start_date' => now(),
            'end_date' => now()->addDays(30),
            'is_project_required' => false,
            'created_by_admin_id' => $admin->id,
        ]);
    }

    public function test_round_project_requirements_relationship(): void
    {
        $admin = User::factory()->create(['is_admin' => true]);
        $course = Course::create(['title' => 'Course 1', 'price' => 100]);
        $round = Round::create([
            'course_id' => $course->id,
            'round_number' => 1,
            'title' => 'Round 1',
            'type' => 'online',
            'capacity' => 40,
            'start_date' => now(),
            'end_date' => now()->addDays(30),
            'is_project_required' => true,
            'created_by_admin_id' => $admin->id,
        ]);

        $req = RoundProjectRequirement::create([
            'round_id' => $round->id,
            'title' => 'مشروع التخرج السكني',
            'required_images_count' => 3,
            'max_optional_images_count' => 5,
            'min_images' => 3,
            'max_images' => 8,
            'max_resubmissions' => 2,
            'grace_period_days' => 3,
            'submissions_open_at' => now(),
            'submissions_close_at' => now()->addDays(14),
        ]);

        $this->assertEquals($round->id, $req->round->id);
        $this->assertEquals($req->id, $round->projectRequirement->id);
        $this->assertEquals(3, $req->required_images_count);
        $this->assertEquals(5, $req->max_optional_images_count);
        $this->assertEquals(2, $req->max_resubmissions);
        $this->assertEquals(3, $round->grace_period_days);
    }

    public function test_round_invitation_links_use_sha256_hashes_never_plaintext(): void
    {
        $admin = User::factory()->create(['is_admin' => true]);
        $course = Course::create(['title' => 'Course 1', 'price' => 100]);
        $round = Round::create([
            'course_id' => $course->id,
            'round_number' => 1,
            'title' => 'Round 1',
            'type' => 'online',
            'capacity' => 25,
            'start_date' => now(),
            'end_date' => now()->addDays(30),
            'is_project_required' => false,
            'created_by_admin_id' => $admin->id,
        ]);

        $created = RoundInvitationLink::createWithRawToken([
            'round_id' => $round->id,
            'name' => 'رابط دفعة مارس',
            'max_uses' => 20,
            'expires_at' => now()->addDays(7),
            'created_by_admin_id' => $admin->id,
        ]);

        $rawToken = $created['raw_token'];
        /** @var RoundInvitationLink $link */
        $link = $created['link'];

        // Token in database MUST be a 64-char SHA-256 hash and NOT equal to raw token
        $this->assertEquals(64, strlen($link->token_hash));
        $this->assertNotEquals($rawToken, $link->token_hash);
        $this->assertEquals(hash('sha256', $rawToken), $link->token_hash);

        // Lookup by raw token via scope
        $found = RoundInvitationLink::findByRawToken($rawToken)->first();
        $this->assertNotNull($found);
        $this->assertEquals($link->id, $found->id);
        $this->assertTrue($found->isValid());
    }

    public function test_enrollments_enforce_single_student_per_round(): void
    {
        $admin = User::factory()->create(['is_admin' => true]);
        $student = User::factory()->create();
        $course = Course::create(['title' => 'Course 1', 'price' => 100]);
        $round = Round::create([
            'course_id' => $course->id,
            'round_number' => 1,
            'title' => 'Round 1',
            'type' => 'online',
            'capacity' => 50,
            'start_date' => now(),
            'end_date' => now()->addDays(30),
            'is_project_required' => true,
            'created_by_admin_id' => $admin->id,
        ]);

        $enrollment = RoundEnrollment::create([
            'round_id' => $round->id,
            'user_id' => $student->id,
            'enrollment_type' => 'manual_admin',
            'enrolled_by_admin_id' => $admin->id,
            'status' => 'active',
        ]);

        $this->assertDatabaseHas('round_enrollments', ['id' => $enrollment->id]);

        // Attempt duplicate enrollment
        $this->expectException(QueryException::class);
        RoundEnrollment::create([
            'round_id' => $round->id,
            'user_id' => $student->id,
            'enrollment_type' => 'link',
        ]);
    }

    public function test_student_project_submission_and_optional_feedback_on_rejection(): void
    {
        $admin = User::factory()->create(['is_admin' => true]);
        $student = User::factory()->create();
        $course = Course::create(['title' => 'Course 1', 'price' => 100]);
        $round = Round::create([
            'course_id' => $course->id,
            'round_number' => 1,
            'title' => 'Round 1',
            'type' => 'online',
            'capacity' => 50,
            'start_date' => now(),
            'end_date' => now()->addDays(30),
            'is_project_required' => true,
            'created_by_admin_id' => $admin->id,
        ]);

        $submission = StudentProjectSubmission::create([
            'round_id' => $round->id,
            'user_id' => $student->id,
            'status' => 'submitted',
            'current_revision_number' => 1,
        ]);

        $revision = ProjectSubmissionRevision::create([
            'submission_id' => $submission->id,
            'revision_number' => 1,
            'student_notes' => 'المخططات الأولية',
        ]);

        $file = ProjectSubmissionFile::create([
            'revision_id' => $revision->id,
            'file_type' => 'render',
            'storage_disk' => 'contabo_s3',
            'storage_path' => 'projects/1/1/rev_1/img1.webp',
            'original_filename' => 'render_01.webp',
            'mime_type' => 'image/webp',
            'file_size_bytes' => 1024000,
            'is_cover' => true,
        ]);

        $this->assertEquals(1, $submission->revisions()->count());
        $this->assertEquals(1, $revision->files()->count());
        $this->assertTrue($file->is_cover);

        // Correction 1: Rejection with OPTIONAL feedback (null feedback MUST be accepted)
        $reviewLog = ProjectReviewLog::create([
            'submission_id' => $submission->id,
            'revision_id' => $revision->id,
            'admin_id' => $admin->id,
            'decision' => 'reject',
            'admin_feedback' => null, // Optional!
        ]);

        $this->assertNull($reviewLog->admin_feedback);
        $this->assertEquals('reject', $reviewLog->decision);
    }

    public function test_certificate_request_and_global_monotonic_sequence(): void
    {
        $admin = User::factory()->create(['is_admin' => true]);
        $student = User::factory()->create(['name' => 'علي سالم', 'official_english_name' => 'Ali Salem']);
        $course = Course::create(['title' => 'Landscape Masters', 'price' => 200]);
        $round = Round::create([
            'course_id' => $course->id,
            'round_number' => 1,
            'title' => 'فوج 1',
            'type' => 'recorded',
            'capacity' => 60,
            'start_date' => now(),
            'end_date' => now()->addDays(30),
            'is_project_required' => false,
            'created_by_admin_id' => $admin->id,
        ]);

        $enrollment = RoundEnrollment::create([
            'round_id' => $round->id,
            'user_id' => $student->id,
            'enrollment_type' => 'manual_admin',
            'status' => 'active',
        ]);

        $certRequest = CertificateRequest::create([
            'round_enrollment_id' => $enrollment->id,
            'user_id' => $student->id,
            'round_id' => $round->id,
            'eligibility_source' => 'admin_manual',
            'status' => 'approved',
            'approved_by_admin_id' => $admin->id,
        ]);

        $this->assertEquals('approved', $certRequest->status);

        // Test monotonic sequence allocation
        $seq1 = CertificateSequence::getNextGlobalNumber();
        $seq2 = CertificateSequence::getNextGlobalNumber();
        $this->assertEquals(1, $seq1);
        $this->assertEquals(2, $seq2);

        $certNumber = sprintf('2026-%04d', $seq2);

        $cert = Certificate::create([
            'certificate_request_id' => $certRequest->id,
            'user_id' => $student->id,
            'round_id' => $round->id,
            'uuid' => (string) Str::uuid(),
            'certificate_number' => $certNumber,
            'numeric_sequence' => $seq2,
            'issuance_year' => 2026,
            'student_name_arabic' => 'علي سالم',
            'student_name_english' => 'Ali Salem',
            'course_title' => 'Landscape Masters',
            'round_title' => 'فوج 1',
            'is_active' => true,
        ]);

        $this->assertDatabaseHas('certificates', [
            'certificate_number' => '2026-0002',
            'numeric_sequence' => 2,
            'is_active' => true,
        ]);
    }

    public function test_certificate_evaluation_and_download_accounting_lifecycle(): void
    {
        $admin = User::factory()->create(['is_admin' => true]);
        $student = User::factory()->create();
        $course = Course::create(['title' => 'Course 1', 'price' => 100]);
        $round = Round::create([
            'course_id' => $course->id,
            'round_number' => 1,
            'title' => 'Round 1',
            'type' => 'online',
            'capacity' => 30,
            'start_date' => now(),
            'end_date' => now()->addDays(30),
            'is_project_required' => true,
            'created_by_admin_id' => $admin->id,
        ]);

        $enrollment = RoundEnrollment::create([
            'round_id' => $round->id,
            'user_id' => $student->id,
            'enrollment_type' => 'manual_admin',
        ]);

        $certRequest = CertificateRequest::create([
            'round_enrollment_id' => $enrollment->id,
            'user_id' => $student->id,
            'round_id' => $round->id,
            'eligibility_source' => 'admin_manual',
            'status' => 'approved',
        ]);

        $cert = Certificate::create([
            'certificate_request_id' => $certRequest->id,
            'user_id' => $student->id,
            'round_id' => $round->id,
            'uuid' => (string) Str::uuid(),
            'certificate_number' => '2026-0001',
            'numeric_sequence' => 1,
            'issuance_year' => 2026,
            'student_name_arabic' => 'اسم الطالب',
            'student_name_english' => 'Student Name',
            'course_title' => 'Course 1',
            'round_title' => 'Round 1',
        ]);

        // Mandatory Evaluation
        $eval = CourseEvaluation::create([
            'certificate_id' => $cert->id,
            'user_id' => $student->id,
            'content_rating' => 5,
            'instructor_rating' => 5,
            'organization_rating' => 4,
            'improvement_suggestions' => 'محتوى ممتاز جداً',
        ]);

        $this->assertEquals(5, $eval->content_rating);

        // Correction 2 & 3: Download Grant with SHA-256 token and robust stream completion
        $grantData = CertificateDownloadGrant::createWithRawToken([
            'certificate_id' => $cert->id,
            'user_id' => $student->id,
            'grant_type' => 'initial_post_evaluation',
            'expires_at' => now()->addHours(24),
        ]);

        $rawDownloadToken = $grantData['raw_token'];
        /** @var CertificateDownloadGrant $grant */
        $grant = $grantData['grant'];

        // Token must be hashed
        $this->assertEquals(64, strlen($grant->token_hash));
        $this->assertEquals(hash('sha256', $rawDownloadToken), $grant->token_hash);
        $this->assertTrue($grant->canDownload());

        // Step 1: Start streaming. MUST NOT consume the grant!
        $grant->markStreamingStarted('192.168.1.1', 'Mozilla/5.0');
        $grant->refresh();

        $this->assertEquals('streaming', $grant->status);
        $this->assertFalse($grant->is_used);
        $this->assertEquals(0, $grant->download_count);
        $this->assertNull($grant->completed_at);
        $this->assertEquals('192.168.1.1', $grant->last_download_ip);
        // Can still download or resume while not completed
        $this->assertTrue($grant->canDownload());

        // Step 2: Stream completion. Server verified all bytes were sent!
        $grant->markCompleted(2540000); // 2.54 MB streamed
        $grant->refresh();

        $this->assertEquals('completed', $grant->status);
        $this->assertTrue($grant->is_used);
        $this->assertEquals(1, $grant->download_count);
        $this->assertEquals(2540000, $grant->bytes_streamed);
        $this->assertNotNull($grant->completed_at);

        // Now grant is consumed and cannot be downloaded again
        $this->assertFalse($grant->canDownload());
    }

    public function test_admin_course_assignments_and_audit_logs(): void
    {
        $superAdmin = User::factory()->create(['is_admin' => true]);
        $courseAdmin = User::factory()->create(['is_admin' => false]);
        $course = Course::create(['title' => 'Technical Office Mastery', 'price' => 300]);

        $assignment = AdminCourseAssignment::create([
            'user_id' => $courseAdmin->id,
            'course_id' => $course->id,
            'assigned_by_admin_id' => $superAdmin->id,
        ]);

        $this->assertEquals(1, $courseAdmin->assignedCourses()->count());
        $this->assertEquals($course->id, $courseAdmin->assignedCourses->first()->id);

        $log = AuditLog::create([
            'admin_id' => $superAdmin->id,
            'action' => 'assign_course_admin',
            'entity_type' => 'User',
            'entity_id' => $courseAdmin->id,
            'old_values' => null,
            'new_values' => ['course_id' => $course->id],
            'ip_address' => '10.0.0.1',
            'user_agent' => 'PHPUnit Browser',
        ]);

        $this->assertEquals($superAdmin->id, $log->admin->id);
        $this->assertEquals('assign_course_admin', $log->action);
        $this->assertEquals(['course_id' => $course->id], $log->new_values);
    }

    public function test_certificate_templates_versioning_lifecycle(): void
    {
        $admin = User::factory()->create(['is_admin' => true]);
        $student = User::factory()->create();
        $course = Course::create(['title' => 'Mastering Landscape Design', 'price' => 500]);
        $round = Round::create([
            'course_id' => $course->id,
            'round_number' => 1,
            'title' => 'فوج 1',
            'type' => 'online',
            'capacity' => 45,
            'start_date' => now(),
            'end_date' => now()->addDays(30),
            'is_project_required' => true,
            'created_by_admin_id' => $admin->id,
        ]);

        $enrollment = RoundEnrollment::create([
            'round_id' => $round->id,
            'user_id' => $student->id,
            'enrollment_type' => 'manual_admin',
        ]);

        $certRequest = CertificateRequest::create([
            'round_enrollment_id' => $enrollment->id,
            'user_id' => $student->id,
            'round_id' => $round->id,
            'eligibility_source' => 'admin_manual',
            'status' => 'approved',
        ]);

        // 1. Create Template v1.0
        $templateV1 = CertificateTemplate::create([
            'course_id' => $course->id,
            'name' => 'Classic Gold Landscape',
            'version' => '1.0',
            'view_path' => 'certificates.templates.classic_gold',
            'layout_config' => ['orientation' => 'landscape', 'margin_mm' => 10],
            'is_active' => true,
            'created_by_admin_id' => $admin->id,
        ]);

        // Set as default for course
        $course->update(['default_certificate_template_id' => $templateV1->id]);
        $this->assertEquals($templateV1->id, $course->fresh()->defaultCertificateTemplate->id);

        // 2. Issue Certificate with Template v1.0 snapshot
        $cert = Certificate::create([
            'certificate_request_id' => $certRequest->id,
            'user_id' => $student->id,
            'round_id' => $round->id,
            'uuid' => (string) Str::uuid(),
            'certificate_number' => '2026-0099',
            'numeric_sequence' => 99,
            'issuance_year' => 2026,
            'student_name_arabic' => 'سامي يوسف',
            'student_name_english' => 'Sami Youssef',
            'course_title' => $course->title,
            'round_title' => $round->title,
            'certificate_template_id' => $templateV1->id,
            'template_version' => $templateV1->version,
            'template_name_snapshot' => $templateV1->name,
        ]);

        $this->assertEquals('1.0', $cert->template_version);
        $this->assertEquals('Classic Gold Landscape', $cert->template_name_snapshot);
        $this->assertEquals($templateV1->id, $cert->template->id);

        // 3. Create Template v2.0 and deactivate v1.0
        $templateV2 = CertificateTemplate::create([
            'course_id' => $course->id,
            'name' => 'Ultra Modern 4K Landscape',
            'version' => '2.0',
            'view_path' => 'certificates.templates.ultra_modern',
            'layout_config' => ['orientation' => 'landscape', 'margin_mm' => 15],
            'is_active' => true,
            'created_by_admin_id' => $admin->id,
        ]);

        $templateV1->update(['is_active' => false]);
        $course->update(['default_certificate_template_id' => $templateV2->id]);

        // 4. Verify original certificate remains 100% frozen with v1.0
        $cert->refresh();
        $this->assertEquals('1.0', $cert->template_version);
        $this->assertEquals('Classic Gold Landscape', $cert->template_name_snapshot);
        $this->assertEquals(2, $course->certificateTemplates()->count());
    }

    public function test_course_questionnaires_dynamic_and_immutable_answers(): void
    {
        $admin = User::factory()->create(['is_admin' => true]);
        $student = User::factory()->create();
        $course = Course::create(['title' => 'Executive Landscape Workshop', 'price' => 450]);
        $round = Round::create([
            'course_id' => $course->id,
            'round_number' => 1,
            'title' => 'Round 1',
            'type' => 'online',
            'capacity' => 50,
            'start_date' => now(),
            'end_date' => now()->addDays(30),
            'is_project_required' => true,
            'created_by_admin_id' => $admin->id,
        ]);

        $enrollment = RoundEnrollment::create([
            'round_id' => $round->id,
            'user_id' => $student->id,
            'enrollment_type' => 'manual_admin',
        ]);

        $certRequest = CertificateRequest::create([
            'round_enrollment_id' => $enrollment->id,
            'user_id' => $student->id,
            'round_id' => $round->id,
            'eligibility_source' => 'admin_manual',
            'status' => 'approved',
        ]);

        $cert = Certificate::create([
            'certificate_request_id' => $certRequest->id,
            'user_id' => $student->id,
            'round_id' => $round->id,
            'uuid' => (string) Str::uuid(),
            'certificate_number' => '2026-0100',
            'numeric_sequence' => 100,
            'issuance_year' => 2026,
            'student_name_arabic' => 'ياسر خالد',
            'student_name_english' => 'Yasser Khaled',
            'course_title' => $course->title,
            'round_title' => $round->title,
        ]);

        // 1. Create dynamic questions for the course
        $qRating = QuestionnaireQuestion::create([
            'course_id' => $course->id,
            'question_text' => 'ما هو تقييمك لجودة المخططات الهندسية في الدورة؟',
            'question_type' => 'star_rating',
            'is_required' => true,
            'sort_order' => 1,
            'created_by_admin_id' => $admin->id,
        ]);

        $qChoice = QuestionnaireQuestion::create([
            'course_id' => $course->id,
            'question_text' => 'ما مدى سهولة تطبيق مشاريع التخرج؟',
            'question_type' => 'single_choice',
            'options' => ['سهل جداً', 'متوسط الصعوبة', 'معقد'],
            'is_required' => true,
            'sort_order' => 2,
            'created_by_admin_id' => $admin->id,
        ]);

        $qText = QuestionnaireQuestion::create([
            'course_id' => $course->id,
            'question_text' => 'ما هي مقترحاتك الإضافية لتطوير المحتوى؟',
            'question_type' => 'text',
            'is_required' => false,
            'sort_order' => 3,
            'created_by_admin_id' => $admin->id,
        ]);

        $this->assertEquals(3, $course->questionnaireQuestions()->count());

        // 2. Student submits questionnaire
        $submission = QuestionnaireSubmission::create([
            'certificate_id' => $cert->id,
            'course_id' => $course->id,
            'user_id' => $student->id,
        ]);

        // Record answers using recordAnswer helper (capturing snapshots)
        $a1 = $submission->recordAnswer($qRating, ['rating_value' => 5]);
        $a2 = $submission->recordAnswer($qChoice, ['selected_option' => 'متوسط الصعوبة']);
        $a3 = $submission->recordAnswer($qText, ['text_answer' => 'ورش العمل ممتازة ومفيدة جداً']);

        $this->assertEquals(3, $submission->answers()->count());
        $this->assertEquals('ما هو تقييمك لجودة المخططات الهندسية في الدورة؟', $a1->question_text_snapshot);
        $this->assertEquals('star_rating', $a1->question_type_snapshot);
        $this->assertEquals(5, $a1->rating_value);

        // 3. Admin modifies questions text, options and deactivates/deletes questions
        $qRating->update([
            'question_text' => 'سؤال معدل كلياً: هل أعجبك توقيت المحاضرات؟',
        ]);
        $qChoice->update([
            'question_text' => 'سؤال معدل كلياً: هل البرنامج سريع؟',
            'options' => ['نعم', 'لا'],
        ]);
        $qText->delete(); // Deleted by admin

        // 4. CRITICAL IMMUTABILITY CHECK:
        // Existing answers MUST remain 100% frozen with the exact text and options when student submitted!
        $a1->refresh();
        $a2->refresh();
        $a3->refresh();

        $this->assertEquals('ما هو تقييمك لجودة المخططات الهندسية في الدورة؟', $a1->question_text_snapshot);
        $this->assertEquals(5, $a1->rating_value);

        $this->assertEquals('ما مدى سهولة تطبيق مشاريع التخرج؟', $a2->question_text_snapshot);
        $this->assertEquals('متوسط الصعوبة', $a2->selected_option);

        // Deleted question retains its answer with snapshot intact
        $this->assertNull($a3->question_id);
        $this->assertEquals('ما هي مقترحاتك الإضافية لتطوير المحتوى؟', $a3->question_text_snapshot);
        $this->assertEquals('ورش العمل ممتازة ومفيدة جداً', $a3->text_answer);

        // Certificate link is unique and complete
        $this->assertEquals($submission->id, $cert->fresh()->questionnaireSubmission->id);
    }

    public function test_round_capacity_and_project_required_are_mandatory_without_defaults(): void
    {
        $admin = User::factory()->create(['is_admin' => true]);
        $course = Course::create(['title' => 'Course Without Defaults', 'price' => 150]);

        // Missing capacity must throw QueryException
        try {
            Round::create([
                'course_id' => $course->id,
                'round_number' => 1,
                'title' => 'Round Test Missing Capacity',
                'type' => 'online',
                'start_date' => now(),
                'end_date' => now()->addDays(30),
                'is_project_required' => true,
                'created_by_admin_id' => $admin->id,
            ]);
            $this->fail('Expected QueryException due to missing mandatory capacity');
        } catch (QueryException $e) {
            $this->assertTrue(true);
        }

        // Missing is_project_required must throw QueryException
        try {
            Round::create([
                'course_id' => $course->id,
                'round_number' => 2,
                'title' => 'Round Test Missing Project Flag',
                'type' => 'online',
                'capacity' => 40,
                'start_date' => now(),
                'end_date' => now()->addDays(30),
                'created_by_admin_id' => $admin->id,
            ]);
            $this->fail('Expected QueryException due to missing mandatory is_project_required');
        } catch (QueryException $e) {
            $this->assertTrue(true);
        }

        // Missing start_date must throw QueryException (Defect 2)
        try {
            Round::create([
                'course_id' => $course->id,
                'round_number' => 3,
                'title' => 'Round Test Missing Start Date',
                'type' => 'online',
                'capacity' => 40,
                'end_date' => now()->addDays(30),
                'is_project_required' => true,
                'created_by_admin_id' => $admin->id,
            ]);
            $this->fail('Expected QueryException due to missing mandatory start_date');
        } catch (QueryException $e) {
            $this->assertTrue(true);
        }

        // Missing end_date must throw QueryException (Defect 2)
        try {
            Round::create([
                'course_id' => $course->id,
                'round_number' => 4,
                'title' => 'Round Test Missing End Date',
                'type' => 'online',
                'capacity' => 40,
                'start_date' => now(),
                'is_project_required' => true,
                'created_by_admin_id' => $admin->id,
            ]);
            $this->fail('Expected QueryException due to missing mandatory end_date');
        } catch (QueryException $e) {
            $this->assertTrue(true);
        }
    }

    public function test_round_invitation_links_require_mandatory_max_uses_and_expiration(): void
    {
        $admin = User::factory()->create(['is_admin' => true]);
        $course = Course::create(['title' => 'Course 1', 'price' => 100]);
        $round = Round::create([
            'course_id' => $course->id,
            'round_number' => 1,
            'title' => 'Round 1',
            'type' => 'online',
            'capacity' => 50,
            'start_date' => now(),
            'end_date' => now()->addDays(30),
            'is_project_required' => false,
            'created_by_admin_id' => $admin->id,
        ]);

        // Attempting to create invitation link without max_uses must fail
        try {
            RoundInvitationLink::createWithRawToken([
                'round_id' => $round->id,
                'name' => 'No max uses link',
                'expires_at' => now()->addDays(5),
                'created_by_admin_id' => $admin->id,
            ]);
            $this->fail('Expected QueryException for missing max_uses');
        } catch (QueryException $e) {
            $this->assertTrue(true);
        }

        // Attempting to create invitation link without expires_at must fail
        try {
            RoundInvitationLink::createWithRawToken([
                'round_id' => $round->id,
                'name' => 'No expiration link',
                'max_uses' => 15,
                'created_by_admin_id' => $admin->id,
            ]);
            $this->fail('Expected QueryException for missing expires_at');
        } catch (QueryException $e) {
            $this->assertTrue(true);
        }
    }

    public function test_historical_certificates_and_secure_ownership_linking_workflow(): void
    {
        $course = Course::create(['title' => 'Historical Landscape Course 2021', 'price' => 0]);

        // 1. Create a historical certificate WITHOUT user_id, round_id, or certificate_request_id
        // Numeric sequence can be null (Defect 5)
        $rawClaimToken = Str::random(40);
        $claimHash = hash('sha256', $rawClaimToken);

        $historicalCert = Certificate::create([
            'course_id' => $course->id,
            'certificate_request_id' => null,
            'user_id' => null, // Unlinked legacy certificate
            'round_id' => null, // Issued before rounds system
            'uuid' => (string) Str::uuid(),
            'certificate_number' => 'HIST-2021-0005',
            'numeric_sequence' => null, // Defect 5: Does not require a newly generated sequence
            'issue_date' => '2021-05-15',
            'issuance_year' => 2021,
            'student_name_arabic' => 'محمود طارق',
            'student_name_english' => 'Mahmoud Tarek',
            'course_title' => 'Historical Landscape Course 2021',
            'round_title' => null,
            'is_historical' => true,
            'historical_reference' => 'LEGACY-PAPER-2021-05',
            'recipient_email' => 'mahmoud.tarek@example.com',
            'claim_token_hash' => $claimHash,
            'claim_token_expires_at' => now()->addMonths(6),
            'is_active' => true,
        ]);

        $this->assertTrue($historicalCert->is_historical);
        $this->assertNull($historicalCert->user_id);
        $this->assertNull($historicalCert->round_id);
        $this->assertNull($historicalCert->numeric_sequence);
        $this->assertEquals('2021-05-15', $historicalCert->issue_date->toDateString());
        $this->assertEquals('mahmoud.tarek@example.com', $historicalCert->recipient_email);

        // 2. Student registers new account and claims the certificate securely
        $newStudent = User::factory()->create([
            'email' => 'mahmoud.tarek@example.com',
            'official_english_name' => 'Mahmoud Tarek',
        ]);

        // Verify token lookup
        $foundCert = Certificate::where('claim_token_hash', hash('sha256', $rawClaimToken))
            ->whereNull('ownership_linked_at')
            ->first();

        $this->assertNotNull($foundCert);
        $this->assertEquals($historicalCert->id, $foundCert->id);

        // Link ownership
        $foundCert->update([
            'user_id' => $newStudent->id,
            'ownership_linked_at' => now(),
            'ownership_linked_by_user_id' => $newStudent->id,
            'claim_token_hash' => null, // Invalidate claim token after successful linking
        ]);

        $foundCert->refresh();
        $this->assertEquals($newStudent->id, $foundCert->user_id);
        $this->assertNotNull($foundCert->ownership_linked_at);
        $this->assertEquals($newStudent->id, $foundCert->ownershipLinkedByUser->id);
    }

    public function test_auditable_historical_certificate_claim_workflow(): void
    {
        $admin = User::factory()->create(['is_admin' => true]);
        $student = User::factory()->create(['name' => 'سامر كمال', 'email' => 'samer@example.com']);
        $course = Course::create(['title' => 'Landscape AutoCAD 2019', 'price' => 0]);

        $cert = Certificate::create([
            'course_id' => $course->id,
            'certificate_number' => 'HIST-2019-0012',
            'numeric_sequence' => null,
            'issue_date' => '2019-11-20',
            'issuance_year' => 2019,
            'student_name_arabic' => 'سامر كمال',
            'student_name_english' => 'Samer Kamal',
            'course_title' => $course->title,
            'is_historical' => true,
            'historical_reference' => 'ARCHIVE-2019-12',
            'claim_status' => 'unclaimed',
        ]);

        $this->assertEquals('unclaimed', $cert->claim_status);

        // 1. Student submits claim request
        $cert->submitClaim($student, 'كنت طالباً في دورة 2019 ورقم هاتفي كان 01012345678');
        $cert->refresh();

        $this->assertEquals('pending_approval', $cert->claim_status);
        $this->assertEquals($student->id, $cert->claimed_by_user_id);
        $this->assertNotNull($cert->claim_requested_at);
        $this->assertNull($cert->user_id);

        // 2. Admin reviews and approves claim
        $cert->approveClaim($admin, 'تم التحقق من بيانات الدفع والسجلات الورقية القديمة');
        $cert->refresh();

        $this->assertEquals('approved', $cert->claim_status);
        $this->assertEquals($student->id, $cert->user_id);
        $this->assertEquals($admin->id, $cert->claim_reviewed_by_admin_id);
        $this->assertNotNull($cert->claim_reviewed_at);
        $this->assertNotNull($cert->ownership_linked_at);

        // Verify audit log entry was created
        $auditLog = AuditLog::where('action', 'certificate_claim_approved')
            ->where('entity_id', $cert->id)
            ->first();

        $this->assertNotNull($auditLog);
        $this->assertEquals($admin->id, $auditLog->admin_id);
        $this->assertEquals('Certificate', $auditLog->entity_type);
    }

    public function test_initial_certificate_download_entitlement_is_perpetual_and_non_expiring(): void
    {
        $admin = User::factory()->create(['is_admin' => true]);
        $student = User::factory()->create();
        $course = Course::create(['title' => 'Course 1', 'price' => 100]);
        $round = Round::create([
            'course_id' => $course->id,
            'round_number' => 1,
            'title' => 'Round 1',
            'type' => 'online',
            'capacity' => 50,
            'start_date' => now(),
            'end_date' => now()->addDays(30),
            'is_project_required' => false,
            'created_by_admin_id' => $admin->id,
        ]);

        $cert = Certificate::create([
            'user_id' => $student->id,
            'round_id' => $round->id,
            'uuid' => (string) Str::uuid(),
            'certificate_number' => '2026-0044',
            'numeric_sequence' => 44,
            'issuance_year' => 2026,
            'student_name_arabic' => 'طالب ممتاز',
            'student_name_english' => 'Excellent Student',
            'course_title' => $course->title,
            'is_active' => true,
        ]);

        // Create perpetual initial grant (non-expiring: is_perpetual = true, expires_at = null)
        $grantData = CertificateDownloadGrant::createWithRawToken([
            'certificate_id' => $cert->id,
            'user_id' => $student->id,
            'grant_type' => 'initial_post_evaluation',
            'is_perpetual' => true,
            'expires_at' => null, // Non-expiring!
        ]);

        /** @var CertificateDownloadGrant $grant */
        $grant = $grantData['grant'];

        $this->assertTrue($grant->is_perpetual);
        $this->assertNull($grant->expires_at);
        $this->assertTrue($grant->canDownload());

        // Fast forward 5 years: initial entitlement still allows download if not yet consumed!
        $this->travel(5)->years();
        $this->assertTrue($grant->fresh()->canDownload());
        $this->travelBack();
    }

    public function test_project_grace_period_and_individual_extension_tracking(): void
    {
        $admin = User::factory()->create(['is_admin' => true]);
        $student = User::factory()->create();
        $course = Course::create(['title' => 'Course with Project', 'price' => 300]);
        $round = Round::create([
            'course_id' => $course->id,
            'round_number' => 1,
            'title' => 'Round 1',
            'type' => 'online',
            'capacity' => 40,
            'start_date' => now(),
            'end_date' => now()->addDays(30),
            'is_project_required' => true,
            'created_by_admin_id' => $admin->id,
        ]);

        $submission = StudentProjectSubmission::create([
            'round_id' => $round->id,
            'user_id' => $student->id,
            'status' => 'submitted',
            'individual_deadline_extension' => now()->addDays(15),
            'extension_reason' => 'ظرف طارئ بموافقة الإدارة',
            'extended_by_admin_id' => $admin->id,
        ]);

        $this->assertNotNull($submission->individual_deadline_extension);
        $this->assertEquals($admin->id, $submission->extendedByAdmin->id);

        // Revision submitted during grace period or late
        $revision = ProjectSubmissionRevision::create([
            'submission_id' => $submission->id,
            'revision_number' => 1,
            'project_title' => 'مشروع فيلا سكنية - التجمع الخامس',
            'student_notes' => 'تم التسليم خلال فترة السماح',
            'is_late' => true,
        ]);

        $this->assertTrue($revision->is_late);
        $this->assertEquals('مشروع فيلا سكنية - التجمع الخامس', $revision->project_title);

        // File with slot_type and approval
        $file = ProjectSubmissionFile::create([
            'revision_id' => $revision->id,
            'file_type' => 'render',
            'slot_type' => 'required',
            'storage_disk' => 'contabo_s3',
            'storage_path' => 'projects/submissions/rev1/render1.webp',
            'original_filename' => 'render1.webp',
            'mime_type' => 'image/webp',
            'file_size_bytes' => 2048000,
            'is_approved_for_public' => true,
            'public_display_order' => 1,
        ]);

        $this->assertEquals('required', $file->slot_type);
        $this->assertTrue($file->is_approved_for_public);
        $this->assertEquals(1, $file->public_display_order);
    }

    public function test_student_project_resubmissions_limit_and_no_drafts(): void
    {
        $admin = User::factory()->create(['is_admin' => true]);
        $student = User::factory()->create();
        $course = Course::create(['title' => 'Landscape 3D', 'price' => 300]);
        $round = Round::create([
            'course_id' => $course->id,
            'round_number' => 1,
            'title' => 'فوج 1',
            'type' => 'online',
            'capacity' => 25,
            'start_date' => now(),
            'end_date' => now()->addDays(30),
            'is_project_required' => true,
            'created_by_admin_id' => $admin->id,
        ]);

        $requirement = RoundProjectRequirement::create([
            'round_id' => $round->id,
            'title' => 'مشروع الحديقة المركزية',
            'required_images_count' => 3,
            'max_optional_images_count' => 5,
            'min_images' => 3,
            'max_images' => 8,
            'max_resubmissions' => 2, // Limit is 2 resubmissions
            'grace_period_days' => 2,
            'submissions_open_at' => now(),
            'submissions_close_at' => now()->addDays(20),
        ]);

        // Initial submission (revision 1)
        $submission = StudentProjectSubmission::create([
            'round_id' => $round->id,
            'user_id' => $student->id,
            'status' => 'submitted', // Default is submitted, no drafts!
            'current_revision_number' => 1,
        ]);

        ProjectSubmissionRevision::create([
            'submission_id' => $submission->id,
            'revision_number' => 1,
        ]);

        $this->assertEquals(3, $submission->maxAllowedRevisions());
        $this->assertEquals(2, $submission->remainingResubmissions());
        $this->assertTrue($submission->canResubmit());

        // Resubmission 1 (revision 2)
        $submission->update(['current_revision_number' => 2, 'status' => 'resubmitted']);
        ProjectSubmissionRevision::create([
            'submission_id' => $submission->id,
            'revision_number' => 2,
        ]);

        $this->assertEquals(1, $submission->remainingResubmissions());
        $this->assertTrue($submission->canResubmit());

        // Resubmission 2 (revision 3, reaches max allowed)
        $submission->update(['current_revision_number' => 3, 'status' => 'resubmitted']);
        ProjectSubmissionRevision::create([
            'submission_id' => $submission->id,
            'revision_number' => 3,
        ]);

        $this->assertEquals(0, $submission->remainingResubmissions());
        $this->assertFalse($submission->canResubmit());
    }

    public function test_frontend_uuid_policy_all_entities_have_auto_generated_uuid(): void
    {
        $admin = User::factory()->create(['is_admin' => true]);
        $course = Course::create(['title' => 'UUID Test Course', 'price' => 100]);
        $round = Round::create([
            'course_id' => $course->id,
            'round_number' => 1,
            'title' => 'Round UUID',
            'type' => 'online',
            'capacity' => 20,
            'start_date' => now(),
            'end_date' => now()->addDays(30),
            'is_project_required' => false,
            'created_by_admin_id' => $admin->id,
        ]);

        $enrollment = RoundEnrollment::create([
            'round_id' => $round->id,
            'user_id' => $admin->id,
            'enrollment_type' => 'manual_admin',
        ]);

        $certRequest = CertificateRequest::create([
            'round_enrollment_id' => $enrollment->id,
            'user_id' => $admin->id,
            'round_id' => $round->id,
            'eligibility_source' => 'admin_manual',
            'status' => 'approved',
        ]);

        $cert = Certificate::create([
            'certificate_request_id' => $certRequest->id,
            'user_id' => $admin->id,
            'round_id' => $round->id,
            'certificate_number' => 'UUID-2026-0001',
            'numeric_sequence' => 999,
            'issuance_year' => 2026,
            'student_name_arabic' => 'مدير النظام',
            'student_name_english' => 'System Admin',
            'course_title' => $course->title,
        ]);

        $template = CertificateTemplate::create([
            'course_id' => $course->id,
            'name' => 'Template UUID',
            'version' => '1.0',
            'view_path' => 'certificates.templates.default',
        ]);

        $question = QuestionnaireQuestion::create([
            'course_id' => $course->id,
            'question_text' => 'Question UUID',
            'question_type' => 'star_rating',
        ]);

        $submission = QuestionnaireSubmission::create([
            'certificate_id' => $cert->id,
            'course_id' => $course->id,
            'user_id' => $admin->id,
        ]);

        // Verify UUIDs are valid and automatically generated
        $this->assertTrue(Str::isUuid($course->fresh()->uuid));
        $this->assertTrue(Str::isUuid($round->fresh()->uuid));
        $this->assertTrue(Str::isUuid($enrollment->fresh()->uuid));
        $this->assertTrue(Str::isUuid($certRequest->fresh()->uuid));
        $this->assertTrue(Str::isUuid($cert->fresh()->uuid));
        $this->assertTrue(Str::isUuid($template->fresh()->uuid));
        $this->assertTrue(Str::isUuid($question->fresh()->uuid));
        $this->assertTrue(Str::isUuid($submission->fresh()->uuid));
    }

    /**
     * Check 1: Safe backfill strategy for legacy users and courses missing UUIDs.
     */
    public function test_legacy_user_and_course_uuid_backfill_command(): void
    {
        // Insert legacy user and course directly via DB with null uuid
        $legacyUserId = DB::table('users')->insertGetId([
            'name' => 'Legacy Student',
            'email' => 'legacy_student_' . uniqid() . '@example.com',
            'password' => bcrypt('secret123'),
            'uuid' => null,
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        $legacyCourseId = DB::table('courses')->insertGetId([
            'title' => 'Legacy 3ds Max Masterclass',
            'description' => 'Legacy course description',
            'uuid' => null,
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        $this->assertNull(DB::table('users')->where('id', $legacyUserId)->value('uuid'));
        $this->assertNull(DB::table('courses')->where('id', $legacyCourseId)->value('uuid'));

        // Execute artisan backfill command
        $exitCode = \Illuminate\Support\Facades\Artisan::call('v1:backfill-legacy-uuids', ['--chunk' => 50]);
        $this->assertEquals(0, $exitCode);

        $backfilledUserUuid = DB::table('users')->where('id', $legacyUserId)->value('uuid');
        $backfilledCourseUuid = DB::table('courses')->where('id', $legacyCourseId)->value('uuid');

        $this->assertNotNull($backfilledUserUuid);
        $this->assertTrue(Str::isUuid($backfilledUserUuid));
        $this->assertNotNull($backfilledCourseUuid);
        $this->assertTrue(Str::isUuid($backfilledCourseUuid));

        // Verify accessor defense-in-depth: frontend-visible Eloquent instances can NEVER return null UUID
        $rawLegacyUser = DB::table('users')->insertGetId([
            'name' => 'Raw Legacy Student',
            'email' => 'raw_legacy_' . uniqid() . '@example.com',
            'password' => bcrypt('secret123'),
            'uuid' => null,
            'created_at' => now(),
            'updated_at' => now(),
        ]);
        $loadedLegacyUser = User::find($rawLegacyUser);
        $this->assertNotNull($loadedLegacyUser->uuid);
        $this->assertTrue(Str::isUuid($loadedLegacyUser->uuid));
        $this->assertNotNull($loadedLegacyUser->toArray()['uuid']);
        $this->assertTrue(Str::isUuid($loadedLegacyUser->toArray()['uuid']));

        // Saving persists the generated UUID automatically
        $loadedLegacyUser->save();
        $this->assertNotNull(DB::table('users')->where('id', $rawLegacyUser)->value('uuid'));

        // Re-running command is idempotent and preserves already generated UUIDs
        \Illuminate\Support\Facades\Artisan::call('v1:backfill-legacy-uuids');
        $this->assertEquals($backfilledUserUuid, DB::table('users')->where('id', $legacyUserId)->value('uuid'));
        $this->assertEquals($backfilledCourseUuid, DB::table('courses')->where('id', $legacyCourseId)->value('uuid'));
    }

    /**
     * Check 2: Public routes resolve by UUID only; numeric routing kept exclusively for authorized CAD functionality.
     */
    public function test_public_routes_resolve_by_uuid_only_and_cad_retains_numeric_routing(): void
    {
        $admin = User::factory()->create(['is_admin' => true, 'is_supervisor' => true]);
        $user = User::factory()->create();
        $course = Course::create(['title' => 'Course Test Title', 'price' => 100]);

        // Course uses HasPublicUuid: resolving with valid UUID succeeds
        $resolvedCourseByUuid = (new Course)->resolveRouteBinding($course->uuid);
        $this->assertNotNull($resolvedCourseByUuid);
        $this->assertEquals($course->id, $resolvedCourseByUuid->id);

        // Resolving course by numeric ID returns null (404)
        $resolvedCourseByNumeric = (new Course)->resolveRouteBinding((string) $course->id);
        $this->assertNull($resolvedCourseByNumeric);

        // User resolves by UUID on general/public routes
        $resolvedUserByUuid = (new User)->resolveRouteBinding($user->uuid);
        $this->assertNotNull($resolvedUserByUuid);
        $this->assertEquals($user->id, $resolvedUserByUuid->id);

        // User resolving by numeric ID on non-CAD route returns null
        $this->get('/'); // simulate standard public request
        $resolvedUserByNumericPublic = (new User)->resolveRouteBinding((string) $user->id);
        $this->assertNull($resolvedUserByNumericPublic);

        // CAD admin route allows numeric ID resolution
        $this->actingAs($admin);
        $response = $this->get(route('admin.users.sketchup.get', ['user' => $user->id]));
        $this->assertEquals(200, $response->getStatusCode());
        $this->get(route('admin.users.sketchup.edit', ['user' => $user->id]))->assertRedirect();
    }

    /**
     * Check 3: Project image counts and resubmissions require explicit configuration without silent defaults.
     */
    public function test_project_image_counts_and_resubmission_limits_require_explicit_configuration(): void
    {
        $admin = User::factory()->create(['is_admin' => true]);
        $course = Course::create(['title' => 'Course Test Title', 'price' => 100]);
        $round = Round::create([
            'course_id' => $course->id,
            'round_number' => 88,
            'title' => 'Explicit Config Round',
            'type' => 'online',
            'status' => 'active',
            'capacity' => 25,
            'start_date' => now(),
            'end_date' => now()->addMonths(2),
            'is_project_required' => true,
            'created_by_admin_id' => $admin->id,
        ]);

        // Attempting to insert without required_images_count fails
        $threwException = false;
        try {
            DB::table('round_project_requirements')->insert([
                'round_id' => $round->id,
                'title' => 'Graduation Project',
                // required_images_count omitted
                'max_optional_images_count' => 5,
                'max_resubmissions' => 2,
                'submissions_open_at' => now(),
                'submissions_close_at' => now()->addWeeks(3),
                'created_at' => now(),
                'updated_at' => now(),
            ]);
        } catch (\Exception $e) {
            $threwException = true;
        }
        $this->assertTrue($threwException, 'Expected DB exception when required_images_count is omitted without default.');

        // Providing explicit values succeeds and auto-syncs min/max images
        $req = RoundProjectRequirement::create([
            'round_id' => $round->id,
            'title' => 'Graduation Project',
            'required_images_count' => 4,
            'max_optional_images_count' => 6,
            'max_resubmissions' => 3,
            'submissions_open_at' => now(),
            'submissions_close_at' => now()->addWeeks(3),
        ]);

        $this->assertEquals(4, $req->required_images_count);
        $this->assertEquals(6, $req->max_optional_images_count);
        $this->assertEquals(3, $req->max_resubmissions);
        $this->assertEquals(4, $req->min_images);
        $this->assertEquals(10, $req->max_images);
    }

    /**
     * Check 4: Project submission grace periods support explicit end datetime independent of round closure, with individual student extensions.
     */
    public function test_grace_periods_support_explicit_datetime_and_individual_extensions(): void
    {
        $admin = User::factory()->create(['is_admin' => true]);
        $student1 = User::factory()->create();
        $student2 = User::factory()->create();
        $course = Course::create(['title' => 'Course Test Title', 'price' => 100]);

        $round = Round::create([
            'course_id' => $course->id,
            'round_number' => 89,
            'title' => 'Grace Period Round',
            'type' => 'online',
            'status' => 'closed', // Round is officially closed
            'capacity' => 20,
            'start_date' => now()->subMonths(2),
            'end_date' => now()->subDays(5),
            'is_project_required' => true,
            'created_by_admin_id' => $admin->id,
        ]);

        // Requirement: closed 2 days ago, grace period ends in 3 days
        $req = RoundProjectRequirement::create([
            'round_id' => $round->id,
            'title' => 'Project Requirements',
            'required_images_count' => 3,
            'max_optional_images_count' => 7,
            'max_resubmissions' => 2,
            'submissions_open_at' => now()->subDays(10),
            'submissions_close_at' => now()->subDays(2),
            'grace_period_ends_at' => now()->addDays(3), // Explicit grace period datetime
        ]);

        $this->assertFalse($req->isOpen(now()));
        $this->assertTrue($req->isInGracePeriod(now()));

        // Even though round is closed, submissions are allowed during grace period
        $this->assertTrue($round->allowsProjectSubmissions());

        // When simulating time after grace period ends (4 days from now)
        $futureTime = now()->addDays(4);
        $this->assertFalse($round->allowsProjectSubmissions(null, $futureTime));

        // Add individual student extension for student1
        $submissionStudent1 = StudentProjectSubmission::create([
            'round_id' => $round->id,
            'user_id' => $student1->id,
            'status' => 'submitted',
            'individual_deadline_extension' => now()->addDays(7),
            'extended_by_admin_id' => $admin->id,
            'extension_reason' => 'Approved medical extension',
        ]);

        // At day 4: student1 is permitted via personal extension, but student2 is blocked
        $this->assertTrue($round->allowsProjectSubmissions($student1, $futureTime));
        $this->assertFalse($round->allowsProjectSubmissions($student2, $futureTime));
    }

    /**
     * Check 5: Certificate numbering across calendar years with global counter initialized above historical max.
     */
    public function test_certificate_numbering_across_years_with_counter_above_historical_max(): void
    {
        $admin = User::factory()->create(['is_admin' => true]);
        $course = Course::create(['title' => 'Course Test Title', 'price' => 100]);

        // 1. Insert historical certificates with existing sequence numbers (e.g. 150)
        $histCert = Certificate::create([
            'course_id' => $course->id,
            'certificate_number' => 'HIST-2024-000150',
            'numeric_sequence' => 150,
            'issue_date' => '2024-05-15',
            'issuance_year' => 2024,
            'student_name_arabic' => 'طالب قديم',
            'student_name_english' => 'Historical Student',
            'course_title' => $course->title,
            'is_historical' => true,
            'is_active' => true,
        ]);

        // 2. Sync counter above historical max
        $syncedSeq = CertificateSequence::syncAboveHistoricalMax();
        $this->assertGreaterThanOrEqual(150, $syncedSeq);

        // 3. Historical certificate remains untouched
        $this->assertEquals(150, $histCert->fresh()->numeric_sequence);
        $this->assertEquals('HIST-2024-000150', $histCert->fresh()->certificate_number);

        // 4. Generate next certificate for current year (e.g. 2026)
        $cert2026Data = Certificate::generateNextCertificateNumber(2026);
        $this->assertEquals(151, $cert2026Data['numeric_sequence']);
        $this->assertEquals('2026-0151', $cert2026Data['certificate_number']);
        $this->assertEquals(2026, $cert2026Data['issuance_year']);

        // 5. Generate next certificate across new calendar year (2027)
        $cert2027Data = Certificate::generateNextCertificateNumber(2027);
        // Counter does NOT reset to 1; it increments monotonically to 152
        $this->assertEquals(152, $cert2027Data['numeric_sequence']);
        $this->assertEquals('2027-0152', $cert2027Data['certificate_number']);
        $this->assertEquals(2027, $cert2027Data['issuance_year']);

        // Verify historical record is still unchanged
        $this->assertEquals(150, $histCert->fresh()->numeric_sequence);
    }

    /**
     * Check 6: Archived rounds block student workflows, while closed rounds permit submissions during approved windows.
     */
    public function test_archived_rounds_block_student_workflows_while_closed_rounds_permit_submissions(): void
    {
        $admin = User::factory()->create(['is_admin' => true]);
        $student = User::factory()->create();
        $course = Course::create(['title' => 'Course Test Title', 'price' => 100]);

        // Create closed round with active submission window
        $closedRound = Round::create([
            'course_id' => $course->id,
            'round_number' => 90,
            'title' => 'Closed But Submitting Round',
            'type' => 'online',
            'status' => 'closed',
            'capacity' => 25,
            'start_date' => now()->subMonths(1),
            'end_date' => now()->subDays(2),
            'is_project_required' => true,
            'created_by_admin_id' => $admin->id,
        ]);

        $req = RoundProjectRequirement::create([
            'round_id' => $closedRound->id,
            'title' => 'Final Project',
            'required_images_count' => 3,
            'max_optional_images_count' => 7,
            'max_resubmissions' => 2,
            'submissions_open_at' => now()->subDays(5),
            'submissions_close_at' => now()->addDays(5), // window is currently open
        ]);

        $submission = StudentProjectSubmission::create([
            'round_id' => $closedRound->id,
            'user_id' => $student->id,
            'status' => 'submitted',
            'current_revision_number' => 1,
        ]);

        // Closed round permits submissions during open window
        $this->assertTrue($closedRound->isClosed());
        $this->assertFalse($closedRound->isArchived());
        $this->assertTrue($closedRound->allowsStudentWorkflows());
        $this->assertTrue($closedRound->allowsProjectSubmissions());
        $this->assertTrue($submission->canSubmitRevision());

        // Now transition round to archived
        $closedRound->update(['status' => 'archived']);
        $closedRound->refresh();

        $this->assertTrue($closedRound->isArchived());
        $this->assertFalse($closedRound->allowsStudentWorkflows());
        $this->assertFalse($closedRound->allowsProjectSubmissions());
        $this->assertFalse($submission->fresh()->canSubmitRevision());

        // Invitation link on archived round is invalid
        $invLinkData = RoundInvitationLink::createWithRawToken([
            'round_id' => $closedRound->id,
            'name' => 'Archived Link',
            'max_uses' => 10,
            'expires_at' => now()->addDays(10),
            'created_by_admin_id' => $admin->id,
        ]);
        $this->assertFalse($invLinkData['link']->fresh()->isValid());
    }
}

