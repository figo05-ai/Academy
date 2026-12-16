<?php

namespace Tests\Feature;

use App\Models\Course;
use App\Models\User;
use App\Services\UserServices\AuthService;
use App\Services\UserServices\UserService;
use Illuminate\Auth\Access\AuthorizationException;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Laravel\Sanctum\PersonalAccessToken;
use Tests\TestCase;

class SecurityHardeningPrivilegeTest extends TestCase
{
    use RefreshDatabase;

    private function supervisor(array $overrides = []): User
    {
        return User::factory()->create(array_merge([
            'name' => 'Global Supervisor',
            'email' => 'supervisor@security.test',
            'is_admin' => true,
            'is_supervisor' => true,
            'can_manage_tools' => true,
            'is_active' => true,
        ], $overrides));
    }

    private function student(array $overrides = []): User
    {
        return User::factory()->create(array_merge([
            'name' => 'Regular Student',
            'email' => 'student@security.test',
            'password' => Hash::make('StudentPass123!'),
            'is_admin' => false,
            'is_supervisor' => false,
            'can_manage_tools' => false,
            'is_active' => true,
        ], $overrides));
    }

    public function test_registration_payload_cannot_mass_assign_admin_or_status_fields(): void
    {
        $response = $this->postJson('/api/v1/auth/register', [
            'name' => 'Mass Assignment Attempt',
            'email' => 'mass-assignment@security.test',
            'password' => 'StrongPass123!',
            'password_confirmation' => 'StrongPass123!',
            'is_admin' => true,
            'is_supervisor' => true,
            'can_manage_tools' => true,
            'is_active' => false,
            'role' => 'supervisor',
            'roles' => ['supervisor'],
        ]);

        $response->assertCreated()
            ->assertJsonPath('user.is_admin', false)
            ->assertJsonPath('user.is_supervisor', false);

        $user = User::where('email', 'mass-assignment@security.test')->firstOrFail();
        $this->assertFalse((bool) $user->is_admin);
        $this->assertFalse((bool) $user->is_supervisor);
        $this->assertFalse((bool) $user->can_manage_tools);
        $this->assertTrue((bool) $user->is_active);
        $this->assertTrue($user->hasRole(User::ROLE_STUDENT));
        $this->assertFalse($user->hasRole([User::ROLE_SUPERVISOR, User::ROLE_COURSE_ADMIN]));
    }

    public function test_profile_update_cannot_mass_assign_privilege_fields(): void
    {
        $student = $this->student();

        $this->actingAs($student, 'sanctum')
            ->putJson('/api/v1/auth/profile', [
                'name' => 'Updated Name',
                'is_admin' => true,
                'is_supervisor' => true,
                'can_manage_tools' => true,
                'is_active' => false,
            ])
            ->assertOk()
            ->assertJsonPath('user.is_admin', false)
            ->assertJsonPath('user.is_supervisor', false);

        $student->refresh();
        $this->assertSame('Updated Name', $student->name);
        $this->assertFalse((bool) $student->is_admin);
        $this->assertFalse((bool) $student->is_supervisor);
        $this->assertFalse((bool) $student->can_manage_tools);
        $this->assertTrue((bool) $student->is_active);
        $this->assertTrue($student->hasRole(User::ROLE_STUDENT));
    }

    public function test_privilege_and_status_columns_are_not_mass_assignable_on_user_model(): void
    {
        $user = new User();
        $user->fill([
            'name' => 'Model Fill',
            'email' => 'model-fill@security.test',
            'is_admin' => true,
            'is_supervisor' => true,
            'can_manage_tools' => true,
            'is_active' => true,
            'is_english_name_locked' => true,
        ]);

        $attributes = $user->getAttributes();
        $this->assertArrayNotHasKey('is_admin', $attributes);
        $this->assertArrayNotHasKey('is_supervisor', $attributes);
        $this->assertArrayNotHasKey('can_manage_tools', $attributes);
        $this->assertArrayNotHasKey('is_active', $attributes);
        $this->assertArrayNotHasKey('is_english_name_locked', $attributes);
        $this->assertFalse((bool) $user->is_admin);
    }

    public function test_direct_model_create_and_update_ignore_privilege_fields(): void
    {
        $created = User::create([
            'name' => 'Direct Model User',
            'email' => 'direct-model@security.test',
            'password' => Hash::make('StrongPass123!'),
            'is_admin' => true,
            'is_supervisor' => true,
            'can_manage_tools' => true,
            'is_active' => true,
        ]);

        $created->refresh();
        $this->assertFalse((bool) $created->is_admin);
        $this->assertFalse((bool) $created->is_supervisor);
        $this->assertFalse((bool) $created->can_manage_tools);
        $this->assertTrue($created->hasRole(User::ROLE_STUDENT));

        $created->forceFill(['is_active' => true])->save();
        $created->update([
            'is_admin' => true,
            'is_supervisor' => true,
            'can_manage_tools' => true,
            'is_active' => false,
        ]);

        $created->refresh();
        $this->assertFalse((bool) $created->is_admin);
        $this->assertFalse((bool) $created->is_supervisor);
        $this->assertFalse((bool) $created->can_manage_tools);
        $this->assertTrue((bool) $created->is_active);
        $this->assertTrue($created->hasRole(User::ROLE_STUDENT));
    }

    public function test_legacy_fillable_surface_reproduces_mass_assignment_while_patched_model_blocks_it(): void
    {
        $legacyVulnerableUser = new class extends User
        {
            protected $table = 'users';

            protected $fillable = [
                'name',
                'email',
                'password',
                'is_admin',
                'is_supervisor',
                'can_manage_tools',
                'is_active',
            ];

            protected static function booted(): void
            {
                // Isolate this fixture from the patched role-sync observer.
            }
        };

        $legacy = $legacyVulnerableUser->newQuery()->create([
            'name' => 'Legacy Vulnerable Surface',
            'email' => 'legacy-surface-vuln@security.test',
            'password' => Hash::make('StrongPass123!'),
            'is_admin' => true,
            'is_supervisor' => true,
            'can_manage_tools' => true,
            'is_active' => true,
        ]);

        $this->assertTrue((bool) $legacy->fresh()->is_admin);
        $this->assertTrue((bool) $legacy->fresh()->is_supervisor);

        $patched = User::create([
            'name' => 'Patched Surface',
            'email' => 'legacy-surface-patched@security.test',
            'password' => Hash::make('StrongPass123!'),
            'is_admin' => true,
            'is_supervisor' => true,
            'can_manage_tools' => true,
            'is_active' => true,
        ]);

        $this->assertFalse((bool) $patched->fresh()->is_admin);
        $this->assertFalse((bool) $patched->fresh()->is_supervisor);
        $this->assertFalse((bool) $patched->fresh()->can_manage_tools);
    }

    public function test_spatie_role_tampering_alone_cannot_grant_legacy_admin_authorization(): void
    {
        $student = $this->student(['email' => 'spatie-tamper@security.test']);

        // Simulate a stray direct Spatie assignment without changing the
        // authoritative legacy columns.
        $student->assignRole(User::ROLE_SUPERVISOR);
        $student->refresh();

        $this->assertTrue($student->hasRole(User::ROLE_SUPERVISOR));
        $this->assertFalse($student->isSupervisor());
        $this->assertFalse($student->canManageTools());
        $this->assertFalse($student->can(User::PERMISSION_MANAGE_USERS));

        $this->actingAs($student, 'sanctum')
            ->getJson('/api/v1/admin/users')
            ->assertForbidden();
    }

    public function test_role_mirror_mapping_stays_consistent_for_all_legacy_role_states(): void
    {
        $courseAdmin = User::factory()->create([
            'email' => 'mirror-course-admin@security.test',
            'is_admin' => true,
            'is_supervisor' => false,
            'can_manage_tools' => false,
            'is_active' => true,
        ]);
        $this->assertTrue($courseAdmin->hasRole(User::ROLE_COURSE_ADMIN));
        $this->assertFalse($courseAdmin->hasPermissionTo(User::PERMISSION_MANAGE_TOOLS));

        $toolManager = User::factory()->create([
            'email' => 'mirror-tool-manager@security.test',
            'is_admin' => true,
            'is_supervisor' => false,
            'can_manage_tools' => true,
            'is_active' => true,
        ]);
        $this->assertTrue($toolManager->hasRole(User::ROLE_COURSE_ADMIN));
        $this->assertTrue($toolManager->hasPermissionTo(User::PERMISSION_MANAGE_TOOLS));

        $globalAdmin = User::factory()->create([
            'email' => 'mirror-global-admin@security.test',
            'is_admin' => true,
            'is_supervisor' => true,
            'can_manage_tools' => false,
            'is_active' => true,
        ]);
        $this->assertTrue($globalAdmin->hasRole(User::ROLE_SUPERVISOR));
        $this->assertTrue($globalAdmin->hasPermissionTo(User::PERMISSION_MANAGE_TOOLS));
        $this->assertTrue($globalAdmin->hasPermissionTo(User::PERMISSION_MANAGE_USERS));
        $this->assertTrue($globalAdmin->hasPermissionTo(User::PERMISSION_MANAGE_LICENSING));
        $this->assertTrue($globalAdmin->hasPermissionTo(User::PERMISSION_MANAGE_COURSES));
        $this->assertTrue($globalAdmin->isSupervisor());
        $this->assertTrue($globalAdmin->canManageTools());
        $this->assertTrue($globalAdmin->canManageLicensing());

        $orphanFlags = User::factory()->create([
            'email' => 'mirror-orphan-flags@security.test',
            'is_admin' => false,
            'is_supervisor' => true,
            'can_manage_tools' => true,
            'is_active' => true,
        ]);
        $this->assertTrue($orphanFlags->hasRole(User::ROLE_STUDENT));
        $this->assertFalse($orphanFlags->hasPermissionTo(User::PERMISSION_MANAGE_TOOLS));
    }

    public function test_legacy_user_service_creation_ignores_privilege_payload(): void
    {
        $user = app(UserService::class)->createUser([
            'name' => 'Legacy Service User',
            'email' => 'legacy-service@security.test',
            'password' => Hash::make('StrongPass123!'),
            'is_admin' => true,
            'is_supervisor' => true,
            'can_manage_tools' => true,
        ]);

        $this->assertFalse((bool) $user->fresh()->is_admin);
        $this->assertFalse((bool) $user->fresh()->is_supervisor);
        $this->assertFalse((bool) $user->fresh()->can_manage_tools);
        $this->assertTrue((bool) $user->fresh()->is_active);
        $this->assertTrue($user->fresh()->hasRole(User::ROLE_STUDENT));
    }

    public function test_google_callback_does_not_reactivate_disabled_or_hijack_linked_account(): void
    {
        $disabled = $this->student([
            'email' => 'disabled-google@security.test',
            'is_active' => false,
            'google_id' => null,
        ]);

        $google = (object) [
            'email' => $disabled->email,
            'name' => 'Google User',
            'id' => 'google-123',
        ];

        try {
            app(AuthService::class)->handleGoogleCallback($google);
            $this->fail('Expected disabled account rejection.');
        } catch (AuthorizationException) {
            $this->assertNull($disabled->fresh()->google_id);
        }

        $linked = $this->student([
            'email' => 'linked-google@security.test',
            'google_id' => 'original-google-id',
        ]);

        $this->expectException(AuthorizationException::class);
        try {
            app(AuthService::class)->handleGoogleCallback((object) [
                'email' => $linked->email,
                'name' => 'Other Google',
                'id' => 'attacker-google-id',
            ]);
        } finally {
            $this->assertSame('original-google-id', $linked->fresh()->google_id);
        }
    }

    public function test_student_and_course_admin_cannot_tamper_roles_or_status_via_admin_api(): void
    {
        $supervisor = $this->supervisor();
        $courseAdmin = User::factory()->create([
            'name' => 'Course Admin',
            'email' => 'course-admin@security.test',
            'is_admin' => true,
            'is_supervisor' => false,
            'is_active' => true,
        ]);
        $course = Course::create([
            'title' => 'Security Course',
            'description' => 'Security test course',
            'price' => 100,
        ]);
        $courseAdmin->adminCourseAssignments()->create([
            'course_id' => $course->id,
            'assigned_by_admin_id' => $supervisor->id,
        ]);
        $student = $this->student();

        $payload = [
            'name' => $student->name,
            'email' => $student->email,
            'is_admin' => true,
            'is_supervisor' => true,
            'can_manage_tools' => true,
            'is_active' => true,
        ];

        $this->actingAs($student, 'sanctum')
            ->putJson("/api/v1/admin/users/{$student->uuid}", $payload)
            ->assertForbidden();

        $this->actingAs($student, 'sanctum')
            ->getJson('/api/v1/admin/users')
            ->assertForbidden();

        $this->actingAs($courseAdmin, 'sanctum')
            ->putJson("/api/v1/admin/users/{$student->uuid}", $payload)
            ->assertForbidden();

        $this->actingAs($courseAdmin, 'sanctum')
            ->postJson("/api/v1/admin/users/{$student->uuid}/toggle-status")
            ->assertForbidden();

        $this->actingAs($student, 'sanctum')
            ->putJson("/api/v1/admin/users/{$student->uuid}/assigned-courses", ['course_uuids' => [$course->uuid]])
            ->assertForbidden();

        $student->refresh();
        $this->assertFalse((bool) $student->is_admin);
        $this->assertFalse((bool) $student->is_supervisor);
        $this->assertFalse((bool) $student->can_manage_tools);
        $this->assertTrue((bool) $student->is_active);
    }

    public function test_course_admin_cannot_use_legacy_global_license_endpoints(): void
    {
        $courseAdmin = User::factory()->create([
            'name' => 'Course Admin',
            'email' => 'legacy-course-admin@security.test',
            'is_admin' => true,
            'is_supervisor' => false,
            'is_active' => true,
        ]);
        $student = $this->student();

        $this->actingAs($courseAdmin)
            ->putJson("/admin/users/{$student->id}/autocad-license", ['is_active' => true])
            ->assertForbidden();

        $this->actingAs($courseAdmin)
            ->putJson("/admin/users/{$student->id}/sketchup-license", ['is_active' => true])
            ->assertForbidden();

        $this->actingAs($courseAdmin)
            ->putJson("/admin/users/{$student->id}/maxtree-license", ['is_active' => true])
            ->assertForbidden();

        $this->assertDatabaseMissing('autocad_licenses', ['user_id' => $student->id]);
        $this->assertDatabaseMissing('sketchup_licenses', ['user_id' => $student->id]);
        $this->assertDatabaseMissing('maxtree_licenses', ['user_id' => $student->id]);
    }

    public function test_supervisor_role_assignment_is_authorized_audited_and_synced_to_spatie(): void
    {
        $supervisor = $this->supervisor();
        $student = $this->student();

        $response = $this->actingAs($supervisor, 'sanctum')
            ->putJson("/api/v1/admin/users/{$student->uuid}", [
                'name' => $student->name,
                'email' => $student->email,
                'is_admin' => true,
                'is_supervisor' => true,
                'can_manage_tools' => true,
                'is_active' => true,
            ]);

        $response->assertOk();

        $promoted = $student->fresh();
        $this->assertTrue((bool) $promoted->is_admin);
        $this->assertTrue((bool) $promoted->is_supervisor);
        $this->assertTrue((bool) $promoted->can_manage_tools);
        $this->assertTrue($promoted->hasRole(User::ROLE_SUPERVISOR));
        $this->assertTrue($promoted->hasPermissionTo(User::PERMISSION_MANAGE_TOOLS));
        $this->assertDatabaseHas('audit_logs', [
            'action' => 'user_updated',
            'entity_type' => 'User',
            'entity_id' => $student->id,
        ]);

        $this->actingAs($supervisor, 'sanctum')
            ->putJson("/api/v1/admin/users/{$student->uuid}", [
                'name' => $student->name,
                'email' => $student->email,
                'is_admin' => false,
                'is_supervisor' => true,
                'can_manage_tools' => true,
                'is_active' => true,
            ])
            ->assertOk();

        $demoted = $student->fresh();
        $this->assertFalse((bool) $demoted->is_admin);
        $this->assertFalse((bool) $demoted->is_supervisor);
        $this->assertFalse((bool) $demoted->can_manage_tools);
        $this->assertTrue($demoted->hasRole(User::ROLE_STUDENT));
        $this->assertFalse($demoted->hasPermissionTo(User::PERMISSION_MANAGE_TOOLS));
    }

    public function test_last_active_supervisor_flag_cannot_be_removed_or_deactivated(): void
    {
        $supervisor = $this->supervisor();

        $this->actingAs($supervisor, 'sanctum')
            ->putJson("/api/v1/admin/users/{$supervisor->uuid}", [
                'name' => $supervisor->name,
                'email' => $supervisor->email,
                'is_admin' => true,
                'is_supervisor' => false,
                'is_active' => true,
            ])
            ->assertStatus(422);

        $this->actingAs($supervisor, 'sanctum')
            ->putJson("/api/v1/admin/users/{$supervisor->uuid}", [
                'name' => $supervisor->name,
                'email' => $supervisor->email,
                'is_admin' => true,
                'is_supervisor' => true,
                'is_active' => false,
            ])
            ->assertStatus(422);

        $fresh = $supervisor->fresh();
        $this->assertTrue((bool) $fresh->is_admin);
        $this->assertTrue((bool) $fresh->is_supervisor);
        $this->assertTrue((bool) $fresh->is_active);
    }

    public function test_inactive_user_cannot_login_or_use_existing_tokens(): void
    {
        $student = $this->student(['email' => 'inactive-login@security.test', 'is_active' => false]);

        $this->postJson('/api/v1/auth/login', [
            'email' => $student->email,
            'password' => 'StudentPass123!',
        ])->assertStatus(403);

        $active = $this->student(['email' => 'active-then-disabled@security.test']);
        $token = $active->createToken('academy-nextjs', ['academy:web'], now()->addHour())->plainTextToken;
        $active->forceFill(['is_active' => false])->save();

        app('auth')->forgetGuards();
        $this->withToken($token)
            ->getJson('/api/v1/auth/me')
            ->assertForbidden();

        app('auth')->forgetGuards();
        $this->withToken($token)
            ->getJson('/api/v1/student/dashboard')
            ->assertForbidden();
    }

    public function test_inactive_supervisor_token_cannot_access_admin_api(): void
    {
        $supervisor = $this->supervisor([
            'email' => 'inactive-supervisor@security.test',
        ]);
        $token = $supervisor->createToken('academy-nextjs', ['academy:web'], now()->addHour())->plainTextToken;
        $supervisor->forceFill(['is_active' => false])->save();

        app('auth')->forgetGuards();
        $this->withToken($token)
            ->getJson('/api/v1/admin/courses')
            ->assertForbidden();
    }

    public function test_sketchup_authorization_does_not_trust_host_header_for_plain_http_in_production(): void
    {
        $student = $this->student();
        $this->app->instance('env', 'production');

        $this->actingAs($student)
            ->get('http://localhost/sketchup/authorize?code=ABCDEF1234')
            ->assertStatus(400);
    }

    public function test_login_browser_token_is_scoped_to_browser_ability_only(): void
    {
        $student = $this->student(['email' => 'scoped-browser@security.test']);

        $response = $this->postJson('/api/v1/auth/login', [
            'email' => $student->email,
            'password' => 'StudentPass123!',
        ])->assertOk();

        $token = $response->json('token');
        $this->assertIsString($token);

        $stored = PersonalAccessToken::findToken($token);
        $this->assertNotNull($stored);
        $this->assertSame(['academy:web'], $stored->abilities);
        $this->assertFalse($stored->can('autocad:access'));
        $this->assertFalse($stored->can('sketchup:access'));
        $this->assertFalse($stored->can('maxtree:access'));

        app('auth')->forgetGuards();
        $this->withToken($token)
            ->getJson('/api/v1/autocad/license/status')
            ->assertForbidden()
            ->assertJsonPath('error_code', 'UNAUTHORIZED');
    }
}
