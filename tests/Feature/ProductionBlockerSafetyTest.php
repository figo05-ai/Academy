<?php

namespace Tests\Feature;

use App\Models\Certificate;
use App\Models\Course;
use App\Models\Round;
use App\Models\User;
use App\Services\PdfCertificateService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Config;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class ProductionBlockerSafetyTest extends TestCase
{
    use RefreshDatabase;

    public function test_qr_verification_uses_configured_public_https_frontend_url(): void
    {
        Storage::fake('contabo_s3');

        $user = User::factory()->create([
            'name' => 'Test Student',
            'official_english_name' => 'Test Student',
        ]);

        $admin = User::factory()->create([
            'is_admin' => true,
        ]);

        $course = Course::create(['title' => 'Landscape Detailing']);
        $round = Round::create([
            'course_id' => $course->id,
            'round_number' => 1,
            'title' => 'Round 1',
            'type' => 'online',
            'capacity' => 20,
            'status' => 'active',
            'is_project_required' => false,
            'start_date' => now(),
            'end_date' => now()->addMonth(),
            'created_by_admin_id' => $admin->id,
        ]);

        $cert = Certificate::create([
            'user_id' => $user->id,
            'course_id' => $course->id,
            'round_id' => $round->id,
            'certificate_number' => '2026-0099',
            'issue_date' => now(),
            'issuance_year' => 2026,
            'student_name_arabic' => 'طالب تجريبي',
            'student_name_english' => 'Test Student',
            'course_title' => 'Landscape Detailing',
            'is_active' => true,
        ]);

        // Configure custom public HTTPS frontend URL
        Config::set('academy.certificates.public_verify_base_url', 'https://academy.landscape.eg/certificates/verify');

        $pdfService = app(PdfCertificateService::class);
        $result = $pdfService->generateCertificatePdf($cert);

        $disk = Storage::disk('contabo_s3');
        $this->assertTrue($disk->exists($result['storage_path']));

        // Check CertificateResource
        $resource = new \App\Http\Resources\V1\CertificateResource($cert);
        $array = $resource->toArray(request());
        $this->assertSame("https://academy.landscape.eg/certificates/verify/{$cert->uuid}", $array['public_verification_url']);
    }

    public function test_production_fails_when_s3_credentials_missing(): void
    {
        // When in production environment without credentials, booted check throws RuntimeException
        $this->app->detectEnvironment(fn () => 'production');
        Config::set('filesystems.disks.contabo_s3.driver', 's3');
        Config::set('filesystems.disks.contabo_s3.key', '');
        Config::set('filesystems.disks.contabo_s3.secret', '');

        $this->expectException(\RuntimeException::class);
        $this->expectExceptionMessage('Production S3 configuration requires CONTABO_ACCESS_KEY_ID, CONTABO_SECRET_ACCESS_KEY, and CONTABO_ENDPOINT to be set.');

        $provider = new \App\Providers\AppServiceProvider($this->app);
        $provider->boot();
    }

    public function test_production_fails_when_local_storage_used_for_contabo_s3(): void
    {
        $this->app->detectEnvironment(fn () => 'production');
        Config::set('filesystems.disks.contabo_s3.driver', 'local');

        $this->expectException(\RuntimeException::class);
        $this->expectExceptionMessage('Production environment does not allow local storage fallback for contabo_s3. Set CONTABO_STORAGE_DRIVER=s3.');

        $provider = new \App\Providers\AppServiceProvider($this->app);
        $provider->boot();
    }
}
