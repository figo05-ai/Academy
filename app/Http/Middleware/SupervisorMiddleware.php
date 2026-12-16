<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class SupervisorMiddleware
{
    /**
     * Restrict the request to an active Global Supervisor account.
     */
    public function handle(Request $request, Closure $next): Response
    {
        $user = $request->user() ?? auth()->user();

        if (! $user || ! $user->is_active || ! $user->is_admin || ! $user->isSupervisor()) {
            abort(403, 'هذه الصلاحية مقصورة على المشرف العام فقط (Global Supervisor).');
        }

        return $next($request);
    }
}
