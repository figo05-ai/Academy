<?php

namespace Tests\Feature;

use App\Models\AutocadLicense;
use App\Models\SketchupLicense;
use App\Models\MaxtreeLicense;
use App\Models\Tool;
use App\Models\ToolVersion;
use App\Models\User;
use App\Services\Tools\ActivationProviderRegistry;
use App\Services\Tools\LegacyToolImporter;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class ToolsCmsTest extends TestCase
{
    use RefreshDatabase;

    private User $supervisor;
    private User $courseAdmin;
    private User $student;

    protected function setUp(): void
    {
        parent::setUp();

        $this->supervisor = User::factory()->create(['is_admin' => true, 'is_supervisor' => true, 'is_active' => true]);
        $this->courseAdmin = User::factory()->create(['is_admin' => true, 'is_supervisor' => false, 'is_active' => true]);
        $this->student = User::factory()->create(['is_admin' => false, 'is_active' => true]);
    }

    private function toolPayload(array $overrides = []): array
    {
        return array_replace_recursive([
            'slug' => 'new-tool',
            'name_ar' => 'أداة جديدة',
            'name_en' => 'New Tool',
            'category' => 'CAD',
            'badge' => 'Test badge',
            'short_description_ar' => 'وصف مختصر',
            'short_description_en' => 'Short description',
            'description_ar' => 'وصف تفصيلي',
            'description_en' => 'Detailed description',
            'instructions_ar' => 'تعليمات',
            'instructions_en' => 'Instructions',
            'icon_bg' => 'rgba(21,74,48,.1)',
            'icon_color' => '#154a30',
            'status' => 'draft',
            'display_order' => 4,
            'is_download_public' => '1',
            'is_visible' => '1',
            'seo_title' => 'SEO title',
            'seo_description' => 'SEO description',
            'specifications' => [
                ['label_ar' => 'نظام التشغيل', 'value_ar' => 'Windows', 'direction' => 'ltr', 'display_order' => 0, 'is_visible' => '1'],
            ],
            'features' => [
                ['title_ar' => 'ميزة أساسية', 'description_ar' => 'وصف الميزة', 'display_order' => 0, 'is_visible' => '1'],
            ],
            'installation_steps' => [
                ['title_ar' => 'الخطوة الأولى', 'instructions_ar' => 'نفّذ الخطوة', 'display_order' => 0, 'is_visible' => '1'],
            ],
            'faqs' => [
                ['question_ar' => 'هل تعمل؟', 'answer_ar' => 'نعم', 'display_order' => 0, 'is_visible' => '1'],
            ],
            'activation' => [
                'activation_enabled' => '1',
                'provider' => 'none',
            ],
        ], $overrides);
    }

    private function createTool(User $actor, array $overrides = []): Tool
    {
        $this->actingAs($actor)->postJson('/api/v1/admin/tools', $this->toolPayload($overrides))
            ->assertCreated();

        return Tool::where('slug', $overrides['slug'] ?? 'new-tool')->firstOrFail();
    }

    public function test_supervisor_can_create_a_tool_with_all_content_sections(): void
    {
        $tool = $this->createTool($this->supervisor);

        $this->assertDatabaseHas('tools', ['slug' => 'new-tool', 'status' => 'draft']);
        $this->assertDatabaseHas('tool_specifications', ['tool_id' => $tool->id, 'value_ar' => 'Windows']);
        $this->assertDatabaseHas('tool_features', ['tool_id' => $tool->id, 'title_ar' => 'ميزة أساسية']);
        $this->assertDatabaseHas('tool_installation_steps', ['tool_id' => $tool->id, 'title_ar' => 'الخطوة الأولى']);
        $this->assertDatabaseHas('tool_faqs', ['tool_id' => $tool->id, 'question_ar' => 'هل تعمل؟']);
        $this->assertDatabaseHas('audit_logs', ['action' => 'tool_created', 'entity_type' => 'Tool']);
    }

    public function test_duplicate_slug_is_rejected(): void
    {
        $this->createTool($this->supervisor);

        $this->actingAs($this->supervisor)
            ->postJson('/api/v1/admin/tools', $this->toolPayload())
            ->assertStatus(422)
            ->assertJsonValidationErrors('slug');
    }

    public function test_course_admin_and_student_cannot_create_tools(): void
    {
        $this->actingAs($this->courseAdmin)->postJson('/api/v1/admin/tools', $this->toolPayload())->assertForbidden();
        $this->actingAs($this->student)->postJson('/api/v1/admin/tools', $this->toolPayload())->assertForbidden();
    }

    public function test_tool_update_replaces_ordered_content_and_records_history(): void
    {
        $tool = $this->createTool($this->supervisor);
        $payload = $this->toolPayload(['name_ar' => 'اسم محدث', 'features' => [
            ['title_ar' => 'ميزة أولى', 'display_order' => 1, 'is_visible' => '1'],
            ['title_ar' => 'ميزة ثانية', 'display_order' => 0, 'is_visible' => '1'],
        ]]);

        $this->actingAs($this->supervisor)->putJson("/api/v1/admin/tools/{$tool->uuid}", $payload)->assertOk();

        $this->assertDatabaseHas('tools', ['id' => $tool->id, 'name_ar' => 'اسم محدث']);
        $this->assertSame(['ميزة ثانية', 'ميزة أولى'], $tool->fresh()->features()->orderBy('display_order')->pluck('title_ar')->all());
        $this->assertDatabaseHas('audit_logs', ['action' => 'tool_updated', 'entity_id' => $tool->id]);
    }

    public function test_publish_unpublish_archive_restore_and_public_visibility(): void
    {
        $tool = $this->createTool($this->supervisor);

        $this->getJson('/api/v1/tools')->assertOk()->assertJsonCount(0, 'tools');
        $this->actingAs($this->supervisor)->postJson("/api/v1/admin/tools/{$tool->uuid}/publish")->assertOk();
        $this->getJson('/api/v1/tools')->assertOk()->assertJsonPath('tools.0.slug', 'new-tool');
        $this->getJson('/api/v1/tools/new-tool')->assertOk()->assertJsonPath('tool.slug', 'new-tool');

        $this->actingAs($this->supervisor)->postJson("/api/v1/admin/tools/{$tool->uuid}/unpublish")->assertOk();
        $this->getJson('/api/v1/tools/new-tool')->assertNotFound();
        $this->actingAs($this->supervisor)->postJson("/api/v1/admin/tools/{$tool->uuid}/publish")->assertOk();
        $this->actingAs($this->supervisor)->postJson("/api/v1/admin/tools/{$tool->uuid}/archive")->assertOk();
        $this->getJson('/api/v1/tools/new-tool')->assertNotFound();
        $this->actingAs($this->supervisor)->postJson("/api/v1/admin/tools/{$tool->uuid}/restore")->assertOk();
        $this->assertSame('draft', $tool->fresh()->status);
    }

    public function test_draft_tool_preview_route_is_not_publicly_accessible(): void
    {
        $tool = $this->createTool($this->supervisor);

        $this->getJson("/api/v1/tools/{$tool->slug}/preview")->assertNotFound();
    }

    public function test_version_upload_calculates_hash_and_rejects_unsafe_file_types(): void
    {
        Storage::fake('local');
        Storage::fake('public');
        $tool = $this->createTool($this->supervisor);

        $file = UploadedFile::fake()->create('installer.exe', 100, 'application/vnd.microsoft.portable-executable');
        $this->actingAs($this->supervisor)->post("/api/v1/admin/tools/{$tool->uuid}/versions", [
            'version_number' => 'v1.0.0',
            'installer_filename' => 'installer.exe',
            'status' => 'published',
            'is_current' => '1',
            'installer' => $file,
        ], ['Accept' => 'application/json'])->assertCreated();

        $version = ToolVersion::where('tool_id', $tool->id)->firstOrFail();
        $this->assertSame(64, strlen($version->checksum_sha256));
        $this->assertTrue($version->is_current);
        Storage::disk('local')->assertExists($version->installer_path);

        $bad = UploadedFile::fake()->create('script.php', 1, 'text/x-php');
        $this->actingAs($this->supervisor)->post("/api/v1/admin/tools/{$tool->uuid}/versions", [
            'version_number' => 'v1.0.1',
            'installer_filename' => 'script.php',
            'status' => 'published',
            'installer' => $bad,
        ], ['Accept' => 'application/json'])->assertStatus(422)->assertJsonValidationErrors('installer');
    }

    public function test_unauthorized_users_cannot_upload_versions(): void
    {
        $tool = $this->createTool($this->supervisor);
        $file = UploadedFile::fake()->create('installer.exe', 100, 'application/vnd.microsoft.portable-executable');
        $this->actingAs($this->student)->post("/api/v1/admin/tools/{$tool->uuid}/versions", [
            'version_number' => 'v1.0.0', 'installer_filename' => 'installer.exe', 'status' => 'published', 'installer' => $file,
        ], ['Accept' => 'application/json'])->assertForbidden();
    }

    public function test_public_download_records_activity_and_only_serves_published_versions(): void
    {
        Storage::fake('local');
        Storage::fake('public');
        $tool = $this->createTool($this->supervisor, ['status' => 'published']);
        $file = UploadedFile::fake()->create('installer.exe', 40, 'application/vnd.microsoft.portable-executable');
        $this->actingAs($this->supervisor)->post("/api/v1/admin/tools/{$tool->uuid}/versions", [
            'version_number' => 'v1.0.0', 'installer_filename' => 'installer.exe', 'status' => 'published', 'is_current' => '1', 'installer' => $file,
        ], ['Accept' => 'application/json'])->assertCreated();
        $version = ToolVersion::firstOrFail();

        $this->get("/api/v1/tools/new-tool/versions/{$version->uuid}/download")->assertOk();
        $this->assertDatabaseHas('tool_download_events', ['tool_id' => $tool->id, 'tool_version_id' => $version->id]);

        $this->actingAs($this->supervisor)->postJson("/api/v1/admin/tools/{$tool->uuid}/unpublish")->assertOk();
        $this->get("/api/v1/tools/new-tool/versions/{$version->uuid}/download")->assertNotFound();
    }

    public function test_activation_provider_association_and_capabilities(): void
    {
        $registry = app(ActivationProviderRegistry::class);
        $this->assertSame(['device_pairing', 'admin_approval', 'admin_activation', 'license_expiration', 'device_revocation', 'activation_history'], $registry->get('autocad')->capabilities());
        $this->assertNotContains('device_revocation', $registry->get('maxtree')->capabilities());

        $tool = $this->createTool($this->supervisor, [
            'slug' => 'cad-tool',
            'activation' => ['activation_enabled' => '1', 'provider' => 'autocad', 'supports_expiration' => '1'],
        ]);
        $config = $tool->activationConfig;
        $this->assertSame('autocad', $config->provider);
        $this->assertTrue($config->activation_enabled);
    }

    public function test_existing_autocad_license_can_be_managed_from_tool_activation_dashboard(): void
    {
        $tool = $this->createTool($this->supervisor, ['slug' => 'autocad', 'activation' => ['activation_enabled' => '1', 'provider' => 'autocad', 'supports_expiration' => '1']]);
        AutocadLicense::create(['user_id' => $this->student->id, 'is_active' => true]);

        $this->actingAs($this->supervisor)->putJson("/api/v1/admin/tools/{$tool->uuid}/activation/users/{$this->student->uuid}/license", [
            'is_active' => false,
        ])->assertOk();

        $this->assertFalse($this->student->fresh()->autocadLicense->is_active);
        $this->assertDatabaseHas('tool_activation_events', ['tool_id' => $tool->id, 'action' => 'license_updated']);
    }

    public function test_existing_sketchup_and_maxtree_licenses_remain_independent(): void
    {
        $sketchup = $this->createTool($this->supervisor, ['slug' => 'sketchup', 'activation' => ['activation_enabled' => '1', 'provider' => 'sketchup', 'supports_expiration' => '1']]);
        $maxtree = $this->createTool($this->supervisor, ['slug' => 'maxtree', 'activation' => ['activation_enabled' => '1', 'provider' => 'maxtree', 'supports_expiration' => '1']]);
        SketchupLicense::create(['user_id' => $this->student->id, 'is_active' => true]);
        MaxtreeLicense::create(['user_id' => $this->student->id, 'is_active' => true]);

        $this->actingAs($this->supervisor)->putJson("/api/v1/admin/tools/{$sketchup->uuid}/activation/users/{$this->student->uuid}/license", ['is_active' => false])->assertOk();
        $this->assertFalse($this->student->fresh()->sketchupLicense->is_active);
        $this->assertTrue($this->student->fresh()->maxtreeLicense->is_active);

        $this->actingAs($this->supervisor)->putJson("/api/v1/admin/tools/{$maxtree->uuid}/activation/users/{$this->student->uuid}/license", ['is_active' => false])->assertOk();
        $this->assertFalse($this->student->fresh()->maxtreeLicense->is_active);
    }

    public function test_device_revocation_uses_real_provider_table(): void
    {
        $tool = $this->createTool($this->supervisor, ['slug' => 'autocad', 'activation' => ['activation_enabled' => '1', 'provider' => 'autocad', 'supports_device_revocation' => '1']]);
        $deviceHash = hash('sha256', str_repeat('a', 64));
        $id = \DB::table('autocad_device_requests')->insertGetId([
            'device_hash' => $deviceHash,
            'code_hash' => hash('sha256', 'ABCDEF1234'),
            'challenge' => str_repeat('b', 64),
            'user_id' => $this->student->id,
            'remember' => false,
            'expires_at' => now()->addMinutes(5),
            'created_at' => now(),
            'updated_at' => now(),
        ]);
        $this->student->createToken('autocad-plugin-token:' . $deviceHash, ['autocad:access'], now()->addDay());

        $this->actingAs($this->supervisor)->postJson("/api/v1/admin/tools/{$tool->uuid}/activation/devices/{$id}/revoke")->assertOk();
        $this->assertNotNull(\DB::table('autocad_device_requests')->where('id', $id)->value('consumed_at'));
        $this->assertDatabaseCount('personal_access_tokens', 0);
        $this->assertDatabaseHas('audit_logs', ['action' => 'tool_device_revoked']);
    }

    public function test_course_admin_cannot_read_global_license_details_or_activate(): void
    {
        $tool = $this->createTool($this->supervisor, ['slug' => 'autocad', 'activation' => ['activation_enabled' => '1', 'provider' => 'autocad']]);
        AutocadLicense::create(['user_id' => $this->student->id, 'is_active' => true]);

        $this->actingAs($this->courseAdmin)->getJson("/api/v1/admin/tools/{$tool->uuid}/activation")->assertForbidden();
        $this->actingAs($this->courseAdmin)->putJson("/api/v1/admin/tools/{$tool->uuid}/activation/users/{$this->student->uuid}/license", ['is_active' => false])->assertForbidden();
        $this->assertTrue($this->student->fresh()->autocadLicense->is_active);
    }

    public function test_tool_media_upload_link_and_admin_detail(): void
    {
        Storage::fake('public');
        $tool = $this->createTool($this->supervisor);

        $image = UploadedFile::fake()->create('screen.png', 120, 'image/png');
        $this->actingAs($this->supervisor)->post("/api/v1/admin/tools/{$tool->uuid}/media", [
            'type' => 'image',
            'title' => 'واجهة الأداة',
            'file' => $image,
            'is_visible' => '1',
            'display_order' => '0',
        ], ['Accept' => 'application/json'])->assertCreated();

        $video = UploadedFile::fake()->create('demo.mp4', 200, 'video/mp4');
        $this->actingAs($this->supervisor)->post("/api/v1/admin/tools/{$tool->uuid}/media", [
            'type' => 'video',
            'title' => 'فيديو الشرح',
            'file' => $video,
            'is_visible' => '1',
            'display_order' => '1',
        ], ['Accept' => 'application/json'])->assertCreated();

        $this->actingAs($this->supervisor)->postJson("/api/v1/admin/tools/{$tool->uuid}/media", [
            'type' => 'link',
            'title' => 'رابط خارجي',
            'url' => 'https://example.com/tool-guide',
            'is_visible' => '1',
            'display_order' => '2',
        ])->assertCreated();

        $response = $this->actingAs($this->supervisor)->getJson("/api/v1/admin/tools/{$tool->uuid}");
        $response->assertOk()->assertJsonCount(3, 'tool.media');
        $this->assertSame('image', $response->json('tool.media.0.type'));
        $this->assertSame('video', $response->json('tool.media.1.type'));
        $this->assertSame('https://example.com/tool-guide', $response->json('tool.media.2.url'));
    }

    public function test_legacy_importer_is_idempotent_and_preserves_existing_slugs(): void
    {
        $first = app(LegacyToolImporter::class)->import();
        $second = app(LegacyToolImporter::class)->import();

        $this->assertCount(3, $first);
        $this->assertSame(['autocad', 'sketchup', 'maxtree'], Tool::orderBy('display_order')->pluck('slug')->all());
        $this->assertSame('preserved', $second[0]['status']);
        $this->assertSame(3, Tool::count());
    }

    public function test_idor_protection_blocks_foreign_version_access(): void
    {
        $a = $this->createTool($this->supervisor, ['slug' => 'tool-a']);
        $b = $this->createTool($this->supervisor, ['slug' => 'tool-b']);
        Storage::fake('local');
        $file = UploadedFile::fake()->create('installer.exe', 40, 'application/vnd.microsoft.portable-executable');
        $this->actingAs($this->supervisor)->post("/api/v1/admin/tools/{$a->uuid}/versions", [
            'version_number' => 'v1', 'installer_filename' => 'installer.exe', 'status' => 'published', 'installer' => $file,
        ], ['Accept' => 'application/json'])->assertCreated();
        $version = ToolVersion::firstOrFail();

        $this->actingAs($this->supervisor)->putJson("/api/v1/admin/tools/{$b->uuid}/versions/{$version->uuid}", [
            'version_number' => 'v2', 'installer_filename' => 'other.exe', 'status' => 'published',
        ])->assertNotFound();
    }

    public function test_old_version_without_download_history_is_deleted_with_its_file(): void
    {
        Storage::fake('local');
        $tool = $this->createTool($this->supervisor);

        $firstFile = UploadedFile::fake()->create('installer-1.exe', 100, 'application/vnd.microsoft.portable-executable');
        $this->actingAs($this->supervisor)->post("/api/v1/admin/tools/{$tool->uuid}/versions", [
            'version_number' => 'v1.0.0',
            'installer_filename' => 'installer-1.exe',
            'status' => 'published',
            'is_current' => '1',
            'installer' => $firstFile,
        ], ['Accept' => 'application/json'])->assertCreated();
        $first = ToolVersion::where('version_number', 'v1.0.0')->firstOrFail();
        $firstPath = $first->installer_path;

        $secondFile = UploadedFile::fake()->create('installer-2.exe', 100, 'application/vnd.microsoft.portable-executable');
        $this->actingAs($this->supervisor)->post("/api/v1/admin/tools/{$tool->uuid}/versions", [
            'version_number' => 'v2.0.0',
            'installer_filename' => 'installer-2.exe',
            'status' => 'published',
            'is_current' => '1',
            'installer' => $secondFile,
        ], ['Accept' => 'application/json'])->assertCreated();
        $second = ToolVersion::where('version_number', 'v2.0.0')->firstOrFail();

        $this->actingAs($this->supervisor)
            ->deleteJson("/api/v1/admin/tools/{$tool->uuid}/versions/{$second->uuid}")
            ->assertStatus(422);

        $this->actingAs($this->supervisor)
            ->deleteJson("/api/v1/admin/tools/{$tool->uuid}/versions/{$first->uuid}")
            ->assertOk()
            ->assertJsonPath('archived_for_history', false);

        $this->assertDatabaseMissing('tool_versions', ['id' => $first->id]);
        Storage::disk('local')->assertMissing($firstPath);
        $this->assertDatabaseHas('audit_logs', ['action' => 'tool_version_deleted']);
    }

    public function test_old_version_with_download_history_is_hidden_and_file_removed_but_log_preserved(): void
    {
        Storage::fake('local');
        $tool = $this->createTool($this->supervisor);

        $firstFile = UploadedFile::fake()->create('installer-1.exe', 100, 'application/vnd.microsoft.portable-executable');
        $this->actingAs($this->supervisor)->post("/api/v1/admin/tools/{$tool->uuid}/versions", [
            'version_number' => 'v1.0.0',
            'installer_filename' => 'installer-1.exe',
            'status' => 'published',
            'is_current' => '1',
            'installer' => $firstFile,
        ], ['Accept' => 'application/json'])->assertCreated();
        $first = ToolVersion::where('version_number', 'v1.0.0')->firstOrFail();
        $firstPath = $first->installer_path;

        $secondFile = UploadedFile::fake()->create('installer-2.exe', 100, 'application/vnd.microsoft.portable-executable');
        $this->actingAs($this->supervisor)->post("/api/v1/admin/tools/{$tool->uuid}/versions", [
            'version_number' => 'v2.0.0',
            'installer_filename' => 'installer-2.exe',
            'status' => 'published',
            'is_current' => '1',
            'installer' => $secondFile,
        ], ['Accept' => 'application/json'])->assertCreated();

        \App\Models\ToolDownloadEvent::create([
            'tool_id' => $tool->id,
            'tool_version_id' => $first->id,
            'created_at' => now(),
        ]);

        $this->actingAs($this->supervisor)
            ->deleteJson("/api/v1/admin/tools/{$tool->uuid}/versions/{$first->uuid}")
            ->assertOk()
            ->assertJsonPath('archived_for_history', true);

        $first->refresh();
        $this->assertSame('archived', $first->status);
        $this->assertNull($first->installer_path);
        $this->assertFalse($first->is_download_available);
        $this->assertFalse($first->is_current);
        $this->assertDatabaseHas('tool_download_events', ['tool_version_id' => $first->id]);
        Storage::disk('local')->assertMissing($firstPath);
        $this->assertDatabaseHas('audit_logs', ['action' => 'tool_version_archived']);
    }
}
