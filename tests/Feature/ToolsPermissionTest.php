<?php

namespace Tests\Feature;

use App\Models\Tool;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class ToolsPermissionTest extends TestCase
{
    use RefreshDatabase;

    public function test_explicit_tool_manager_can_manage_tools_but_not_global_licensing(): void
    {
        $supervisor = User::factory()->create(['is_admin' => true, 'is_supervisor' => true, 'is_active' => true]);
        $manager = User::factory()->create([
            'is_admin' => true, 'is_supervisor' => false, 'can_manage_tools' => true, 'is_active' => true,
        ]);
        $plainAdmin = User::factory()->create([
            'is_admin' => true, 'is_supervisor' => false, 'can_manage_tools' => false, 'is_active' => true,
        ]);

        $this->actingAs($supervisor)->postJson('/api/v1/admin/tools', [
            'slug' => 'permission-tool', 'name_ar' => 'أداة صلاحيات', 'name_en' => 'Permission Tool', 'status' => 'draft',
        ])->assertCreated();
        $tool = Tool::firstOrFail();

        $this->actingAs($manager)->getJson('/api/v1/admin/tools')->assertOk();
        $this->actingAs($manager)->getJson("/api/v1/admin/tools/{$tool->uuid}")->assertOk();
        $this->actingAs($manager)->putJson("/api/v1/admin/tools/{$tool->uuid}", [
            'slug' => 'permission-tool', 'name_ar' => 'أداة محدثة', 'name_en' => 'Updated Tool', 'status' => 'draft',
        ])->assertOk();
        $this->actingAs($manager)->getJson("/api/v1/admin/tools/{$tool->uuid}/activation")->assertForbidden();
        $this->actingAs($manager)->postJson("/api/v1/admin/tools/{$tool->uuid}/publish")->assertOk();

        $this->actingAs($plainAdmin)->getJson('/api/v1/admin/tools')->assertForbidden();
    }

    public function test_course_admin_is_not_granted_tools_permission_implicitly(): void
    {
        $courseAdmin = User::factory()->create([
            'is_admin' => true, 'is_supervisor' => false, 'can_manage_tools' => false, 'is_active' => true,
        ]);
        $this->assertFalse($courseAdmin->canManageTools());
        $this->actingAs($courseAdmin)->getJson('/api/v1/admin/tools')->assertForbidden();
    }
}
