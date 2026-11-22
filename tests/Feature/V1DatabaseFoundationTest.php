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
            'title' => 'دورة اللاندسكيب والتنفيذ',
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
            'created_by_admin_id' => $admin->id,
        ]);

        $req = RoundProjectRequirement::create([
            'round_id' => $round->id,
            'title' => 'مشروع التخرج السكني',
            'min_images' => 4,
            'max_images' => 12,
            'submissions_open_at' => now(),
            'submissions_close_at' => now()->addDays(14),
        ]);

        $this->assertEquals($round->id, $req->round->id);
        $this->assertEquals($req->id, $round->projectRequirement->id);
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
            'created_by_admin_id' => $admin->id,
        ]);

        $created = RoundInvitationLink::createWithRawToken([
            'round_id' => $round->id,
            'name' => 'رابط دفعة مارس',
            'max_uses' => 20,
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
}
