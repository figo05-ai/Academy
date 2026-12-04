<?php

namespace App\Http\Controllers\Api\V1;

use App\Models\Tool;
use App\Models\User;
use App\Services\Tools\ActivationProviderRegistry;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Routing\Controller;
use Illuminate\Support\Facades\DB;

class ToolActivationPublicController extends Controller
{
    public function __construct(private ActivationProviderRegistry $registry) {}

    public function verify(Request $request, string $slug): JsonResponse
    {
        $tool = Tool::query()->publiclyVisible()->where('slug', $slug)->firstOrFail();
        $config = $tool->activationConfig;
        abort_unless($config?->activation_enabled, 404);
        $provider = $this->registry->get($config->provider);
        abort_unless(in_array('device_pairing', $provider->capabilities(), true), 422, 'This tool does not use device pairing.');

        $validated = $request->validate(['code' => ['required', 'string', 'size:10']]);
        $pairing = $provider->pendingRequestByCode($validated['code']);
        abort_unless($pairing, 410, 'رمز الربط غير صالح أو منتهي الصلاحية.');

        return response()->json([
            'status' => 'success', 'valid' => true, 'code' => strtoupper($validated['code']),
            'tool' => ['slug' => $tool->slug, 'name_ar' => $tool->name_ar],
            'user' => ['name' => $request->user()?->name, 'email' => $request->user()?->email],
        ])->header('Cache-Control', 'no-store');
    }

    public function approve(Request $request, string $slug): JsonResponse
    {
        $tool = Tool::query()->publiclyVisible()->where('slug', $slug)->firstOrFail();
        $config = $tool->activationConfig;
        abort_unless($config?->activation_enabled, 404);
        $provider = $this->registry->get($config->provider);
        abort_unless(in_array('device_pairing', $provider->capabilities(), true), 422);

        $validated = $request->validate(['code' => ['required', 'string', 'size:10']]);
        $user = $request->user();
        abort_unless($user && $user->is_active, 403, 'حساب المستخدم معطل.');

        $pairing = $provider->pendingRequestByCode($validated['code']);
        abort_unless($pairing && ! $pairing->user_id, 410, 'رمز الربط غير صالح أو منتهي الصلاحية.');

        $updated = DB::table($this->deviceTableFor($provider->key()))
            ->where('id', $pairing->id)->whereNull('user_id')->whereNull('consumed_at')
            ->update(['user_id' => $user->id, 'updated_at' => now()]);
        abort_unless($updated === 1, 410, 'رمز الربط غير صالح أو منتهي الصلاحية.');

        $provider->record($tool, $user, 'device_authorized', $user, ['status' => 'pending_exchange', 'device_label' => $pairing->device_hash]);

        return response()->json([
            'status' => 'success',
            'message' => 'تمت الموافقة على ربط الجهاز.',
            'redirect_url' => "/tools/{$tool->slug}/authorized",
        ]);
    }

    public function reject(Request $request, string $slug): JsonResponse
    {
        $tool = Tool::query()->publiclyVisible()->where('slug', $slug)->firstOrFail();
        $config = $tool->activationConfig;
        abort_unless($config?->activation_enabled, 404);
        $provider = $this->registry->get($config->provider);
        abort_unless(in_array('device_pairing', $provider->capabilities(), true), 422);

        $validated = $request->validate(['code' => ['required', 'string', 'size:10']]);
        $pairing = $provider->pendingRequestByCode($validated['code']);
        abort_unless($pairing, 410);

        $updated = DB::table($this->deviceTableFor($provider->key()))->where('id', $pairing->id)
            ->whereNull('user_id')->whereNull('consumed_at')
            ->update(['consumed_at' => now(), 'updated_at' => now()]);
        abort_unless($updated === 1, 410);

        $provider->record($tool, $request->user(), 'device_rejected_by_user', $request->user(), ['status' => 'rejected']);

        return response()->json(['status' => 'success', 'message' => 'تم رفض طلب الربط.']);
    }

    private function deviceTableFor(string $provider): string
    {
        return match ($provider) {
            'autocad' => 'autocad_device_requests',
            'sketchup' => 'sketchup_device_requests',
            default => abort(422, 'Unsupported pairing provider.'),
        };
    }
}
