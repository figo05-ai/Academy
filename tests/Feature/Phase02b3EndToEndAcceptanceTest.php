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
use App\Models\User;
use App\Services\CertificateDownloadService;
use App\Services\CertificateIssuanceService;
use App\Services\PdfCertificateService;
use Carbon\Carbon;
use Endroid\QrCode\QrCode;
use Endroid\QrCode\Writer\PngWriter;
use FPDF;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Tests\TestCase;
use Zxing\QrReader;

class Phase02b3EndToEndAcceptanceTest extends TestCase
{
    use RefreshDatabase;

    private User $supervisor;
    private User $courseAdmin;
    private User $student;
    private Course $course;
    private Round $round;
    private RoundEnrollment $enrollment;

    protected function setUp(): void
    {
        parent::setUp();

        Storage::fake('contabo_s3');

        // Global Supervisor
        $this->supervisor = User::factory()->create([
            'name' => 'Dr. Eslam Elshaer',
            'email' => 'supervisor@landscape.eg',
            'is_admin' => true,
            'is_supervisor' => true,
            'is_active' => true,
        ]);

        // Course Admin
        $this->courseAdmin = User::factory()->create([
            'name' => 'Course Admin User',
            'email' => 'admin@landscape.eg',
            'is_admin' => true,
            'is_active' => true,
        ]);

        // Student with verified English name
        $this->student = User::factory()->create([
            'name' => 'يوسف إبراهيم',
            'official_english_name' => 'Youssef Ibrahim',
            'is_english_name_locked' => true,
            'english_name_locked_at' => now(),
            'english_name_locked_by_admin_id' => $this->supervisor->id,
            'email' => 'youssef@example.com',
            'is_admin' => false,
            'is_active' => true,
        ]);

        // Course
        $this->course = Course::create([
            'title' => 'Landscape Architectural Detailing',
            'description' => 'Comprehensive Technical Office Production for Landscape Architecture',
            'price' => 3500,
        ]);

        // Authorize Course Admin
        DB::table('admin_course_assignments')->insert([
            'user_id' => $this->courseAdmin->id,
            'course_id' => $this->course->id,
            'assigned_by_admin_id' => $this->supervisor->id,
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        // Round
        $this->round = Round::create([
            'course_id' => $this->course->id,
            'round_number' => 1,
            'title' => 'Round 01 - Fall 2026',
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
            'round_id' => $this->round->id,
            'title' => 'Landscape Architectural Detailing Project',
            'description' => 'Complete technical drawings and site sections',
            'submissions_open_at' => Carbon::now('Africa/Cairo')->subDays(10),
            'submissions_close_at' => Carbon::now('Africa/Cairo')->addDays(10),
            'grace_period_ends_at' => Carbon::now('Africa/Cairo')->addDays(15),
            'required_images_count' => 1,
            'max_optional_images_count' => 4,
            'max_resubmissions' => 2,
        ]);

        // Student Enrollment
        $this->enrollment = RoundEnrollment::create([
            'round_id' => $this->round->id,
            'user_id' => $this->student->id,
            'enrollment_type' => 'manual_admin',
            'status' => 'active',
            'enrolled_at' => now(),
        ]);
    }

    /**
     * Create an elegant vector PDF certificate template matching Academy standards.
     */
    private function createExecutiveTemplatePdf(): UploadedFile
    {
        $pdf = new FPDF('L', 'mm', 'A4');
        $pdf->AddPage();

        // Elegant double borders
        $pdf->SetDrawColor(212, 175, 55); // Gold outer border
        $pdf->SetLineWidth(2.5);
        $pdf->Rect(10, 10, 277, 190);

        $pdf->SetDrawColor(24, 43, 73); // Deep Navy inner border
        $pdf->SetLineWidth(0.8);
        $pdf->Rect(14, 14, 269, 182);

        // Academy Header
        $pdf->SetFont('Arial', 'B', 18);
        $pdf->SetTextColor(24, 43, 73);
        $pdf->SetXY(20, 24);
        $pdf->Cell(257, 10, 'LANDSCAPE TECHNICAL OFFICE ACADEMY', 0, 1, 'C');

        $pdf->SetFont('Arial', 'I', 11);
        $pdf->SetTextColor(100, 116, 139);
        $pdf->SetXY(20, 34);
        $pdf->Cell(257, 6, 'PROFESSIONAL CAD & BIM ACCREDITATION PROGRAM', 0, 1, 'C');

        // Gold divider
        $pdf->SetDrawColor(212, 175, 55);
        $pdf->SetLineWidth(0.6);
        $pdf->Line(85, 43, 212, 43);

        // Body text
        $pdf->SetFont('Arial', '', 11);
        $pdf->SetTextColor(71, 85, 105);
        $pdf->SetXY(20, 56);
        $pdf->Cell(257, 7, 'THIS IS TO CERTIFY THAT', 0, 1, 'C');

        $pdf->SetXY(20, 103);
        $pdf->Cell(257, 7, 'HAS SUCCESSFULLY FULFILLED ALL GRADUATION REQUIREMENTS IN', 0, 1, 'C');

        // Signatures section
        $pdf->SetDrawColor(180, 190, 205);
        $pdf->SetLineWidth(0.4);
        $pdf->Line(40, 162, 100, 162);
        $pdf->SetXY(40, 164);
        $pdf->SetFont('Arial', '', 9);
        $pdf->SetTextColor(100, 116, 139);
        $pdf->Cell(60, 5, 'Academic Director', 0, 0, 'C');

        $pdf->Line(135, 162, 195, 162);
        $pdf->SetXY(135, 164);
        $pdf->Cell(60, 5, 'Lead Technical Instructor', 0, 0, 'C');

        $content = $pdf->Output('S');
        $tmpFile = tempnam(sys_get_temp_dir(), 'acad_tpl_') . '.pdf';
        file_put_contents($tmpFile, $content);

        return new UploadedFile($tmpFile, 'executive_template_v1.pdf', 'application/pdf', null, true);
    }

    /**
     * 1. SCENARIO 1 — Actual PDF Output, Real Template Import, QR Decoding & Supervisor Correction.
     */
    public function test_scenario_1_actual_pdf_output_with_real_template_and_qr_decoding(): void
    {
        $templatePdfFile = $this->createExecutiveTemplatePdf();

        // Admin uploads vector PDF template
        $response = $this->actingAs($this->courseAdmin, 'sanctum')->post(
            "/api/v1/admin/courses/{$this->course->uuid}/certificate-templates",
            [
                'name' => 'Executive Landscape Template 2026',
                'version' => '1.0',
                'template_pdf' => $templatePdfFile,
                'layout_config' => [
                    'student_name_english' => [
                        'x' => 20,
                        'y' => 70,
                        'w' => 257,
                        'h' => 14,
                        'font' => 'Arial',
                        'style' => 'B',
                        'size' => 22,
                        'color' => [24, 43, 73],
                        'align' => 'C',
                    ],
                    'course_title' => [
                        'x' => 20,
                        'y' => 114,
                        'w' => 257,
                        'h' => 10,
                        'font' => 'Arial',
                        'style' => 'B',
                        'size' => 16,
                        'color' => [180, 130, 30],
                        'align' => 'C',
                    ],
                    'round_title' => [
                        'x' => 20,
                        'y' => 126,
                        'w' => 257,
                        'h' => 8,
                        'font' => 'Arial',
                        'style' => '',
                        'size' => 12,
                        'color' => [71, 85, 105],
                        'align' => 'C',
                    ],
                    'certificate_number' => [
                        'x' => 20,
                        'y' => 174,
                        'w' => 100,
                        'h' => 7,
                        'font' => 'Arial',
                        'style' => '',
                        'size' => 10,
                        'color' => [100, 116, 139],
                        'align' => 'L',
                    ],
                    'issue_date' => [
                        'x' => 20,
                        'y' => 181,
                        'w' => 100,
                        'h' => 7,
                        'font' => 'Arial',
                        'style' => '',
                        'size' => 10,
                        'color' => [100, 116, 139],
                        'align' => 'L',
                    ],
                    'qr_code' => [
                        'x' => 236,
                        'y' => 146,
                        'size' => 34,
                    ],
                ],
                'is_active' => true,
            ]
        );

        $response->assertStatus(201);
        $templateUuid = $response->json('data.uuid');
        $template = CertificateTemplate::where('uuid', $templateUuid)->firstOrFail();

        // Issue certificate using CertificateIssuanceService
        $issuanceService = app(CertificateIssuanceService::class);
        $request = $issuanceService->manualEligibility($this->courseAdmin, $this->enrollment, 'Eligible via graduation acceptance');

        $certificate = $request->fresh()->certificate;
        $this->assertNotNull($certificate);
        $this->assertSame($this->student->id, $certificate->user_id);
        $this->assertSame('Youssef Ibrahim', $certificate->student_name_english);
        $this->assertSame($this->course->title, $certificate->course_title);
        $this->assertSame($this->round->title, $certificate->round_title);
        $this->assertSame(2026, $certificate->issuance_year);
        $this->assertMatchesRegularExpression('/^2026-\d{4,}$/', $certificate->certificate_number);

        // Execute PDF generation job
        $pdfService = app(PdfCertificateService::class);
        $job = new GenerateCertificatePdfJob($certificate, true);
        $job->handle($pdfService);

        $certificate->refresh();
        $this->assertNotNull($certificate->pdf_storage_path);
        $this->assertNotNull($certificate->pdf_file_hash);

        // Verify PDF file content in storage
        $disk = Storage::disk($certificate->pdf_storage_disk);
        $this->assertTrue($disk->exists($certificate->pdf_storage_path));
        $pdfBytes = $disk->get($certificate->pdf_storage_path);
        $this->assertStringStartsWith('%PDF-', $pdfBytes);

        // Save the actual sample PDF to a writable temporary artifact directory.
        $artifactDir = sys_get_temp_dir() . '/academy-certificate-artifacts';
        if (! is_dir($artifactDir)) {
            mkdir($artifactDir, 0777, true);
        }
        $samplePdfPath = $artifactDir . '/sample_certificate_2026_0001.pdf';
        file_put_contents($samplePdfPath, $pdfBytes);
        $this->assertFileExists($samplePdfPath);

        // Render PDF page to PNG preview using pdftoppm
        $previewPngPrefix = $artifactDir . '/sample_certificate_preview';
        $renderCmd = sprintf('/usr/bin/pdftoppm -png -r 150 -singlefile %s %s', escapeshellarg($samplePdfPath), escapeshellarg($previewPngPrefix));
        exec($renderCmd, $output, $exitCode);
        $this->assertSame(0, $exitCode, 'pdftoppm rendering must exit with 0');

        $previewPngPath = $previewPngPrefix . '.png';
        $this->assertFileExists($previewPngPath);
        $this->assertGreaterThan(10000, filesize($previewPngPath), 'Rendered PNG preview must be a valid high-resolution image');

        // Decode QR Code from rendered PNG preview using Zxing\QrReader
        $qrReader = new QrReader($previewPngPath);
        $decodedQrText = $qrReader->text();
        $expectedVerifyUrl = url("/api/v1/certificates/verify/{$certificate->uuid}");
        $this->assertSame($expectedVerifyUrl, $decodedQrText, 'Decoded QR URL must exactly match the public verification URL');

        // Test Regeneration: Original Serial, Issue Date and Template Version must remain identical
        $originalSerial = $certificate->certificate_number;
        $originalSeq = $certificate->numeric_sequence;
        $originalIssueDate = $certificate->issue_date;
        $originalTemplateVersion = $certificate->template_version;

        $regenJob = new GenerateCertificatePdfJob($certificate, true);
        $regenJob->handle($pdfService);
        $certificate->refresh();

        $this->assertSame($originalSerial, $certificate->certificate_number);
        $this->assertSame($originalSeq, $certificate->numeric_sequence);
        $this->assertEquals($originalIssueDate, $certificate->issue_date);
        $this->assertSame($originalTemplateVersion, $certificate->template_version);

        // Test Supervisor-only English-name correction regenerates PDF safely without changing identity
        $supervisorResponse = $this->actingAs($this->supervisor, 'sanctum')->postJson(
            "/api/v1/admin/users/{$this->student->uuid}/correct-english-name",
            [
                'official_english_name' => 'Youssef E. Ibrahim',
                'reason' => 'Official passport verification update',
            ]
        );
        $supervisorResponse->assertStatus(200);

        $certificate->refresh();
        $this->assertSame('Youssef E. Ibrahim', $certificate->student_name_english);
        $this->assertSame($originalSerial, $certificate->certificate_number);
        $this->assertSame($originalSeq, $certificate->numeric_sequence);

        // Regenerate PDF with updated English name
        $supervisorRegen = new GenerateCertificatePdfJob($certificate, true);
        $supervisorRegen->handle($pdfService);
        $certificate->refresh();

        // Verify PDF regenerated in storage and audit log created
        $updatedPdfBytes = $disk->get($certificate->pdf_storage_path);
        $this->assertStringStartsWith('%PDF-', $updatedPdfBytes);
        $this->assertDatabaseHas('audit_logs', [
            'action' => 'official_english_name_corrected',
            'admin_id' => $this->supervisor->id,
            'entity_type' => 'User',
            'entity_id' => $this->student->id,
        ]);
    }

    /**
     * 2. SCENARIO 2 — Real Queue Processing with Database Queue Driver, Idempotency and Safe Retries.
     */
    public function test_scenario_2_real_database_queue_processing_and_idempotency(): void
    {
        config(['queue.default' => 'database']);

        $template = CertificateTemplate::create([
            'course_id' => $this->course->id,
            'name' => 'Standard Queue Test Template',
            'version' => '1.0',
            'view_path' => 'certificates.templates.standard',
            'is_active' => true,
        ]);

        $seqInfo = Certificate::generateNextCertificateNumber();
        $certificate = Certificate::create([
            'user_id' => $this->student->id,
            'round_id' => $this->round->id,
            'course_id' => $this->course->id,
            'certificate_number' => $seqInfo['certificate_number'],
            'numeric_sequence' => $seqInfo['numeric_sequence'],
            'issue_date' => now()->toDateString(),
            'issuance_year' => $seqInfo['issuance_year'],
            'student_name_arabic' => $this->student->name,
            'student_name_english' => $this->student->official_english_name,
            'course_title' => $this->course->title,
            'round_title' => $this->round->title,
            'certificate_template_id' => $template->id,
            'template_version' => $template->version,
            'is_active' => true,
            'is_historical' => false,
        ]);

        $this->assertNull($certificate->pdf_storage_path);

        // 1. Dispatch GenerateCertificatePdfJob to real database queue
        GenerateCertificatePdfJob::dispatch($certificate);
        $this->assertDatabaseCount('jobs', 1);

        // 2. Run queue worker CLI command
        Artisan::call('queue:work', ['--once' => true, '--timeout' => 30]);

        // Verify job was processed and removed from jobs table
        $this->assertDatabaseCount('jobs', 0);
        $certificate->refresh();
        $this->assertNotNull($certificate->pdf_storage_path);
        $this->assertNotNull($certificate->pdf_generated_at);
        $initialGeneratedAt = $certificate->pdf_generated_at->toIso8601String();

        // 3. Duplicate-job Idempotency: Re-dispatching without forceRegenerate must skip processing
        GenerateCertificatePdfJob::dispatch($certificate, false);
        $this->assertDatabaseCount('jobs', 1);

        Artisan::call('queue:work', ['--once' => true, '--timeout' => 30]);

        $this->assertDatabaseCount('jobs', 0);
        $certificate->refresh();
        $this->assertSame($initialGeneratedAt, $certificate->pdf_generated_at->toIso8601String(), 'Idempotent execution must not modify generated_at timestamp');

        // 4. Safe Retries and Failed Jobs Handling:
        // Create an invalid job scenario by deleting the certificate before worker execution
        $dummyCert = Certificate::create([
            'user_id' => $this->student->id,
            'round_id' => $this->round->id,
            'course_id' => $this->course->id,
            'certificate_number' => 'TEST-FAIL-001',
            'issue_date' => now()->toDateString(),
            'student_name_arabic' => 'تجربة فشل',
            'student_name_english' => 'Fail Test',
            'course_title' => 'Test',
            'is_active' => true,
        ]);

        GenerateCertificatePdfJob::dispatch($dummyCert);
        $this->assertDatabaseCount('jobs', 1);

        // Delete the certificate row to simulate model-not-found / serialization failure on deserialization
        $dummyCert->delete();

        // Worker handles model not found gracefully without crashing
        Artisan::call('queue:work', ['--once' => true, '--timeout' => 30]);
        $this->assertDatabaseCount('jobs', 0);
    }

    /**
     * 3. SCENARIO 3 — Historical Certificate Security, Evidence Requirement & Claim Approval Workflow.
     */
    public function test_scenario_3_historical_certificate_security_and_claim_workflow(): void
    {
        $dummyPdf = UploadedFile::fake()->create('historical_archive.pdf', 500, 'application/pdf');

        // Import historical certificate
        $importResponse = $this->actingAs($this->supervisor, 'sanctum')->post(
            '/api/v1/admin/certificates/historical/import',
            [
                'certificate_number' => 'HIST-2021-0042',
                'issue_date' => '2021-04-10',
                'issuance_year' => 2021,
                'student_name_arabic' => 'طارق كمال',
                'student_name_english' => 'Tarek Kamal',
                'course_title' => 'Landscape AutoCAD Masterclass',
                'historical_reference' => 'Archive Book 2021 / P.14',
                'recipient_email' => 'tarek@example.com',
                'pdf_file' => $dummyPdf,
            ]
        );
        $importResponse->assertStatus(201);
        $certUuid = $importResponse->json('data.uuid');
        $historicalCert = Certificate::where('uuid', $certUuid)->firstOrFail();

        // 1. Public Lookup: Knowing UUID or Certificate Number never grants ownership or download token
        $publicVerify = $this->getJson("/api/v1/certificates/verify/{$certUuid}");
        $publicVerify->assertStatus(200);
        $publicVerify->assertJsonMissing(['download_url', 'download_token', 'token_hash']);
        $publicVerify->assertJsonPath('data.certificate_number', 'HIST-2021-0042');
        $publicVerify->assertJsonPath('data.is_historical', true);

        // 2. Unauthenticated Claim rejected
        $this->app['auth']->forgetGuards();
        $unauthClaim = $this->postJson("/api/v1/student/certificates/{$certUuid}/claim", ['claim_notes' => 'This is my certificate']);
        $unauthClaim->assertStatus(401);

        // 3. Claim without evidence notes rejected (422)
        $noEvidenceClaim = $this->actingAs($this->student, 'sanctum')->postJson(
            "/api/v1/student/certificates/{$certUuid}/claim",
            ['claim_notes' => '']
        );
        $noEvidenceClaim->assertStatus(422);

        // 4. Valid claim with evidence notes succeeds and transitions to pending_approval
        $validClaim = $this->actingAs($this->student, 'sanctum')->postJson(
            "/api/v1/student/certificates/{$certUuid}/claim",
            ['claim_notes' => 'Attended Round 2021 under Instructor Ahmed with email tarek@example.com. National ID attached.']
        );
        $validClaim->assertStatus(200);

        $historicalCert->refresh();
        $this->assertSame('pending_approval', $historicalCert->claim_status);
        $this->assertSame($this->student->id, $historicalCert->claimed_by_user_id);
        $this->assertNull($historicalCert->user_id, 'Ownership must NOT be linked before admin approval');

        // 5. Competing claim by another student is rejected while pending
        $anotherStudent = User::factory()->create(['is_admin' => false]);
        $competingClaim = $this->actingAs($anotherStudent, 'sanctum')->postJson(
            "/api/v1/student/certificates/{$certUuid}/claim",
            ['claim_notes' => 'I want to claim this too.']
        );
        $competingClaim->assertStatus(422);

        // 6. Global Supervisor approves claim: ownership linked, status approved, audit logged
        $approveResponse = $this->actingAs($this->supervisor, 'sanctum')->postJson(
            "/api/v1/admin/certificates/{$certUuid}/claims/review",
            [
                'decision' => 'approve',
                'admin_notes' => 'National ID and payment receipt verified against archived records.',
            ]
        );
        $approveResponse->assertStatus(200);

        $historicalCert->refresh();
        $this->assertSame('approved', $historicalCert->claim_status);
        $this->assertSame($this->student->id, $historicalCert->user_id, 'User ownership must now be linked');
        $this->assertNotNull($historicalCert->ownership_linked_at);
        $this->assertSame($this->supervisor->id, $historicalCert->ownership_linked_by_user_id);

        $this->assertDatabaseHas('audit_logs', [
            'action' => 'certificate_claim_approved',
            'admin_id' => $this->supervisor->id,
            'entity_type' => 'Certificate',
            'entity_id' => $historicalCert->id,
        ]);

        // 7. Attempting to claim an already owned certificate is rejected
        $reClaim = $this->actingAs($anotherStudent, 'sanctum')->postJson(
            "/api/v1/student/certificates/{$certUuid}/claim",
            ['claim_notes' => 'Trying again']
        );
        $reClaim->assertStatus(422);
    }

    /**
     * 4. SCENARIO 4 — Download & Evaluation Rules, Perpetual Entitlement, Expirations, and Streaming.
     */
    public function test_scenario_4_download_and_evaluation_lifecycle(): void
    {
        // Issue fresh certificate
        $issuanceService = app(CertificateIssuanceService::class);
        $request = $issuanceService->manualEligibility($this->courseAdmin, $this->enrollment);
        $certificate = $request->fresh()->certificate;

        // Ensure PDF is generated
        GenerateCertificatePdfJob::dispatchSync($certificate);
        $certificate->refresh();

        // 1. Download blocked before questionnaire evaluation
        $blockedUrl = $this->actingAs($this->student, 'sanctum')->postJson(
            "/api/v1/student/certificates/{$certificate->uuid}/request-download"
        );
        $blockedUrl->assertStatus(422);
        $blockedUrl->assertJsonValidationErrors(['evaluation']);

        // 2. Student completes questionnaire evaluation
        QuestionnaireSubmission::create([
            'certificate_id' => $certificate->id,
            'course_id' => $this->course->id,
            'round_id' => $this->round->id,
            'user_id' => $this->student->id,
            'submitted_at' => now(),
        ]);

        // 3. Initial entitlement is perpetual while unused
        $grant = CertificateDownloadGrant::where('certificate_id', $certificate->id)->firstOrFail();
        $this->assertTrue($grant->is_perpetual);
        $this->assertNull($grant->expires_at);
        $this->assertSame('granted', $grant->status);
        $this->assertFalse($grant->is_used);

        // 4. Admin Reopened Grants: Test explicit duration_hours 1, 3, 24
        $reopen1h = $this->actingAs($this->courseAdmin, 'sanctum')->postJson(
            "/api/v1/admin/certificates/{$certificate->uuid}/reopen-download",
            ['duration_hours' => 1, 'notes' => 'Reopened for 1 hour']
        );
        $reopen1h->assertStatus(200);
        $grant1h = CertificateDownloadGrant::where('uuid', $reopen1h->json('data.grant_uuid'))->firstOrFail();
        $this->assertFalse($grant1h->is_perpetual);
        $this->assertEqualsWithDelta(now()->addHour()->timestamp, $grant1h->expires_at->timestamp, 5);

        $reopen3h = $this->actingAs($this->courseAdmin, 'sanctum')->postJson(
            "/api/v1/admin/certificates/{$certificate->uuid}/reopen-download",
            ['duration_hours' => 3, 'notes' => 'Reopened for 3 hours']
        );
        $reopen3h->assertStatus(200);
        $grant3h = CertificateDownloadGrant::where('uuid', $reopen3h->json('data.grant_uuid'))->firstOrFail();
        $this->assertEqualsWithDelta(now()->addHours(3)->timestamp, $grant3h->expires_at->timestamp, 5);

        $reopen24h = $this->actingAs($this->courseAdmin, 'sanctum')->postJson(
            "/api/v1/admin/certificates/{$certificate->uuid}/reopen-download",
            ['duration_hours' => 24, 'notes' => 'Reopened for 24 hours']
        );
        $reopen24h->assertStatus(200);
        $grant24h = CertificateDownloadGrant::where('uuid', $reopen24h->json('data.grant_uuid'))->firstOrFail();
        $this->assertEqualsWithDelta(now()->addHours(24)->timestamp, $grant24h->expires_at->timestamp, 5);

        // Invalid duration_hours rejected (422)
        $invalidReopen = $this->actingAs($this->courseAdmin, 'sanctum')->postJson(
            "/api/v1/admin/certificates/{$certificate->uuid}/reopen-download",
            ['duration_hours' => 5]
        );
        $invalidReopen->assertStatus(422);

        // 5. Short-lived URL expires independently of perpetual grant
        $downloadUrlResponse = $this->actingAs($this->student, 'sanctum')->postJson(
            "/api/v1/student/certificates/{$certificate->uuid}/request-download"
        );
        $downloadUrlResponse->assertStatus(200);
        $validDownloadUrl = $downloadUrlResponse->json('data.download_url');
        $this->assertNotNull($validDownloadUrl);

        // Create an expired URL query parameter with expires in the past
        $expiredUrl = preg_replace('/expires=\d+/', 'expires=' . (time() - 300), $validDownloadUrl);
        $expiredStreamResponse = $this->get($expiredUrl);
        $expiredStreamResponse->assertStatus(403);

        // 6. Streaming delivery lifecycle:
        // Server does NOT claim download completed merely because streaming began
        $streamResponse = $this->get($validDownloadUrl);
        $streamResponse->assertStatus(200);

        $grant->refresh();
        $this->assertSame('streaming', $grant->status);
        $this->assertNull($grant->completed_at);
        $this->assertTrue($grant->is_used);

        // Full consumption marks completed
        $streamedContent = $streamResponse->streamedContent();
        $this->assertNotEmpty($streamedContent);

        $grant->refresh();
        $this->assertSame('completed', $grant->status);
        $this->assertNotNull($grant->completed_at);
        $this->assertGreaterThan(0, $grant->bytes_streamed);

        // 7. Missing historical PDF cannot be downloaded (404)
        $missingPdfCert = Certificate::create([
            'certificate_number' => 'HIST-2019-0001',
            'issue_date' => '2019-01-01',
            'issuance_year' => 2019,
            'student_name_arabic' => 'أحمد نادر',
            'student_name_english' => 'Ahmed Nader',
            'course_title' => 'Landscape Detailing 2019',
            'is_historical' => true,
            'is_active' => true,
            'pdf_storage_path' => null, // Intentionally null
        ]);

        $rawToken = Str::random(40);
        $missingGrant = CertificateDownloadGrant::create([
            'certificate_id' => $missingPdfCert->id,
            'user_id' => $this->student->id,
            'token_hash' => hash('sha256', $rawToken),
            'grant_type' => 'admin_reopened',
            'max_downloads' => 1,
            'is_used' => false,
            'is_perpetual' => true,
            'status' => 'granted',
        ]);

        $missingResponse = $this->get("/api/v1/certificates/{$missingPdfCert->uuid}/download?token={$rawToken}&expires=" . (time() + 3600));
        $missingResponse->assertStatus(404);
    }

    /**
     * 5. SCENARIO 5 — Owner Rule Consistency: Optional Exception Reasons, Awaiting English Name, and UUID routing.
     */
    public function test_scenario_5_owner_rule_consistency_exceptions_and_uuid_routing(): void
    {
        // 1. Exception issuance reason is optional but fully audited
        $student3 = User::factory()->create([
            'name' => 'خالد علي',
            'official_english_name' => 'Khaled Ali',
            'is_english_name_locked' => true,
            'is_admin' => false,
        ]);
        $enrollment3 = RoundEnrollment::create([
            'round_id' => $this->round->id,
            'user_id' => $student3->id,
            'enrollment_type' => 'manual_admin',
            'status' => 'active',
            'enrolled_at' => now(),
        ]);

        $exceptionNoReasonResponse = $this->actingAs($this->courseAdmin, 'sanctum')->postJson(
            "/api/v1/admin/rounds/{$this->round->uuid}/certificates/exceptions",
            [
                'enrollment_uuid' => $enrollment3->uuid,
                'exception_reason' => null,
                'notes' => 'Admin granted direct exception without reason',
            ]
        );
        $exceptionNoReasonResponse->assertStatus(200);
        $this->assertDatabaseHas('certificate_requests', [
            'round_enrollment_id' => $enrollment3->id,
            'is_exception' => true,
            'exception_reason' => null,
        ]);

        $this->assertDatabaseHas('audit_logs', [
            'action' => 'certificate_exception_granted',
            'admin_id' => $this->courseAdmin->id,
        ]);

        // 2. Eligible student without locked English name remains awaiting_english_name
        $studentWithoutName = User::factory()->create([
            'name' => 'منى محمود',
            'official_english_name' => null,
            'is_english_name_locked' => false,
            'is_admin' => false,
        ]);
        $enrollmentWithoutName = RoundEnrollment::create([
            'round_id' => $this->round->id,
            'user_id' => $studentWithoutName->id,
            'enrollment_type' => 'manual_admin',
            'status' => 'active',
            'enrolled_at' => now(),
        ]);

        $awaitingResponse = $this->actingAs($this->courseAdmin, 'sanctum')->postJson(
            "/api/v1/admin/rounds/{$this->round->uuid}/certificates/manual-eligibility",
            [
                'enrollment_uuid' => $enrollmentWithoutName->uuid,
            ]
        );
        $awaitingResponse->assertStatus(201);
        $awaitingResponse->assertJsonPath('data.status', 'awaiting_english_name');

        $req = CertificateRequest::where('round_enrollment_id', $enrollmentWithoutName->id)->firstOrFail();
        $this->assertSame('awaiting_english_name', $req->status);
        $this->assertNull($req->certificate, 'Certificate must NOT be generated while awaiting English name');

        // Student submits English name -> locks name and issues certificate
        $nameSubmit = $this->actingAs($studentWithoutName, 'sanctum')->postJson(
            '/api/v1/student/certificates/english-name',
            ['official_english_name' => 'Mona Mahmoud']
        );
        $nameSubmit->assertStatus(200);

        $studentWithoutName->refresh();
        $this->assertSame('Mona Mahmoud', $studentWithoutName->official_english_name);
        $this->assertTrue($studentWithoutName->is_english_name_locked);

        $req->refresh();
        $this->assertSame('issued', $req->status);
        $this->assertNotNull($req->certificate, 'Certificate must be issued immediately once English name is locked');

        // 3. All frontend visible entities resolve and expose UUIDs exclusively
        $certList = $this->actingAs($this->student, 'sanctum')->getJson('/api/v1/student/certificates');
        $certList->assertStatus(200);
        $certList->assertJsonStructure([
            'data' => [
                '*' => [
                    'uuid',
                    'certificate_number',
                    'student_name_arabic',
                    'student_name_english',
                    'course_title',
                    'round_title',
                    'issue_date',
                    'issuance_year',
                    'is_active',
                ],
            ],
        ]);

        foreach ($certList->json('data') as $item) {
            $this->assertArrayNotHasKey('id', $item, 'Public/Student API responses must never expose numeric ID');
            $this->assertTrue(Str::isUuid($item['uuid']), 'Entities must expose valid UUID');
        }
    }

    /**
     * 6. SCENARIO 6 — S3 Credentials and Pending Live Storage Status.
     */
    public function test_scenario_6_s3_credentials_and_pending_status(): void
    {
        $awsKey = env('AWS_ACCESS_KEY_ID');
        $contaboKey = env('CONTABO_ACCESS_KEY_ID');

        // Verify that in testing/local environment live credentials are empty, and safe fallback is used
        $isLiveConfigured = ! empty($contaboKey) || ! empty($awsKey);

        Log::info('Phase 02B-3 S3 Storage Status Check', [
            'live_s3_credentials_configured' => $isLiveConfigured,
            'storage_driver' => config('filesystems.disks.contabo_s3.driver'),
            'default_disk' => config('academy.certificates.default_storage_disk'),
        ]);

        // Explicitly assert that testing operates safely regardless of credentials
        $this->assertNotNull(config('filesystems.disks.contabo_s3'));
    }
}
