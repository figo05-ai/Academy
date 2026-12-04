<?php

namespace Tests\Feature;

use App\Jobs\GenerateCertificatePdfJob;
use App\Models\AuditLog;
use App\Models\Certificate;
use App\Models\CertificateDownloadGrant;
use App\Models\CertificateRequest;
use App\Models\CertificateSequence;
use App\Models\CertificateTemplate;
use App\Models\Course;
use App\Models\QuestionnaireAnswer;
use App\Models\QuestionnaireQuestion;
use App\Models\QuestionnaireSubmission;
use App\Models\Round;
use App\Models\RoundEnrollment;
use App\Models\RoundProjectRequirement;
use App\Models\StudentProjectSubmission;
use App\Models\User;
use App\Services\CertificateIssuanceService;
use App\Services\PdfCertificateService;
use Carbon\Carbon;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Queue;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use FPDF;
use Tests\TestCase;

class CertificateManagementTest extends TestCase
{
    use RefreshDatabase;

    private User $supervisor;
    private User $courseAdminA;
    private User $courseAdminB;
    private User $student1;
    private User $student2;
    private Course $courseA;
    private Course $courseB;
    private Round $roundA;
    private RoundEnrollment $enrollment1;
    private RoundEnrollment $enrollment2;

    protected function setUp(): void
    {
        parent::setUp();

        Storage::fake('contabo_s3');

        // Global Supervisor
        $this->supervisor = User::factory()->create([
            'name' => 'Supervisor User',
            'is_admin' => true,
            'is_supervisor' => true,
            'is_active' => true,
        ]);

        // Course Admin for Course A
        $this->courseAdminA = User::factory()->create([
            'name' => 'Admin Course A',
            'is_admin' => true,
            'is_active' => true,
        ]);

        // Course Admin for Course B
        $this->courseAdminB = User::factory()->create([
            'name' => 'Admin Course B',
            'is_admin' => true,
            'is_active' => true,
        ]);

        // Students
        $this->student1 = User::factory()->create([
            'name' => 'Ahmed Mohamed',
            'official_english_name' => 'Ahmed Mohamed Ali',
            'is_admin' => false,
            'is_active' => true,
        ]);

        $this->student2 = User::factory()->create([
            'name' => 'Sara Ibrahim',
            'official_english_name' => null, // English name intentionally null to test name-locking flow
            'is_admin' => false,
            'is_active' => true,
        ]);

        // Courses
        $this->courseA = Course::create([
            'title' => 'Landscape Architectural Detailing',
            'description' => 'Master landscape technical details',
            'price' => 2000,
        ]);

        $this->courseB = Course::create([
            'title' => 'Lumion Exterior Rendering',
            'description' => 'Photorealistic rendering',
            'price' => 1800,
        ]);

        // Course Admin scoping
        $this->courseAdminA->assignedCourses()->attach($this->courseA->id, [
            'assigned_by_admin_id' => $this->supervisor->id,
        ]);

        $this->courseAdminB->assignedCourses()->attach($this->courseB->id, [
            'assigned_by_admin_id' => $this->supervisor->id,
        ]);

        // Round A
        $this->roundA = Round::create([
            'course_id' => $this->courseA->id,
            'round_number' => 1,
            'title' => 'Round 1 - Detailing Spring',
            'status' => 'active',
            'type' => 'online',
            'capacity' => 30,
            'is_project_required' => true,
            'start_date' => Carbon::now('Africa/Cairo')->subDays(20),
            'end_date' => Carbon::now('Africa/Cairo')->addDays(10),
            'grace_period_ends_at' => Carbon::now('Africa/Cairo')->addDays(15),
            'created_by_admin_id' => $this->supervisor->id,
        ]);

        RoundProjectRequirement::create([
            'round_id' => $this->roundA->id,
            'title' => 'Landscape Execution Details',
            'description' => 'Complete technical drawings',
            'submissions_open_at' => Carbon::now('Africa/Cairo')->subDays(10),
            'submissions_close_at' => Carbon::now('Africa/Cairo')->addDays(10),
            'grace_period_ends_at' => Carbon::now('Africa/Cairo')->addDays(15),
            'required_images_count' => 1,
            'max_optional_images_count' => 4,
            'max_resubmissions' => 2,
        ]);

        // Enrollments
        $this->enrollment1 = RoundEnrollment::create([
            'round_id' => $this->roundA->id,
            'user_id' => $this->student1->id,
            'enrollment_type' => 'manual_admin',
            'status' => 'active',
            'enrolled_at' => now(),
        ]);

        $this->enrollment2 = RoundEnrollment::create([
            'round_id' => $this->roundA->id,
            'user_id' => $this->student2->id,
            'enrollment_type' => 'manual_admin',
            'status' => 'active',
            'enrolled_at' => now(),
        ]);
    }

    /**
     * Helper to create a dummy vector PDF file in memory using FPDF.
     */
    private function createDummyPdf(string $title = 'Certificate Template'): UploadedFile
    {
        $fpdf = new Fpdf('L', 'mm', 'A4');
        $fpdf->AddPage();
        $fpdf->SetFont('Helvetica', 'B', 16);
        $fpdf->Cell(40, 10, $title);
        $content = $fpdf->Output('S');

        return UploadedFile::fake()->createWithContent('template.pdf', $content, 'application/pdf');
    }

    /**
     * 1. Test automated certificate eligibility and issuance on project approval when official English name is already set.
     */
    public function test_automated_certificate_eligibility_and_issuance_on_project_approval(): void
    {
        Queue::fake();

        // Student 1 submits project with revision
        $submission = StudentProjectSubmission::create([
            'round_id' => $this->roundA->id,
            'user_id' => $this->student1->id,
            'status' => 'submitted',
            'current_revision_number' => 1,
            'first_submitted_at' => now(),
            'last_submitted_at' => now(),
        ]);

        $submission->revisions()->create([
            'revision_number' => 1,
            'project_title' => 'Landscape Execution Details Submission',
            'status' => 'submitted',
            'submitted_at' => now(),
        ]);

        // Admin reviews and approves project
        $response = $this->actingAs($this->courseAdminA, 'sanctum')->postJson(
            "/api/v1/admin/submissions/{$submission->uuid}/review",
            [
                'decision' => 'approve_only',
                'admin_feedback' => 'Outstanding landscape detailing project.',
            ]
        );

        $response->assertStatus(200);

        // Certificate request should be created and approved
        $this->assertDatabaseHas('certificate_requests', [
            'round_enrollment_id' => $this->enrollment1->id,
            'user_id' => $this->student1->id,
            'round_id' => $this->roundA->id,
            'eligibility_source' => 'project_approval',
            'status' => 'processing', // Promoted and issued
        ]);

        // Certificate record must exist
        $this->assertDatabaseHas('certificates', [
            'user_id' => $this->student1->id,
            'course_id' => $this->courseA->id,
            'round_id' => $this->roundA->id,
            'student_name_english' => 'Ahmed Mohamed Ali',
            'is_active' => true,
        ]);

        // Perpetual initial download grant must exist
        $this->assertDatabaseHas('certificate_download_grants', [
            'user_id' => $this->student1->id,
            'grant_type' => 'initial_post_evaluation',
            'is_perpetual' => true,
            'is_used' => false,
        ]);

        // GenerateCertificatePdfJob should be queued
        Queue::assertPushed(GenerateCertificatePdfJob::class);
    }

    /**
     * 2. Test project approval creates request in 'awaiting_english_name' when student has no official English name.
     */
    public function test_project_approval_awaits_english_name_when_not_set(): void
    {
        Queue::fake();

        // Student 2 has no official English name
        $submission = StudentProjectSubmission::create([
            'round_id' => $this->roundA->id,
            'user_id' => $this->student2->id,
            'status' => 'submitted',
            'current_revision_number' => 1,
            'first_submitted_at' => now(),
            'last_submitted_at' => now(),
        ]);

        $submission->revisions()->create([
            'revision_number' => 1,
            'project_title' => 'Landscape Detailing Submission',
            'status' => 'submitted',
            'submitted_at' => now(),
        ]);

        $response = $this->actingAs($this->courseAdminA, 'sanctum')->postJson(
            "/api/v1/admin/submissions/{$submission->uuid}/review",
            [
                'decision' => 'approve_only',
                'admin_feedback' => 'Great work.',
            ]
        );

        $response->assertStatus(200);

        // Certificate request created in 'awaiting_english_name'
        $this->assertDatabaseHas('certificate_requests', [
            'round_enrollment_id' => $this->enrollment2->id,
            'user_id' => $this->student2->id,
            'status' => 'awaiting_english_name',
        ]);

        // No certificate issued yet
        $this->assertDatabaseMissing('certificates', [
            'user_id' => $this->student2->id,
        ]);

        Queue::assertNotPushed(GenerateCertificatePdfJob::class);
    }

    /**
     * 3. Test student provides official English name on first certificate request, locking it and triggering issuance.
     */
    public function test_student_submits_and_locks_official_english_name_and_triggers_issuance(): void
    {
        Queue::fake();

        // Seed request awaiting English name
        CertificateRequest::create([
            'round_enrollment_id' => $this->enrollment2->id,
            'user_id' => $this->student2->id,
            'round_id' => $this->roundA->id,
            'eligibility_source' => 'project_approval',
            'status' => 'awaiting_english_name',
        ]);

        // Student submits official English name
        $response = $this->actingAs($this->student2, 'sanctum')->postJson(
            '/api/v1/student/certificates/english-name',
            [
                'official_english_name' => 'Sara Ibrahim Hassan',
            ]
        );

        $response->assertStatus(200)
            ->assertJsonPath('data.official_english_name', 'Sara Ibrahim Hassan')
            ->assertJsonPath('data.is_english_name_locked', true);

        // User record updated and locked
        $this->student2->refresh();
        $this->assertSame('Sara Ibrahim Hassan', $this->student2->official_english_name);
        $this->assertTrue($this->student2->is_english_name_locked);

        // Certificate issued automatically
        $this->assertDatabaseHas('certificates', [
            'user_id' => $this->student2->id,
            'student_name_english' => 'Sara Ibrahim Hassan',
            'is_active' => true,
        ]);

        Queue::assertPushed(GenerateCertificatePdfJob::class);
    }

    /**
     * 4. Test student cannot modify locked official English name.
     */
    public function test_student_cannot_modify_locked_official_english_name(): void
    {
        // Student 1 already has locked English name
        $this->student1->lockOfficialEnglishName('Ahmed Mohamed Ali');

        $response = $this->actingAs($this->student1, 'sanctum')->postJson(
            '/api/v1/student/certificates/english-name',
            [
                'official_english_name' => 'Ahmed M. Ali (Altered)',
            ]
        );

        $response->assertStatus(422);
        $this->student1->refresh();
        $this->assertSame('Ahmed Mohamed Ali', $this->student1->official_english_name);
    }

    /**
     * 5. Test Global Supervisor can correct locked English name with reason, while Course Admin is forbidden.
     */
    public function test_global_supervisor_can_correct_locked_english_name_while_course_admin_is_forbidden(): void
    {
        $this->student1->lockOfficialEnglishName('Ahmed Mohamed Ali');

        // Course Admin attempts correction -> Forbidden (403)
        $adminResponse = $this->actingAs($this->courseAdminA, 'sanctum')->postJson(
            "/api/v1/admin/users/{$this->student1->uuid}/correct-english-name",
            [
                'official_english_name' => 'Ahmed Mohamed Aly',
                'reason' => 'Fix spelling mistake in surname.',
            ]
        );

        $adminResponse->assertStatus(403);

        // Global Supervisor corrects name -> Success (200)
        $supervisorResponse = $this->actingAs($this->supervisor, 'sanctum')->postJson(
            "/api/v1/admin/users/{$this->student1->uuid}/correct-english-name",
            [
                'official_english_name' => 'Ahmed Mohamed Aly',
                'reason' => 'Fix passport spelling as requested by student with ID verification.',
            ]
        );

        $supervisorResponse->assertStatus(200)
            ->assertJsonPath('data.official_english_name', 'Ahmed Mohamed Aly');

        $this->student1->refresh();
        $this->assertSame('Ahmed Mohamed Aly', $this->student1->official_english_name);

        // Audit log created
        $this->assertDatabaseHas('audit_logs', [
            'admin_id' => $this->supervisor->id,
            'action' => 'official_english_name_corrected',
        ]);
    }

    /**
     * 6. Test manual certificate eligibility selection for rounds with is_project_required = false.
     */
    public function test_manual_certificate_eligibility_for_no_project_round(): void
    {
        Queue::fake();

        // Create round without project requirement
        $noProjectRound = Round::create([
            'course_id' => $this->courseA->id,
            'round_number' => 2,
            'title' => 'Round 2 - Theoretical Detailing',
            'status' => 'active',
            'type' => 'online',
            'capacity' => 20,
            'is_project_required' => false,
            'start_date' => Carbon::now('Africa/Cairo')->subDays(10),
            'end_date' => Carbon::now('Africa/Cairo')->addDays(10),
            'created_by_admin_id' => $this->supervisor->id,
        ]);

        $enrollment = RoundEnrollment::create([
            'round_id' => $noProjectRound->id,
            'user_id' => $this->student1->id,
            'enrollment_type' => 'manual_admin',
            'status' => 'active',
            'enrolled_at' => now(),
        ]);

        $response = $this->actingAs($this->courseAdminA, 'sanctum')->postJson(
            "/api/v1/admin/rounds/{$noProjectRound->uuid}/certificates/manual-eligibility",
            [
                'enrollment_uuid' => $enrollment->uuid,
                'notes' => 'Attended 100% of lectures and completed quizzes.',
            ]
        );

        $response->assertStatus(201);

        $this->assertDatabaseHas('certificate_requests', [
            'round_enrollment_id' => $enrollment->id,
            'user_id' => $this->student1->id,
            'eligibility_source' => 'admin_manual',
            'status' => 'processing',
        ]);

        $this->assertDatabaseHas('certificates', [
            'user_id' => $this->student1->id,
            'round_id' => $noProjectRound->id,
        ]);
    }

    /**
     * 7. Test manual certificate exception with mandatory audit reason.
     */
    public function test_manual_certificate_exception_with_mandatory_reason_and_audit(): void
    {
        Queue::fake();

        // Student without project approval receives manual exception from Course Admin
        $response = $this->actingAs($this->courseAdminA, 'sanctum')->postJson(
            "/api/v1/admin/rounds/{$this->roundA->uuid}/certificates/exceptions",
            [
                'enrollment_uuid' => $this->enrollment1->uuid,
                'exception_reason' => 'Exempted by executive director due to verified medical circumstance.',
                'notes' => 'Medical certificate provided and verified.',
            ]
        );

        $response->assertStatus(200);

        $this->assertDatabaseHas('certificate_requests', [
            'round_enrollment_id' => $this->enrollment1->id,
            'user_id' => $this->student1->id,
            'eligibility_source' => 'admin_exception',
            'is_exception' => true,
            'exception_reason' => 'Exempted by executive director due to verified medical circumstance.',
        ]);

        $this->assertDatabaseHas('audit_logs', [
            'admin_id' => $this->courseAdminA->id,
            'action' => 'certificate_exception_granted',
        ]);
    }

    /**
     * 8. Test review and certificate issuance is allowed even after a round is closed.
     */
    public function test_certificate_issuance_allowed_even_when_round_is_closed(): void
    {
        Queue::fake();

        // Close round
        $this->roundA->update(['status' => 'closed', 'closed_at' => now()]);
        $this->assertTrue($this->roundA->isClosed());

        // Admin can still grant manual eligibility and issue certificate in closed round
        $response = $this->actingAs($this->courseAdminA, 'sanctum')->postJson(
            "/api/v1/admin/rounds/{$this->roundA->uuid}/certificates/exceptions",
            [
                'enrollment_uuid' => $this->enrollment1->uuid,
                'exception_reason' => 'Post-round closure graduation review approved.',
            ]
        );

        $response->assertStatus(200);
        $this->assertDatabaseHas('certificates', [
            'user_id' => $this->student1->id,
            'round_id' => $this->roundA->id,
        ]);
    }

    /**
     * 9. Test idempotent certificate issuance prevents duplicate certificates for the same enrollment.
     */
    public function test_idempotent_certificate_issuance_prevents_duplicate_records(): void
    {
        Queue::fake();

        // First issuance via manual eligibility
        $noProjectRound = Round::create([
            'course_id' => $this->courseA->id,
            'round_number' => 3,
            'title' => 'Round 3 - Design Theory',
            'status' => 'active',
            'type' => 'online',
            'capacity' => 20,
            'is_project_required' => false,
            'start_date' => Carbon::now('Africa/Cairo')->subDays(5),
            'end_date' => Carbon::now('Africa/Cairo')->addDays(5),
            'created_by_admin_id' => $this->supervisor->id,
        ]);

        $enrollment = RoundEnrollment::create([
            'round_id' => $noProjectRound->id,
            'user_id' => $this->student1->id,
            'enrollment_type' => 'manual_admin',
            'status' => 'active',
            'enrolled_at' => now(),
        ]);

        $this->actingAs($this->courseAdminA, 'sanctum')->postJson(
            "/api/v1/admin/rounds/{$noProjectRound->uuid}/certificates/manual-eligibility",
            ['enrollment_uuid' => $enrollment->uuid]
        )->assertStatus(201);

        // Attempt second eligibility on same enrollment -> 422 error
        $secondResponse = $this->actingAs($this->courseAdminA, 'sanctum')->postJson(
            "/api/v1/admin/rounds/{$noProjectRound->uuid}/certificates/manual-eligibility",
            ['enrollment_uuid' => $enrollment->uuid]
        );

        $secondResponse->assertStatus(422);

        // Count must remain exactly 1
        $this->assertSame(1, Certificate::where('user_id', $this->student1->id)->where('round_id', $noProjectRound->id)->count());
    }

    /**
     * 10. Test global monotonic certificate numbering across years without annual reset.
     * Number format: {YYYY}-{PAD4_OR_EXPAND} (e.g. 2026-0001 -> 2027-0002).
     */
    public function test_global_monotonic_certificate_numbering_across_years_without_reset(): void
    {
        // First generation in 2026
        $seq2026 = Certificate::generateNextCertificateNumber(2026);
        $this->assertSame(2026, $seq2026['issuance_year']);
        $firstNum = $seq2026['numeric_sequence'];
        $expected2026 = sprintf('2026-%04d', $firstNum);
        $this->assertSame($expected2026, $seq2026['certificate_number']);

        // Next generation in 2027: Sequence must NOT reset to 1; it must increment atomically
        $seq2027 = Certificate::generateNextCertificateNumber(2027);
        $this->assertSame(2027, $seq2027['issuance_year']);
        $this->assertSame($firstNum + 1, $seq2027['numeric_sequence']);
        $expected2027 = sprintf('2027-%04d', $firstNum + 1);
        $this->assertSame($expected2027, $seq2027['certificate_number']);

        // Next generation in 2028: Continues monotonically
        $seq2028 = Certificate::generateNextCertificateNumber(2028);
        $this->assertSame($firstNum + 2, $seq2028['numeric_sequence']);
        $this->assertSame(sprintf('2028-%04d', $firstNum + 2), $seq2028['certificate_number']);
    }

    /**
     * 11. Test certificate PDF template upload, course versioning, and layout snapshot persistence.
     */
    public function test_certificate_template_upload_and_versioned_snapshots(): void
    {
        $dummyPdf = $this->createDummyPdf('Landscape Master Template V1');

        $layoutConfig = [
            'student_name_english' => ['x' => 25, 'y' => 90, 'w' => 240, 'h' => 12, 'font' => 'Arial', 'style' => 'B', 'size' => 22, 'color' => [20, 20, 20], 'align' => 'C'],
            'course_title' => ['x' => 25, 'y' => 110, 'w' => 240, 'h' => 10, 'font' => 'Arial', 'style' => '', 'size' => 16, 'color' => [60, 60, 60], 'align' => 'C'],
            'qr_code' => ['x' => 240, 'y' => 150, 'size' => 35],
        ];

        // Store template
        $response = $this->actingAs($this->courseAdminA, 'sanctum')->postJson(
            "/api/v1/admin/courses/{$this->courseA->uuid}/certificate-templates",
            [
                'name' => 'Spring 2026 Landscape Template',
                'version' => '1.0',
                'layout_config' => $layoutConfig,
                'template_pdf' => $dummyPdf,
                'is_active' => true,
            ]
        );

        $response->assertStatus(201);
        $templateUuid = $response->json('data.uuid');
        $this->assertNotNull($templateUuid);

        $template = CertificateTemplate::where('uuid', $templateUuid)->firstOrFail();
        $this->assertSame('1.0', $template->version);
        $this->assertSame($this->courseA->id, $template->course_id);

        // Course default template must be updated automatically if none existed
        $this->courseA->refresh();
        $this->assertSame($template->id, $this->courseA->default_certificate_template_id);

        // Upload Template V2
        $dummyPdf2 = $this->createDummyPdf('Landscape Master Template V2');
        $response2 = $this->actingAs($this->courseAdminA, 'sanctum')->postJson(
            "/api/v1/admin/courses/{$this->courseA->uuid}/certificate-templates",
            [
                'name' => 'Summer 2026 Redesign Template',
                'version' => '2.0',
                'layout_config' => $layoutConfig,
                'template_pdf' => $dummyPdf2,
                'is_active' => true,
            ]
        );

        $response2->assertStatus(201);
        $template2Uuid = $response2->json('data.uuid');
        $template2 = CertificateTemplate::where('uuid', $template2Uuid)->firstOrFail();

        // Explicitly set V2 as default
        $this->actingAs($this->courseAdminA, 'sanctum')->postJson(
            "/api/v1/admin/courses/{$this->courseA->uuid}/certificate-templates/{$template2->uuid}/set-default"
        )->assertStatus(200);

        $this->courseA->refresh();
        $this->assertSame($template2->id, $this->courseA->default_certificate_template_id);
    }

    /**
     * 12. Test vector PDF generation and QR code embedding linking to public verify URL.
     */
    public function test_vector_pdf_generation_job_with_qr_code_linking_to_public_verify(): void
    {
        // Setup template
        $dummyPdf = $this->createDummyPdf('Vector Master Template');
        $storagePath = 'templates/test_master.pdf';
        Storage::disk('contabo_s3')->put($storagePath, file_get_contents($dummyPdf->getRealPath()));

        $template = CertificateTemplate::create([
            'course_id' => $this->courseA->id,
            'name' => 'Vector Template',
            'version' => '1.0',
            'view_path' => 'certificates.templates.standard',
            'uploaded_template_path' => $storagePath,
            'storage_disk' => 'contabo_s3',
            'layout_config' => [
                'student_name_english' => ['x' => 20, 'y' => 85, 'w' => 257, 'h' => 12, 'font' => 'Arial', 'style' => 'B', 'size' => 20, 'color' => [15, 23, 42], 'align' => 'C'],
                'qr_code' => ['x' => 245, 'y' => 155, 'size' => 30],
            ],
            'is_active' => true,
            'created_by_admin_id' => $this->supervisor->id,
        ]);

        $seqInfo = Certificate::generateNextCertificateNumber(2026);
        $certificate = Certificate::create([
            'user_id' => $this->student1->id,
            'round_id' => $this->roundA->id,
            'course_id' => $this->courseA->id,
            'certificate_number' => $seqInfo['certificate_number'],
            'numeric_sequence' => $seqInfo['numeric_sequence'],
            'issue_date' => now()->toDateString(),
            'issuance_year' => 2026,
            'student_name_arabic' => $this->student1->name,
            'student_name_english' => $this->student1->official_english_name,
            'course_title' => $this->courseA->title,
            'round_title' => $this->roundA->title,
            'certificate_template_id' => $template->id,
            'template_version' => $template->version,
            'template_name_snapshot' => $template->name,
            'template_layout_snapshot' => $template->layout_config,
            'is_active' => true,
        ]);

        // Run GenerateCertificatePdfJob handler to verify PDF creation, storage, and certificate update
        $pdfService = app(PdfCertificateService::class);
        $job = new GenerateCertificatePdfJob($certificate);
        $job->handle($pdfService);

        $certificate->refresh();
        $this->assertNotEmpty($certificate->pdf_storage_path);
        $this->assertNotEmpty($certificate->pdf_file_hash);
        $this->assertSame('contabo_s3', $certificate->pdf_storage_disk);

        // Verify PDF file exists in private storage and contains vector content
        $disk = Storage::disk('contabo_s3');
        $this->assertTrue($disk->exists($certificate->pdf_storage_path));
        $pdfBytes = $disk->get($certificate->pdf_storage_path);
        $this->assertStringStartsWith('%PDF-', $pdfBytes);
    }

    /**
     * 13. Test historical certificate import retains original certificate number and custom date without new sequence.
     */
    public function test_historical_certificate_import_retains_original_number_without_sequence(): void
    {
        $currentSeqBefore = CertificateSequence::query()->first()?->current_sequence ?? 0;

        $dummyPdf = $this->createDummyPdf('Historical Certificate 2020');

        $response = $this->actingAs($this->supervisor, 'sanctum')->post(
            '/api/v1/admin/certificates/historical/import',
            [
                'certificate_number' => 'HIST-2020-0089',
                'issue_date' => '2020-06-15',
                'issuance_year' => 2020,
                'student_name_arabic' => 'محمود طارق',
                'student_name_english' => 'Mahmoud Tarek',
                'course_title' => 'Landscape Executive Training',
                'round_title' => 'Round 1 2020',
                'historical_reference' => 'Legacy Ledger Page 42',
                'recipient_email' => 'mahmoud@example.com',
                'pdf_file' => $dummyPdf,
            ]
        );

        $response->assertStatus(201);
        $certUuid = $response->json('data.uuid');
        $this->assertNotNull($certUuid);

        $historicalCert = Certificate::where('uuid', $certUuid)->firstOrFail();
        $this->assertSame('HIST-2020-0089', $historicalCert->certificate_number);
        $this->assertNull($historicalCert->numeric_sequence); // Must NOT consume monotonic sequence
        $this->assertTrue($historicalCert->is_historical);
        $this->assertNull($historicalCert->user_id); // No matched user initially
        $this->assertSame('unclaimed', $historicalCert->claim_status);

        // Global sequence counter must NOT have advanced
        $currentSeqAfter = CertificateSequence::query()->first()?->current_sequence ?? 0;
        $this->assertSame($currentSeqBefore, $currentSeqAfter);
    }

    /**
     * 14. Test historical certificate ownership claim and Course Admin approval workflow.
     */
    public function test_historical_certificate_claim_and_admin_approval(): void
    {
        $historicalCert = Certificate::create([
            'certificate_number' => 'HIST-2022-0144',
            'numeric_sequence' => null,
            'issue_date' => '2022-05-10',
            'issuance_year' => 2022,
            'student_name_arabic' => 'أحمد محمد',
            'student_name_english' => 'Ahmed Mohamed Ali',
            'course_title' => $this->courseA->title,
            'course_id' => $this->courseA->id,
            'is_historical' => true,
            'claim_status' => 'unclaimed',
            'is_active' => true,
        ]);

        // Student submits claim
        $claimResponse = $this->actingAs($this->student1, 'sanctum')->postJson(
            "/api/v1/student/certificates/{$historicalCert->uuid}/claim",
            [
                'claim_notes' => 'I attended this round in May 2022 under instructor Tarek.',
            ]
        );

        $claimResponse->assertStatus(200);

        $historicalCert->refresh();
        $this->assertSame('pending_approval', $historicalCert->claim_status);
        $this->assertSame($this->student1->id, $historicalCert->claimed_by_user_id);

        // Admin lists claims
        $listResponse = $this->actingAs($this->courseAdminA, 'sanctum')->getJson(
            '/api/v1/admin/certificates/claims'
        );
        $listResponse->assertStatus(200)
            ->assertJsonFragment(['certificate_number' => 'HIST-2022-0144']);

        // Admin approves claim
        $reviewResponse = $this->actingAs($this->courseAdminA, 'sanctum')->postJson(
            "/api/v1/admin/certificates/{$historicalCert->uuid}/claims/review",
            [
                'decision' => 'approve',
                'admin_notes' => 'Verified against 2022 attendance sheet.',
            ]
        );

        $reviewResponse->assertStatus(200);

        $historicalCert->refresh();
        $this->assertSame('approved', $historicalCert->claim_status);
        $this->assertSame($this->student1->id, $historicalCert->user_id);
        $this->assertNotNull($historicalCert->ownership_linked_at);

        // Audit log created
        $this->assertDatabaseHas('audit_logs', [
            'admin_id' => $this->courseAdminA->id,
            'action' => 'certificate_claim_approved',
        ]);
    }

    /**
     * 15. Test historical certificate claim rejection with reason.
     */
    public function test_historical_certificate_claim_rejection(): void
    {
        $historicalCert = Certificate::create([
            'certificate_number' => 'HIST-2023-0055',
            'issue_date' => '2023-03-15',
            'issuance_year' => 2023,
            'student_name_arabic' => 'طالب غير معروف',
            'student_name_english' => 'Unknown Student',
            'course_title' => $this->courseA->title,
            'course_id' => $this->courseA->id,
            'is_historical' => true,
            'claim_status' => 'pending_approval',
            'claimed_by_user_id' => $this->student1->id,
            'is_active' => true,
        ]);

        $response = $this->actingAs($this->courseAdminA, 'sanctum')->postJson(
            "/api/v1/admin/certificates/{$historicalCert->uuid}/claims/review",
            [
                'decision' => 'reject',
                'rejection_reason' => 'Identity does not match historical registration records.',
                'admin_notes' => 'Student enrolled under a completely different name in 2023.',
            ]
        );

        $response->assertStatus(200);

        $historicalCert->refresh();
        $this->assertSame('rejected', $historicalCert->claim_status);
        $this->assertNull($historicalCert->user_id); // Ownership not linked
        $this->assertSame('Identity does not match historical registration records.', $historicalCert->claim_rejection_reason);
    }

    /**
     * 16. Test dynamic questionnaire creation, question listing, and immutable answer snapshots.
     */
    public function test_dynamic_questionnaire_and_immutable_answers_submission(): void
    {
        // 1. Admin creates questions
        $q1Response = $this->actingAs($this->courseAdminA, 'sanctum')->postJson(
            "/api/v1/admin/courses/{$this->courseA->uuid}/questionnaires",
            [
                'question_text' => 'Rate the overall course depth and practical exercises:',
                'question_type' => 'star_rating',
                'is_required' => true,
                'sort_order' => 1,
            ]
        );
        $q1Response->assertStatus(201);
        $q1Uuid = $q1Response->json('data.uuid');

        $q2Response = $this->actingAs($this->courseAdminA, 'sanctum')->postJson(
            "/api/v1/admin/courses/{$this->courseA->uuid}/questionnaires",
            [
                'question_text' => 'Which module provided the most value?',
                'question_type' => 'single_choice',
                'options' => ['Hardscape Detailing', 'Planting Schedules', 'Irrigation & Drainage', 'Grading Plans'],
                'is_required' => true,
                'sort_order' => 2,
            ]
        );
        $q2Response->assertStatus(201);
        $q2Uuid = $q2Response->json('data.uuid');

        $q3Response = $this->actingAs($this->courseAdminA, 'sanctum')->postJson(
            "/api/v1/admin/courses/{$this->courseA->uuid}/questionnaires",
            [
                'question_text' => 'Any suggestions for future iterations?',
                'question_type' => 'text',
                'is_required' => false,
                'sort_order' => 3,
            ]
        );
        $q3Response->assertStatus(201);
        $q3Uuid = $q3Response->json('data.uuid');

        // Create certificate for Student 1
        $seqInfo = Certificate::generateNextCertificateNumber(2026);
        $certificate = Certificate::create([
            'user_id' => $this->student1->id,
            'round_id' => $this->roundA->id,
            'course_id' => $this->courseA->id,
            'certificate_number' => $seqInfo['certificate_number'],
            'numeric_sequence' => $seqInfo['numeric_sequence'],
            'student_name_arabic' => $this->student1->name,
            'student_name_english' => $this->student1->official_english_name,
            'course_title' => $this->courseA->title,
            'round_title' => $this->roundA->title,
            'is_active' => true,
        ]);

        // Student fetches questions for certificate
        $getQResponse = $this->actingAs($this->student1, 'sanctum')->getJson(
            "/api/v1/student/certificates/{$certificate->uuid}/questionnaire"
        );
        $getQResponse->assertStatus(200)
            ->assertJsonCount(3, 'data');

        // Student submits answers
        $submitResponse = $this->actingAs($this->student1, 'sanctum')->postJson(
            "/api/v1/student/certificates/{$certificate->uuid}/questionnaire",
            [
                'answers' => [
                    [
                        'question_uuid' => $q1Uuid,
                        'rating_value' => 5,
                    ],
                    [
                        'question_uuid' => $q2Uuid,
                        'selected_option' => 'Hardscape Detailing',
                    ],
                    [
                        'question_uuid' => $q3Uuid,
                        'text_answer' => 'Provide more real-world contract documents.',
                    ],
                ],
            ]
        );

        $submitResponse->assertStatus(201);

        // Verify immutable snapshots in database
        $this->assertDatabaseHas('questionnaire_submissions', [
            'certificate_id' => $certificate->id,
            'user_id' => $this->student1->id,
            'course_id' => $this->courseA->id,
        ]);

        $this->assertDatabaseHas('questionnaire_answers', [
            'question_text_snapshot' => 'Rate the overall course depth and practical exercises:',
            'rating_value' => 5,
        ]);

        $this->assertDatabaseHas('questionnaire_answers', [
            'question_text_snapshot' => 'Which module provided the most value?',
            'selected_option' => 'Hardscape Detailing',
        ]);

        // Admin checks stats
        $statsResponse = $this->actingAs($this->courseAdminA, 'sanctum')->getJson(
            "/api/v1/admin/courses/{$this->courseA->uuid}/questionnaires/stats"
        );

        $statsResponse->assertStatus(200)
            ->assertJsonPath('data.total_evaluations', 1);
    }

    /**
     * 17. Test student cannot submit questionnaire twice for the same certificate.
     */
    public function test_cannot_submit_questionnaire_twice_for_same_certificate(): void
    {
        $question = QuestionnaireQuestion::create([
            'course_id' => $this->courseA->id,
            'question_text' => 'Rate course:',
            'question_type' => 'star_rating',
            'is_required' => true,
            'created_by_admin_id' => $this->courseAdminA->id,
        ]);

        $seqInfo = Certificate::generateNextCertificateNumber(2026);
        $certificate = Certificate::create([
            'user_id' => $this->student1->id,
            'round_id' => $this->roundA->id,
            'course_id' => $this->courseA->id,
            'certificate_number' => $seqInfo['certificate_number'],
            'numeric_sequence' => $seqInfo['numeric_sequence'],
            'student_name_arabic' => $this->student1->name,
            'student_name_english' => $this->student1->official_english_name,
            'course_title' => $this->courseA->title,
            'round_title' => $this->roundA->title,
            'is_active' => true,
        ]);

        // First submission -> 201
        $this->actingAs($this->student1, 'sanctum')->postJson(
            "/api/v1/student/certificates/{$certificate->uuid}/questionnaire",
            [
                'answers' => [
                    ['question_uuid' => $question->uuid, 'rating_value' => 4],
                ],
            ]
        )->assertStatus(201);

        // Second submission -> 422 error
        $secondResponse = $this->actingAs($this->student1, 'sanctum')->postJson(
            "/api/v1/student/certificates/{$certificate->uuid}/questionnaire",
            [
                'answers' => [
                    ['question_uuid' => $question->uuid, 'rating_value' => 5],
                ],
            ]
        );

        $secondResponse->assertStatus(422);
    }

    /**
     * 18. Test questionnaire completion is strictly mandatory BEFORE first certificate download.
     */
    public function test_mandatory_questionnaire_evaluation_before_certificate_download(): void
    {
        // Seed certificate with PDF generated and download grant
        $pdfPath = 'certificates/test_cert.pdf';
        Storage::disk('contabo_s3')->put($pdfPath, '%PDF-1.4 dummy certificate');

        $seqInfo = Certificate::generateNextCertificateNumber(2026);
        $certificate = Certificate::create([
            'user_id' => $this->student1->id,
            'round_id' => $this->roundA->id,
            'course_id' => $this->courseA->id,
            'certificate_number' => $seqInfo['certificate_number'],
            'numeric_sequence' => $seqInfo['numeric_sequence'],
            'student_name_arabic' => $this->student1->name,
            'student_name_english' => $this->student1->official_english_name,
            'course_title' => $this->courseA->title,
            'round_title' => $this->roundA->title,
            'pdf_storage_disk' => 'contabo_s3',
            'pdf_storage_path' => $pdfPath,
            'pdf_file_hash' => hash('sha256', '%PDF-1.4 dummy certificate'),
            'pdf_generated_at' => now(),
            'is_active' => true,
        ]);

        CertificateDownloadGrant::create([
            'certificate_id' => $certificate->id,
            'user_id' => $this->student1->id,
            'token_hash' => hash('sha256', Str::random(40)),
            'grant_type' => 'initial_post_evaluation',
            'max_downloads' => 1,
            'download_count' => 0,
            'is_used' => false,
            'is_perpetual' => true,
            'status' => 'granted',
        ]);

        // Attempt download request before completing questionnaire -> 422
        $requestResponse = $this->actingAs($this->student1, 'sanctum')->postJson(
            "/api/v1/student/certificates/{$certificate->uuid}/request-download"
        );

        $requestResponse->assertStatus(422)
            ->assertJsonValidationErrors(['evaluation']);

        // Now complete questionnaire
        QuestionnaireSubmission::create([
            'certificate_id' => $certificate->id,
            'course_id' => $this->courseA->id,
            'round_id' => $this->roundA->id,
            'user_id' => $this->student1->id,
            'submitted_at' => now(),
        ]);

        // Now download request succeeds -> 200 with download URL
        $successResponse = $this->actingAs($this->student1, 'sanctum')->postJson(
            "/api/v1/student/certificates/{$certificate->uuid}/request-download"
        );

        $successResponse->assertStatus(200)
            ->assertJsonStructure(['data' => ['download_url', 'grant_uuid', 'is_perpetual']]);
    }

    /**
     * 19. Test perpetual initial download entitlement and single-use atomic streaming consumption.
     */
    public function test_perpetual_initial_download_grant_and_single_use_atomic_streaming(): void
    {
        $pdfPath = 'certificates/test_cert_atomic.pdf';
        $pdfBytes = '%PDF-1.4 sample high-res landscape certificate';
        Storage::disk('contabo_s3')->put($pdfPath, $pdfBytes);

        $seqInfo = Certificate::generateNextCertificateNumber(2026);
        $certificate = Certificate::create([
            'user_id' => $this->student1->id,
            'round_id' => $this->roundA->id,
            'course_id' => $this->courseA->id,
            'certificate_number' => $seqInfo['certificate_number'],
            'numeric_sequence' => $seqInfo['numeric_sequence'],
            'student_name_arabic' => $this->student1->name,
            'student_name_english' => $this->student1->official_english_name,
            'course_title' => $this->courseA->title,
            'round_title' => $this->roundA->title,
            'pdf_storage_disk' => 'contabo_s3',
            'pdf_storage_path' => $pdfPath,
            'pdf_file_hash' => hash('sha256', $pdfBytes),
            'pdf_generated_at' => now(),
            'is_active' => true,
        ]);

        // Initial grant is perpetual
        $grant = CertificateDownloadGrant::create([
            'certificate_id' => $certificate->id,
            'user_id' => $this->student1->id,
            'token_hash' => hash('sha256', Str::random(40)),
            'grant_type' => 'initial_post_evaluation',
            'max_downloads' => 1,
            'download_count' => 0,
            'is_used' => false,
            'is_perpetual' => true,
            'expires_at' => null,
            'status' => 'granted',
        ]);

        // Questionnaire completed
        QuestionnaireSubmission::create([
            'certificate_id' => $certificate->id,
            'course_id' => $this->courseA->id,
            'round_id' => $this->roundA->id,
            'user_id' => $this->student1->id,
            'submitted_at' => now(),
        ]);

        // Request download URL
        $reqResponse = $this->actingAs($this->student1, 'sanctum')->postJson(
            "/api/v1/student/certificates/{$certificate->uuid}/request-download"
        );
        $reqResponse->assertStatus(200);
        $downloadUrl = $reqResponse->json('data.download_url');
        $this->assertNotEmpty($downloadUrl);

        // Parse token query param
        $parsedUrl = parse_url($downloadUrl);
        parse_str($parsedUrl['query'], $queryParams);
        $token = $queryParams['token'];
        $this->assertNotEmpty($token);

        // Stream PDF via download URL
        $streamResponse = $this->get("/api/v1/certificates/{$certificate->uuid}/download?token={$token}");
        $streamResponse->assertStatus(200);
        $this->assertSame('application/pdf', $streamResponse->headers->get('Content-Type'));
        $this->assertStringContainsString("Certificate_{$certificate->certificate_number}.pdf", $streamResponse->headers->get('Content-Disposition'));

        // When streaming begins: grant is marked 'streaming' without claiming download completed prematurely
        $grant->refresh();
        $this->assertTrue((bool) $grant->is_used);
        $this->assertSame(1, $grant->download_count);
        $this->assertSame('streaming', $grant->status);
        $this->assertNull($grant->completed_at);

        // When client receives full stream bytes:
        $streamResponse->streamedContent();
        $grant->refresh();
        $this->assertSame('completed', $grant->status);
        $this->assertNotNull($grant->completed_at);

        // Attempting to stream again with the same token must fail -> 403
        $secondStream = $this->get("/api/v1/certificates/{$certificate->uuid}/download?token={$token}");
        $secondStream->assertStatus(403);

        // Requesting a new download URL without active grant must fail -> 422
        $secondReq = $this->actingAs($this->student1, 'sanctum')->postJson(
            "/api/v1/student/certificates/{$certificate->uuid}/request-download"
        );
        $secondReq->assertStatus(422)
            ->assertJsonValidationErrors(['grant']);
    }

    /**
     * 20. Test Admin can reopen single certificate download entitlement with a chosen expiration date.
     */
    public function test_admin_can_reopen_certificate_download_with_chosen_expiration(): void
    {
        $pdfPath = 'certificates/test_cert_reopen.pdf';
        Storage::disk('contabo_s3')->put($pdfPath, '%PDF-1.4 certificate file');

        $seqInfo = Certificate::generateNextCertificateNumber(2026);
        $certificate = Certificate::create([
            'user_id' => $this->student1->id,
            'round_id' => $this->roundA->id,
            'course_id' => $this->courseA->id,
            'certificate_number' => $seqInfo['certificate_number'],
            'numeric_sequence' => $seqInfo['numeric_sequence'],
            'student_name_arabic' => $this->student1->name,
            'student_name_english' => $this->student1->official_english_name,
            'course_title' => $this->courseA->title,
            'round_title' => $this->roundA->title,
            'pdf_storage_disk' => 'contabo_s3',
            'pdf_storage_path' => $pdfPath,
            'pdf_file_hash' => hash('sha256', '%PDF-1.4 certificate file'),
            'pdf_generated_at' => now(),
            'is_active' => true,
        ]);

        // Consume initial grant
        CertificateDownloadGrant::create([
            'certificate_id' => $certificate->id,
            'user_id' => $this->student1->id,
            'token_hash' => hash('sha256', Str::random(40)),
            'grant_type' => 'initial_post_evaluation',
            'max_downloads' => 1,
            'download_count' => 1,
            'is_used' => true,
            'is_perpetual' => true,
            'status' => 'completed',
        ]);

        // Questionnaire completed
        QuestionnaireSubmission::create([
            'certificate_id' => $certificate->id,
            'course_id' => $this->courseA->id,
            'round_id' => $this->roundA->id,
            'user_id' => $this->student1->id,
            'submitted_at' => now(),
        ]);

        // Course Admin reopens download for 7 days
        $reopenExpiresAt = Carbon::now('Africa/Cairo')->addDays(7)->toIso8601String();
        $reopenResponse = $this->actingAs($this->courseAdminA, 'sanctum')->postJson(
            "/api/v1/admin/certificates/{$certificate->uuid}/reopen-download",
            [
                'expires_at' => $reopenExpiresAt,
                'reason' => 'Student lost downloaded file due to disk corruption.',
            ]
        );

        $reopenResponse->assertStatus(200);

        // Verify new reopened grant created with expiration
        $this->assertDatabaseHas('certificate_download_grants', [
            'certificate_id' => $certificate->id,
            'user_id' => $this->student1->id,
            'grant_type' => 'admin_reopened',
            'is_perpetual' => false,
            'is_used' => false,
        ]);

        // Audit log created
        $this->assertDatabaseHas('audit_logs', [
            'admin_id' => $this->courseAdminA->id,
            'action' => 'certificate_download_reopened',
        ]);

        // Student can now request download URL again
        $reqResponse = $this->actingAs($this->student1, 'sanctum')->postJson(
            "/api/v1/student/certificates/{$certificate->uuid}/request-download"
        );

        $reqResponse->assertStatus(200)
            ->assertJsonPath('data.is_perpetual', false);
    }

    /**
     * 21. Test expired reopened download entitlement cannot be requested or consumed.
     */
    public function test_expired_reopened_download_cannot_be_consumed(): void
    {
        $pdfPath = 'certificates/test_cert_expired.pdf';
        Storage::disk('contabo_s3')->put($pdfPath, '%PDF-1.4 file');

        $seqInfo = Certificate::generateNextCertificateNumber(2026);
        $certificate = Certificate::create([
            'user_id' => $this->student1->id,
            'round_id' => $this->roundA->id,
            'course_id' => $this->courseA->id,
            'certificate_number' => $seqInfo['certificate_number'],
            'numeric_sequence' => $seqInfo['numeric_sequence'],
            'student_name_arabic' => $this->student1->name,
            'student_name_english' => $this->student1->official_english_name,
            'course_title' => $this->courseA->title,
            'round_title' => $this->roundA->title,
            'pdf_storage_disk' => 'contabo_s3',
            'pdf_storage_path' => $pdfPath,
            'pdf_file_hash' => hash('sha256', '%PDF-1.4 file'),
            'pdf_generated_at' => now(),
            'is_active' => true,
        ]);

        // Evaluation exists
        QuestionnaireSubmission::create([
            'certificate_id' => $certificate->id,
            'course_id' => $this->courseA->id,
            'round_id' => $this->roundA->id,
            'user_id' => $this->student1->id,
            'submitted_at' => now(),
        ]);

        // Grant already expired yesterday
        $rawToken = Str::random(48);
        CertificateDownloadGrant::create([
            'certificate_id' => $certificate->id,
            'user_id' => $this->student1->id,
            'token_hash' => hash('sha256', $rawToken),
            'grant_type' => 'admin_reopened',
            'max_downloads' => 1,
            'download_count' => 0,
            'is_used' => false,
            'is_perpetual' => false,
            'expires_at' => Carbon::now('Africa/Cairo')->subDay(),
            'status' => 'granted',
        ]);

        // Requesting download URL fails with 422
        $this->actingAs($this->student1, 'sanctum')->postJson(
            "/api/v1/student/certificates/{$certificate->uuid}/request-download"
        )->assertStatus(422);

        // Direct streaming via expired token fails with 403
        $this->get("/api/v1/certificates/{$certificate->uuid}/download?token={$rawToken}")
            ->assertStatus(403);
    }

    /**
     * 22. Test public certificate verification returns verified details.
     */
    public function test_public_verification_returns_certificate_details(): void
    {
        $seqInfo = Certificate::generateNextCertificateNumber(2026);
        $certificate = Certificate::create([
            'user_id' => $this->student1->id,
            'round_id' => $this->roundA->id,
            'course_id' => $this->courseA->id,
            'certificate_number' => $seqInfo['certificate_number'],
            'numeric_sequence' => $seqInfo['numeric_sequence'],
            'student_name_arabic' => 'أحمد محمد علي',
            'student_name_english' => 'Ahmed Mohamed Ali',
            'course_title' => $this->courseA->title,
            'round_title' => $this->roundA->title,
            'issue_date' => '2026-05-15',
            'issuance_year' => 2026,
            'is_active' => true,
        ]);

        $response = $this->getJson("/api/v1/certificates/verify/{$certificate->uuid}");

        $response->assertStatus(200)
            ->assertJsonPath('data.is_verified', true)
            ->assertJsonPath('data.certificate_number', $certificate->certificate_number)
            ->assertJsonPath('data.student_name_english', 'Ahmed Mohamed Ali')
            ->assertJsonPath('data.student_name_arabic', 'أحمد محمد علي')
            ->assertJsonPath('data.course_title', $this->courseA->title);
    }

    /**
     * 23. Test public verification returns strictly 'No Valid Certificate Found' for inactive or missing certificates.
     */
    public function test_public_verification_returns_strict_not_found(): void
    {
        // Deactivated certificate
        $seqInfo = Certificate::generateNextCertificateNumber(2026);
        $inactiveCert = Certificate::create([
            'user_id' => $this->student1->id,
            'round_id' => $this->roundA->id,
            'course_id' => $this->courseA->id,
            'certificate_number' => $seqInfo['certificate_number'],
            'numeric_sequence' => $seqInfo['numeric_sequence'],
            'student_name_arabic' => 'أحمد محمد',
            'student_name_english' => 'Ahmed Mohamed',
            'course_title' => $this->courseA->title,
            'round_title' => $this->roundA->title,
            'is_active' => false, // Deactivated
        ]);

        $responseInactive = $this->getJson("/api/v1/certificates/verify/{$inactiveCert->uuid}");
        $responseInactive->assertStatus(404)
            ->assertSee('No Valid Certificate Found');

        // Completely non-existent UUID
        $fakeUuid = (string) Str::uuid();
        $responseMissing = $this->getJson("/api/v1/certificates/verify/{$fakeUuid}");
        $responseMissing->assertStatus(404)
            ->assertSee('No Valid Certificate Found');
    }

    /**
     * 24. Test course-scoped administrator authorization and verify no internal numeric IDs are leaked.
     */
    public function test_course_scoped_admin_authorization_and_no_numeric_id_leaks(): void
    {
        // Course Admin B (assigned only to Course B) attempts to view Course A certificate requests -> 403
        $responseForbidden = $this->actingAs($this->courseAdminB, 'sanctum')->getJson(
            "/api/v1/admin/rounds/{$this->roundA->uuid}/certificate-requests"
        );
        $responseForbidden->assertStatus(403);

        // Course Admin A (assigned to Course A) views requests -> 200
        $responseAllowed = $this->actingAs($this->courseAdminA, 'sanctum')->getJson(
            "/api/v1/admin/rounds/{$this->roundA->uuid}/certificate-requests"
        );
        $responseAllowed->assertStatus(200);

        // Student's My Certificates endpoint
        $seqInfo = Certificate::generateNextCertificateNumber(2026);
        Certificate::create([
            'user_id' => $this->student1->id,
            'round_id' => $this->roundA->id,
            'course_id' => $this->courseA->id,
            'certificate_number' => $seqInfo['certificate_number'],
            'numeric_sequence' => $seqInfo['numeric_sequence'],
            'student_name_arabic' => $this->student1->name,
            'student_name_english' => $this->student1->official_english_name,
            'course_title' => $this->courseA->title,
            'round_title' => $this->roundA->title,
            'is_active' => true,
        ]);

        $myCertsResponse = $this->actingAs($this->student1, 'sanctum')->getJson('/api/v1/student/certificates');
        $myCertsResponse->assertStatus(200);

        $jsonString = $myCertsResponse->getContent();
        $jsonData = json_decode($jsonString, true);

        // Verify that UUID is present and internal numeric database IDs ('id', 'user_id', 'course_id', 'round_id')
        // are NEVER exposed at the top level of the returned resource
        $firstItem = $jsonData['data'][0];
        $this->assertArrayHasKey('uuid', $firstItem);
        $this->assertArrayNotHasKey('id', $firstItem);
        $this->assertArrayNotHasKey('user_id', $firstItem);
        $this->assertArrayNotHasKey('course_id', $firstItem);
        $this->assertArrayNotHasKey('round_id', $firstItem);
    }

    /**
     * Pagination, dataset-wide search, round filtering and course scoping must
     * all work together without exposing internal numeric identifiers.
     */
    public function test_admin_certificate_pagination_search_filtering_and_course_scoping(): void
    {
        $roundB = Round::create([
            'course_id' => $this->courseB->id,
            'round_number' => 1,
            'title' => 'Round 1 - Rendering',
            'status' => 'active',
            'type' => 'online',
            'capacity' => 30,
            'is_project_required' => false,
            'start_date' => Carbon::now('Africa/Cairo')->subDays(20),
            'end_date' => Carbon::now('Africa/Cairo')->addDays(10),
            'created_by_admin_id' => $this->supervisor->id,
        ]);

        $issueBase = Carbon::now('Africa/Cairo')->subDay();

        for ($i = 1; $i <= 12; $i++) {
            $seq = Certificate::generateNextCertificateNumber(2026);
            Certificate::create([
                'user_id' => $this->student1->id,
                'round_id' => $this->roundA->id,
                'course_id' => $this->courseA->id,
                'certificate_number' => $seq['certificate_number'],
                'numeric_sequence' => $seq['numeric_sequence'],
                'student_name_arabic' => 'طالب '.$i,
                'student_name_english' => sprintf('Student Alpha %02d', $i),
                'course_title' => $this->courseA->title,
                'round_title' => $this->roundA->title,
                'issue_date' => $issueBase->copy()->addMinutes($i),
                'is_active' => true,
            ]);
        }

        for ($i = 1; $i <= 3; $i++) {
            $seq = Certificate::generateNextCertificateNumber(2026);
            Certificate::create([
                'user_id' => $this->student2->id,
                'round_id' => $roundB->id,
                'course_id' => $this->courseB->id,
                'certificate_number' => $seq['certificate_number'],
                'numeric_sequence' => $seq['numeric_sequence'],
                'student_name_arabic' => 'طالب ب'.$i,
                'student_name_english' => sprintf('Student Beta %02d', $i),
                'course_title' => $this->courseB->title,
                'round_title' => $roundB->title,
                'issue_date' => $issueBase->copy()->addMinutes(20 + $i),
                'is_active' => true,
            ]);
        }

        $pageOne = $this->actingAs($this->supervisor, 'sanctum')
            ->getJson('/api/v1/admin/certificates?per_page=10&page=1');

        $pageOne->assertOk()
            ->assertJsonPath('meta.total', 15)
            ->assertJsonPath('meta.current_page', 1)
            ->assertJsonPath('meta.last_page', 2)
            ->assertJsonPath('meta.per_page', 10)
            ->assertJsonCount(10, 'data');

        $this->assertArrayHasKey('uuid', $pageOne->json('data.0'));
        $this->assertArrayNotHasKey('id', $pageOne->json('data.0'));
        $this->assertArrayNotHasKey('user_id', $pageOne->json('data.0'));
        $this->assertArrayNotHasKey('course_id', $pageOne->json('data.0'));
        $this->assertArrayNotHasKey('round_id', $pageOne->json('data.0'));

        // A ten-row page must stay small; this guards against the Phase 07
        // regression where the endpoint returned every certificate at once.
        $this->assertLessThan(50_000, strlen($pageOne->getContent()));

        $pageTwo = $this->actingAs($this->supervisor, 'sanctum')
            ->getJson('/api/v1/admin/certificates?per_page=10&page=2');

        $pageTwo->assertOk()
            ->assertJsonPath('meta.current_page', 2)
            ->assertJsonCount(5, 'data');

        // "Student Alpha 01" is the oldest record and lives on page 2. Search
        // must match the whole dataset, not just the requested page.
        $search = $this->actingAs($this->supervisor, 'sanctum')
            ->getJson('/api/v1/admin/certificates?per_page=10&page=1&search=Student Alpha 01');

        $search->assertOk()
            ->assertJsonPath('meta.total', 1)
            ->assertJsonPath('data.0.student_name_english', 'Student Alpha 01');

        // Round filtering is applied before pagination.
        $filtered = $this->actingAs($this->supervisor, 'sanctum')
            ->getJson('/api/v1/admin/certificates?per_page=10&page=1&round_uuid='.$roundB->uuid);

        $filtered->assertOk()
            ->assertJsonPath('meta.total', 3)
            ->assertJsonCount(3, 'data');

        // Course admins only see certificates from assigned courses.
        $adminA = $this->actingAs($this->courseAdminA, 'sanctum')
            ->getJson('/api/v1/admin/certificates?per_page=100&page=1');
        $adminA->assertOk()
            ->assertJsonPath('meta.total', 12)
            ->assertJsonPath('data.0.course.uuid', $this->courseA->uuid);

        $adminB = $this->actingAs($this->courseAdminB, 'sanctum')
            ->getJson('/api/v1/admin/certificates?per_page=100&page=1');
        $adminB->assertOk()
            ->assertJsonPath('meta.total', 3)
            ->assertJsonPath('data.0.course.uuid', $this->courseB->uuid);
    }
}
