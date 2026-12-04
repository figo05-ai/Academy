<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Models\AuditLog;
use App\Models\Tool;
use App\Models\ToolActivationConfig;
use App\Models\ToolActivationEvent;
use App\Models\User;
use App\Services\Tools\ActivationProviderRegistry;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Routing\Controller;
use Illuminate\Foundation\Auth\Access\AuthorizesRequests;
use Illuminate\Support\Arr;

class ToolActivationController extends Controller
{
    use AuthorizesRequests;

    public function __construct(private ActivationProviderRegistry $registry) {}

    public function show(Request $request, Tool $tool): JsonResponse
    {
        abort_unless($request->user()->isSupervisor(), 403, 'بيانات الترخيص والأجهزة متاحة للمشرف العام فقط.');
        $this->authorize('view', $tool);
        $config = $tool->activationConfig;
        $provider = $this->registry->get($config?->provider);
        $search = trim((string) $request->query('search', ''));
        $status = $request->query('status');

        $devices = $provider->devicesFor($search, $status);
        $licenseUsers = collect();
        if ($provider->capabilities() && $request->boolean('include_licenses', true)) {
            $licenseQuery = User::query()->with(['autocadLicense', 'sketchupLicense', 'maxtreeLicense'])
                ->where('is_admin', false)->latest('id')->limit(100);
            if ($search) {
                $licenseQuery->where(fn ($q) => $q->where('name', 'like', "%{$search}%")->orWhere('email', 'like', "%{$search}%"));
            }
            $licenseUsers = $licenseQuery->get()->map(function (User $user) use ($provider) {
                $license = $provider->licenseFor($user);
                return [
                    'uuid' => $user->uuid,
                    'name' => $user->name,
                    'email' => $user->email,
                    'license' => $license ? [
                        'is_active' => (bool) $license->is_active,
                        'expires_at' => $license->expires_at?->toIso8601String(),
                        'notes' => $license->notes,
                        'status' => $this->licenseStatus($license),
                    ] : null,
                ];
            });
        }

        return response()->json([
            'tool' => ['uuid' => $tool->uuid, 'slug' => $tool->slug, 'name_ar' => $tool->name_ar, 'name_en' => $tool->name_en],
            'config' => $config,
            'provider' => ['key' => $provider->key(), 'label' => $provider->label(), 'capabilities' => $provider->capabilities()],
            'devices' => $devices,
            'licenses' => $licenseUsers,
            'history' => $provider->activationHistory($tool, $search)->map(fn (ToolActivationEvent $event) => $this->event($event))->values(),
            'stats' => [
                'devices' => $devices->count(),
                'pending_requests' => $devices->whereNull('user_id')->whereNull('consumed_at')->count(),
                'active_licenses' => $licenseUsers->filter(fn ($row) => $row['license']['is_active'] ?? false)->count(),
            ],
        ]);
    }

    public function updateConfig(Request $request, Tool $tool): JsonResponse
    {
        $this->authorize('manageActivation', $tool);
        $validated = $request->validate([
            'activation_enabled' => ['sometimes', 'boolean'],
            'provider' => ['required', 'in:'.implode(',', array_keys(config('tools.providers')))],
            'max_devices' => ['nullable', 'integer', 'min:1', 'max:100'],
            'requires_admin_approval' => ['sometimes', 'boolean'],
            'supports_expiration' => ['sometimes', 'boolean'],
            'supports_renewal' => ['sometimes', 'boolean'],
            'supports_device_revocation' => ['sometimes', 'boolean'],
            'activation_requirements_ar' => ['nullable', 'string', 'max:10000'],
            'activation_requirements_en' => ['nullable', 'string', 'max:10000'],
            'license_requirements_ar' => ['nullable', 'string', 'max:10000'],
            'license_requirements_en' => ['nullable', 'string', 'max:10000'],
            'device_limitations_ar' => ['nullable', 'string', 'max:10000'],
            'device_limitations_en' => ['nullable', 'string', 'max:10000'],
            'activation_instructions_ar' => ['nullable', 'string', 'max:10000'],
            'activation_instructions_en' => ['nullable', 'string', 'max:10000'],
            'renewal_information_ar' => ['nullable', 'string', 'max:10000'],
            'renewal_information_en' => ['nullable', 'string', 'max:10000'],
            'troubleshooting_ar' => ['nullable', 'string', 'max:10000'],
            'troubleshooting_en' => ['nullable', 'string', 'max:10000'],
            'support_information_ar' => ['nullable', 'string', 'max:10000'],
            'support_information_en' => ['nullable', 'string', 'max:10000'],
        ]);

        $provider = $this->registry->get($validated['provider']);
        foreach (['supports_expiration' => 'license_expiration', 'supports_device_revocation' => 'device_revocation'] as $flag => $capability) {
            if (($validated[$flag] ?? false) && ! in_array($capability, $provider->capabilities(), true)) {
                abort(422, 'مزوّد التفعيل المحدد لا يدعم هذه الخاصية.');
            }
        }

        $old = $tool->activationConfig?->toArray();
        $config = $tool->activationConfig()->updateOrCreate(['tool_id' => $tool->id], [
            ...$validated,
            'activation_enabled' => (bool) ($validated['activation_enabled'] ?? false),
            'requires_admin_approval' => (bool) ($validated['requires_admin_approval'] ?? false),
            'supports_expiration' => (bool) ($validated['supports_expiration'] ?? false),
            'supports_renewal' => (bool) ($validated['supports_renewal'] ?? false),
            'supports_device_revocation' => (bool) ($validated['supports_device_revocation'] ?? false),
        ]);

        AuditLog::record($request->user(), 'tool_activation_config_updated', $tool, $old, $config->toArray());

        return response()->json(['message' => 'تم تحديث إعدادات التفعيل.', 'config' => $config]);
    }

    public function updateLicense(Request $request, Tool $tool, User $user): JsonResponse
    {
        $this->authorize('operateActivation', $tool);
        $provider = $this->registry->get($tool->activationConfig?->provider);
        abort_unless(in_array('admin_activation', $provider->capabilities(), true), 422, 'هذه الأداة لا تدعم إدارة التراخيص من لوحة التحكم.');

        $validated = $request->validate([
            'is_active' => ['required', 'boolean'],
            'expires_at' => ['nullable', 'date'],
            'notes' => ['nullable', 'string', 'max:1000'],
        ]);

        $old = $provider->licenseFor($user)?->only(['is_active', 'expires_at', 'notes']);
        $license = $provider->updateLicense($user, $validated);
        $provider->record($tool, $request->user(), 'license_updated', $user, [
            'status' => $license->is_active ? 'active' : 'inactive',
            'metadata' => ['expires_at' => $license->expires_at?->toIso8601String()],
        ]);
        AuditLog::record($request->user(), 'tool_license_updated', $user, $old, $license->only(['is_active', 'expires_at', 'notes']));

        return response()->json([
            'message' => 'تم تحديث الترخيص بنجاح.',
            'license' => [
                'is_active' => (bool) $license->is_active,
                'expires_at' => $license->expires_at?->format('Y-m-d\TH:i'),
                'notes' => $license->notes,
            ],
        ]);
    }

    public function deactivate(Request $request, Tool $tool): JsonResponse
    {
        $this->authorize('operateActivation', $tool);
        $provider = $this->registry->get($tool->activationConfig?->provider);
        abort_unless(in_array('admin_activation', $provider->capabilities(), true), 422, 'هذا المزوّد لا يدعم تعطيل التراخيص.');

        $validated = $request->validate(['user_uuid' => ['required', 'uuid', 'exists:users,uuid']]);
        $user = User::where('uuid', $validated['user_uuid'])->firstOrFail();
        $license = $provider->updateLicense($user, ['is_active' => false, 'expires_at' => null, 'notes' => 'Deactivated by administrator']);
        $provider->record($tool, $request->user(), 'license_deactivated', $user, ['status' => 'inactive']);
        AuditLog::record($request->user(), 'tool_license_deactivated', $user, null, ['is_active' => false]);

        return response()->json(['message' => 'تم تعطيل الترخيص.', 'license' => $license]);
    }

    public function reactivate(Request $request, Tool $tool): JsonResponse
    {
        $this->authorize('operateActivation', $tool);
        $provider = $this->registry->get($tool->activationConfig?->provider);
        abort_unless(in_array('admin_activation', $provider->capabilities(), true), 422, 'هذا المزوّد لا يدعم إعادة تفعيل التراخيص.');

        $validated = $request->validate(['user_uuid' => ['required', 'uuid', 'exists:users,uuid']]);
        $user = User::where('uuid', $validated['user_uuid'])->firstOrFail();
        $license = $provider->updateLicense($user, ['is_active' => true, 'expires_at' => null, 'notes' => 'Reactivated by administrator']);
        $provider->record($tool, $request->user(), 'license_reactivated', $user, ['status' => 'active']);
        AuditLog::record($request->user(), 'tool_license_reactivated', $user, null, ['is_active' => true]);

        return response()->json(['message' => 'تمت إعادة تفعيل الترخيص.', 'license' => $license]);
    }

    public function approve(Request $request, Tool $tool, int $requestId): JsonResponse
    {
        $this->authorize('operateActivation', $tool);
        $provider = $this->registry->get($tool->activationConfig?->provider);
        abort_unless(in_array('admin_approval', $provider->capabilities(), true), 422, 'هذه الأداة لا تدعم الموافقة على طلبات ربط الأجهزة.');
        abort_unless($provider->approveRequest($requestId), 404, 'طلب الربط غير موجود أو لم يعد قابلاً للموافقة.');
        $provider->record($tool, $request->user(), 'device_approved', null, ['device_label' => "request:{$requestId}", 'status' => 'approved']);
        AuditLog::record($request->user(), 'tool_device_approved', $tool, null, ['request_id' => $requestId]);

        return response()->json(['message' => 'تمت الموافقة على طلب الربط.']);
    }

    public function reject(Request $request, Tool $tool, int $requestId): JsonResponse
    {
        $this->authorize('operateActivation', $tool);
        $provider = $this->registry->get($tool->activationConfig?->provider);
        abort_unless(in_array('admin_approval', $provider->capabilities(), true), 422, 'هذه الأداة لا تدعم رفض طلبات ربط الأجهزة.');
        abort_unless($provider->rejectRequest($requestId), 404, 'طلب الربط غير موجود أو لم يعد قابلاً للرفض.');
        $provider->record($tool, $request->user(), 'device_rejected', null, ['device_label' => "request:{$requestId}", 'status' => 'rejected']);
        AuditLog::record($request->user(), 'tool_device_rejected', $tool, null, ['request_id' => $requestId]);

        return response()->json(['message' => 'تم رفض طلب الربط.']);
    }

    public function revokeDevice(Request $request, Tool $tool, int $requestId): JsonResponse
    {
        $this->authorize('operateActivation', $tool);
        $provider = $this->registry->get($tool->activationConfig?->provider);
        abort_unless(in_array('device_revocation', $provider->capabilities(), true), 422, 'هذه الأداة لا تدعم إلغاء ربط الأجهزة.');
        abort_unless($provider->revokeDevice($requestId), 404, 'الجهاز غير موجود.');
        $provider->record($tool, $request->user(), 'device_revoked', null, ['device_label' => "request:{$requestId}", 'status' => 'revoked']);
        AuditLog::record($request->user(), 'tool_device_revoked', $tool, null, ['request_id' => $requestId]);

        return response()->json(['message' => 'تم إلغاء ربط الجهاز.']);
    }

    private function event(ToolActivationEvent $event): array
    {
        return [
            'uuid' => $event->uuid,
            'action' => $event->action,
            'status' => $event->status,
            'provider' => $event->provider,
            'device_label' => $event->device_label,
            'metadata' => $event->metadata,
            'user' => $event->user?->only(['name', 'email']),
            'created_at' => $event->created_at?->toIso8601String(),
        ];
    }

    private function licenseStatus(object $license): string
    {
        if (! $license->is_active) return 'inactive';
        if ($license->expires_at && $license->expires_at->isPast()) return 'expired';
        return 'active';
    }
}
