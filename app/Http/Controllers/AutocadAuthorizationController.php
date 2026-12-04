<?php

namespace App\Http\Controllers;

use App\Services\Routing\LegacyRedirectService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Routing\Controller;
use Illuminate\Support\Facades\DB;

class AutocadAuthorizationController extends Controller
{
    /**
     * Validate and normalize the 10-hex-character user code.
     */
    private function code(Request $request): string
    {
        // TLS is mandatory in production. Plain HTTP is tolerated only in a
        // non-production environment; the client-supplied Host header must never
        // be trusted here because it is trivially spoofable.
        abort_unless($request->isSecure() || ! app()->environment('production'), 400);

        $code = strtoupper(trim((string) ($request->input('code') ?? $request->query('code') ?? '')));
        abort_unless(preg_match('/\A[A-F0-9]{10}\z/', $code), 400);

        return $code;
    }

    /**
     * Verify whether a device code is valid, unconsumed, and unexpired (API endpoint for Next.js).
     */
    public function verifyCode(Request $request): JsonResponse
    {
        $code = $this->code($request);
        $exists = DB::table('autocad_device_requests')
            ->where('code_hash', hash('sha256', $code))
            ->whereNull('user_id')
            ->whereNull('consumed_at')
            ->where('expires_at', '>', now())
            ->exists();

        abort_unless($exists, 410, 'رمز الربط غير صالح أو منتهي الصلاحية.');

        return response()->json([
            'status' => 'success',
            'valid' => true,
            'code' => $code,
            'user' => [
                'name' => $request->user()?->name,
                'email' => $request->user()?->email,
            ],
        ])->header('Cache-Control', 'no-store');
    }

    /**
     * Browser authorization entry point: redirect to Next.js AutoCAD authorization screen.
     */
    public function show(Request $request): RedirectResponse
    {
        $code = $this->code($request);
        abort_unless(
            DB::table('autocad_device_requests')
                ->where('code_hash', hash('sha256', $code))
                ->whereNull('user_id')
                ->whereNull('consumed_at')
                ->where('expires_at', '>', now())
                ->exists(),
            410
        );

        return redirect()->away(
            LegacyRedirectService::frontendUrl('autocad/authorize', ['code' => $code])
        );
    }

    /**
     * Approve AutoCAD device pairing for the authenticated user.
     */
    public function approve(Request $request): JsonResponse
    {
        $code = $this->code($request);
        abort_unless($request->user()->is_active, 403, 'حساب المستخدم معطل.');

        $updated = DB::table('autocad_device_requests')
            ->where('code_hash', hash('sha256', $code))
            ->whereNull('user_id')
            ->whereNull('consumed_at')
            ->where('expires_at', '>', now())
            ->update([
                'user_id' => $request->user()->id,
                'updated_at' => now(),
            ]);

        abort_unless($updated === 1, 410, 'رمز الربط غير صالح أو منتهي الصلاحية.');

        return response()->json([
            'status' => 'success',
            'message' => 'تمت الموافقة',
            'redirect_url' => LegacyRedirectService::frontendUrl('autocad/approved'),
        ], 200, [], JSON_UNESCAPED_UNICODE)->header('Cache-Control', 'no-store');
    }

    /**
     * Reject and invalidate an AutoCAD device pairing request.
     */
    public function reject(Request $request): JsonResponse
    {
        $code = $this->code($request);

        $updated = DB::table('autocad_device_requests')
            ->where('code_hash', hash('sha256', $code))
            ->whereNull('user_id')
            ->whereNull('consumed_at')
            ->where('expires_at', '>', now())
            ->update([
                'consumed_at' => now(),
                'updated_at' => now(),
            ]);

        abort_unless($updated === 1, 410, 'رمز الربط غير صالح أو منتهي الصلاحية.');

        return response()->json([
            'status' => 'success',
            'message' => 'تم رفض طلب الربط بنجاح.',
        ])->header('Cache-Control', 'no-store');
    }
}
