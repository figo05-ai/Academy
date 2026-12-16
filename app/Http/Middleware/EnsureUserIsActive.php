<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Symfony\Component\HttpFoundation\Response;

class EnsureUserIsActive
{
    /**
     * Prevent deactivated accounts from using existing sessions or tokens.
     * Logout remains reachable so a deactivated account can clear its session.
     */
    public function handle(Request $request, Closure $next): Response
    {
        $user = $request->user() ?? auth()->user();

        if ($user && ! $user->is_active && ! $request->routeIs('api.v1.auth.logout')) {
            if ($request->expectsJson() || $request->is('api/*') || $request->is('v1/*')) {
                return response()->json([
                    'message' => 'هذا الحساب معطل. يرجى التواصل مع إدارة الأكاديمية.',
                ], 403);
            }

            Auth::logout();
            $request->session()->invalidate();
            $request->session()->regenerateToken();

            abort(403, 'هذا الحساب معطل. يرجى التواصل مع إدارة الأكاديمية.');
        }

        return $next($request);
    }
}
