<?php

namespace Tests\Feature;

use App\Models\AutocadLicense;
use App\Models\SketchupLicense;
use App\Models\User;
use App\Services\Routing\LegacyRedirectService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Tests\TestCase;

class Phase04B1BladeEliminationTest extends TestCase
{
    use RefreshDatabase;

    private User $activeStudent;
    private User $inactiveStudent;

    protected function setUp(): void
    {
        parent::setUp();

        $this->activeStudent = User::factory()->create([
            'name' => 'طالب نشط',
            'email' => 'active@example.com',
            'is_active' => true,
            'is_admin' => false,
        ]);

        $this->inactiveStudent = User::factory()->create([
            'name' => 'طالب معطل',
            'email' => 'inactive@example.com',
            'is_active' => false,
            'is_admin' => false,
        ]);
    }

    private function createAutocadPair(): array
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
            'expires_at' => now()->addMinutes(10),
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        return ['device_code' => $device, 'user_code' => $code, 'verifier' => $verifier];
    }

    private function createSketchupPair(): array
    {
        $device = bin2hex(random_bytes(32));
        $code = strtoupper(bin2hex(random_bytes(5)));
        $verifier = bin2hex(random_bytes(32));
        $challenge = hash('sha256', $verifier);

        DB::table('sketchup_device_requests')->insert([
            'device_hash' => hash('sha256', $device),
            'code_hash' => hash('sha256', $code),
            'challenge' => $challenge,
            'remember' => true,
            'expires_at' => now()->addMinutes(10),
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        return ['device_code' => $device, 'user_code' => $code, 'verifier' => $verifier];
    }

    public function test_autocad_device_code_verify_endpoint_works(): void
    {
        $pair = $this->createAutocadPair();

        // Valid code returns 200 with code and user info
        $res = $this->actingAs($this->activeStudent)
            ->getJson("/api/v1/autocad/auth/device-code/verify?code={$pair['user_code']}");

        $res->assertOk()
            ->assertJson([
                'status' => 'success',
                'valid' => true,
                'code' => $pair['user_code'],
                'user' => [
                    'name' => $this->activeStudent->name,
                    'email' => $this->activeStudent->email,
                ],
            ]);

        // Non-existent or invalid code returns 410
        $this->actingAs($this->activeStudent)
            ->getJson('/api/v1/autocad/auth/device-code/verify?code=0000000000')
            ->assertStatus(410);
    }

    public function test_autocad_device_approval_and_exchange(): void
    {
        $pair = $this->createAutocadPair();
        AutocadLicense::create(['user_id' => $this->activeStudent->id, 'is_active' => true]);

        // Approve via API
        $approveRes = $this->actingAs($this->activeStudent)
            ->postJson('/api/v1/autocad/auth/approve', ['code' => $pair['user_code']]);

        $approveRes->assertOk()
            ->assertJson([
                'status' => 'success',
                'message' => 'تمت الموافقة',
            ]);

        // Single use: second approval attempt returns 410
        $this->actingAs($this->activeStudent)
            ->postJson('/api/v1/autocad/auth/approve', ['code' => $pair['user_code']])
            ->assertStatus(410);

        // Inactive user blocked from approving
        $pair2 = $this->createAutocadPair();
        $this->actingAs($this->inactiveStudent)
            ->postJson('/api/v1/autocad/auth/approve', ['code' => $pair2['user_code']])
            ->assertStatus(403);
    }

    public function test_autocad_device_rejection_invalidates_request(): void
    {
        $pair = $this->createAutocadPair();

        $rejectRes = $this->actingAs($this->activeStudent)
            ->postJson('/api/v1/autocad/auth/reject', ['code' => $pair['user_code']]);

        $rejectRes->assertOk()
            ->assertJson(['status' => 'success']);

        // Plugin polling exchange fails immediately with DEVICE_EXPIRED
        $exchangeRes = $this->postJson('https://localhost/api/v1/autocad/auth/exchange', [
            'device_code' => $pair['device_code'],
            'verifier' => $pair['verifier'],
        ]);

        $exchangeRes->assertStatus(400)
            ->assertJson(['error_code' => 'DEVICE_EXPIRED']);
    }

    public function test_autocad_web_routes_redirect_to_nextjs(): void
    {
        $pair = $this->createAutocadPair();

        // Browser GET /autocad/authorize?code=... redirects to Next.js
        $response = $this->actingAs($this->activeStudent)
            ->get("/autocad/authorize?code={$pair['user_code']}");

        $response->assertRedirect(LegacyRedirectService::frontendUrl('autocad/authorize', ['code' => $pair['user_code']]));

        // Browser GET /autocad/approved redirects to Next.js
        $approvedResponse = $this->actingAs($this->activeStudent)
            ->get('/autocad/approved');

        $approvedResponse->assertRedirect(LegacyRedirectService::frontendUrl('autocad/approved'));
    }

    public function test_sketchup_device_code_verify_endpoint_works(): void
    {
        $pair = $this->createSketchupPair();

        $res = $this->actingAs($this->activeStudent)
            ->getJson("/api/v1/sketchup/auth/device-code/verify?code={$pair['user_code']}");

        $res->assertOk()
            ->assertJson([
                'status' => 'success',
                'valid' => true,
                'code' => $pair['user_code'],
            ]);

        $this->actingAs($this->activeStudent)
            ->getJson('/api/v1/sketchup/auth/device-code/verify?code=FFFFFFFFFF')
            ->assertStatus(410);
    }

    public function test_sketchup_device_approval_and_exchange(): void
    {
        $pair = $this->createSketchupPair();

        $approveRes = $this->actingAs($this->activeStudent)
            ->postJson('/api/v1/sketchup/auth/approve', ['code' => $pair['user_code']]);

        $approveRes->assertOk()
            ->assertJson([
                'status' => 'success',
                'message' => 'تمت الموافقة',
            ]);

        // Exchange succeeds and issues Sanctum token
        $exchangeRes = $this->postJson('https://localhost/api/v1/sketchup/auth/exchange', [
            'device_code' => $pair['device_code'],
            'verifier' => $pair['verifier'],
        ]);

        $exchangeRes->assertOk()
            ->assertJsonStructure(['token', 'expires_at']);

        // Inactive user blocked from approving
        $pair2 = $this->createSketchupPair();
        $this->actingAs($this->inactiveStudent)
            ->postJson('/api/v1/sketchup/auth/approve', ['code' => $pair2['user_code']])
            ->assertStatus(403);
    }

    public function test_sketchup_device_rejection_invalidates_request(): void
    {
        $pair = $this->createSketchupPair();

        $rejectRes = $this->actingAs($this->activeStudent)
            ->postJson('/api/v1/sketchup/auth/reject', ['code' => $pair['user_code']]);

        $rejectRes->assertOk()
            ->assertJson(['status' => 'success']);

        // Plugin polling exchange fails immediately with DEVICE_EXPIRED
        $exchangeRes = $this->postJson('https://localhost/api/v1/sketchup/auth/exchange', [
            'device_code' => $pair['device_code'],
            'verifier' => $pair['verifier'],
        ]);

        $exchangeRes->assertStatus(400)
            ->assertJson(['error_code' => 'DEVICE_EXPIRED']);
    }

    public function test_sketchup_web_routes_redirect_to_nextjs(): void
    {
        $pair = $this->createSketchupPair();

        // Browser GET /sketchup/authorize?code=... redirects to Next.js
        $response = $this->actingAs($this->activeStudent)
            ->get("https://localhost/sketchup/authorize?code={$pair['user_code']}");

        $response->assertRedirect(LegacyRedirectService::frontendUrl('sketchup/authorize', ['code' => $pair['user_code']]));

        // Browser GET /sketchup/approved redirects to Next.js
        $approvedResponse = $this->actingAs($this->activeStudent)
            ->get('/sketchup/approved');

        $approvedResponse->assertRedirect(LegacyRedirectService::frontendUrl('sketchup/approved'));
    }

    public function test_fallback_routes_handle_errors_without_blade(): void
    {
        // Web request to unknown route redirects to Next.js 404
        $webRes = $this->get('/non-existent-route-for-testing-404');
        $webRes->assertRedirect(LegacyRedirectService::frontendUrl('404'));

        // API / JSON request to unknown route returns JSON 404
        $apiRes = $this->getJson('/api/v1/non-existent-endpoint');
        $apiRes->assertStatus(404)
            ->assertJson([
                'status' => 'error',
                'message' => 'المسار المطلوب غير موجود.',
            ]);
    }

    public function test_no_blade_views_remain_in_views_directory(): void
    {
        $viewFiles = glob(resource_path('views/**/*.blade.php'));
        $flatViewFiles = glob(resource_path('views/*.blade.php'));
        $allBlade = array_merge($viewFiles ?: [], $flatViewFiles ?: []);

        $this->assertEmpty($allBlade, 'All browser-facing Blade templates must be eliminated.');
    }
}
