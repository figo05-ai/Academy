<?php

use Illuminate\Foundation\Application;
use Illuminate\Foundation\Configuration\Exceptions;
use Illuminate\Foundation\Configuration\Middleware;
use Illuminate\Http\Request;
use Illuminate\Auth\Access\AuthorizationException;
use Illuminate\Auth\AuthenticationException;
use Illuminate\Database\Eloquent\ModelNotFoundException;
use Illuminate\Http\Exceptions\ThrottleRequestsException;
use Illuminate\Validation\ValidationException;
use Symfony\Component\HttpKernel\Exception\HttpExceptionInterface;
use Symfony\Component\HttpKernel\Exception\NotFoundHttpException;

return Application::configure(basePath: dirname(__DIR__))
    ->withRouting(
        web: __DIR__.'/../routes/web.php',
        api: __DIR__.'/../routes/api.php',
        commands: __DIR__.'/../routes/console.php',
        health: '/up',
    )
    ->withMiddleware(function (Middleware $middleware): void {
        $middleware->web(append: [
            \App\Http\Middleware\SecurityHeadersMiddleware::class,
        ]);

        $middleware->api(append: [
            \App\Http\Middleware\SecurityHeadersMiddleware::class,
        ]);

        // Trusted proxies are configured in AppServiceProvider::boot(): this
        // file is evaluated before .env is loaded, so env() is not available here.
    })
    ->withExceptions(function (Exceptions $exceptions) {
        $exceptions->dontFlash(['device_code', 'verifier', 'token']);
        $exceptions->shouldRenderJsonWhen(
            fn (Request $request) => $request->is('api/*') || $request->is('v1/*'),
        );

        $exceptions->render(function (ValidationException $e, Request $request) {
            if (! $request->is('api/*') && ! $request->is('v1/*')) {
                return null;
            }

            $firstError = collect($e->errors())->flatten()->first();
            return response()->json([
                'message' => $firstError ?: 'يرجى مراجعة البيانات المدخلة وتصحيح الحقول المحددة.',
                'errors' => $e->errors(),
            ], $e->status);
        });

        $exceptions->render(function (AuthenticationException $e, Request $request) {
            if (! $request->is('api/*') && ! $request->is('v1/*')) {
                return null;
            }

            return response()->json([
                'message' => 'انتهت جلسة الدخول. يرجى تسجيل الدخول مرة أخرى للمتابعة.',
            ], 401);
        });

        $exceptions->render(function (AuthorizationException $e, Request $request) {
            if (! $request->is('api/*') && ! $request->is('v1/*')) {
                return null;
            }

            return response()->json([
                'message' => 'هذا الإجراء غير مسموح لهذا الحساب. يرجى التواصل مع إدارة الأكاديمية إذا كنت تعتقد أن لديك الصلاحية.',
            ], 403);
        });

        $exceptions->render(function (ModelNotFoundException $e, Request $request) {
            if (! $request->is('api/*') && ! $request->is('v1/*')) {
                return null;
            }

            return response()->json([
                'message' => 'العنصر المطلوب غير موجود أو تم حذفه. يرجى الرجوع إلى القائمة واختيار عنصر آخر.',
            ], 404);
        });

        $exceptions->render(function (NotFoundHttpException $e, Request $request) {
            if (! $request->is('api/*') && ! $request->is('v1/*')) {
                return null;
            }

            if ($request->is('api/v1/certificates/verify/*') || $request->is('v1/certificates/verify/*')) {
                return response()->json(['message' => 'No Valid Certificate Found'], 404);
            }

            return response()->json([
                'message' => 'العنصر أو المسار المطلوب غير موجود. يرجى التحقق من الرابط أو العودة إلى الصفحة السابقة.',
            ], 404);
        });

        $exceptions->render(function (ThrottleRequestsException $e, Request $request) {
            if (! $request->is('api/*') && ! $request->is('v1/*')) {
                return null;
            }

            return response()->json([
                'message' => 'تم إرسال عدد كبير من المحاولات. يرجى الانتظار قليلاً ثم إعادة المحاولة.',
                'retry_after' => $e->getHeaders()['Retry-After'] ?? null,
            ], 429, $e->getHeaders());
        });

        $exceptions->render(function (HttpExceptionInterface $e, Request $request) {
            if (! $request->is('api/*') && ! $request->is('v1/*')) {
                return null;
            }

            $status = $e->getStatusCode();
            if ($status === 404 && ($request->is('api/v1/certificates/verify/*') || $request->is('v1/certificates/verify/*'))) {
                return response()->json(['message' => 'No Valid Certificate Found'], 404);
            }
            $knownArabic = $e->getMessage();
            $isArabic = preg_match('/[\x{0600}-\x{06FF}]/u', $knownArabic) === 1;
            $message = match (true) {
                $status === 401 => 'انتهت جلسة الدخول. يرجى تسجيل الدخول مرة أخرى للمتابعة.',
                $status === 403 => $isArabic ? $knownArabic : 'هذا الإجراء غير مسموح لهذا الحساب.',
                $status === 404 => $isArabic ? $knownArabic : 'العنصر المطلوب غير موجود أو تم حذفه.',
                $status === 413 => 'حجم البيانات المرسلة أكبر من الحد المسموح. يرجى تقليل حجم الملف ثم إعادة المحاولة.',
                $status === 422 && $isArabic => $knownArabic,
                $status === 422 => 'تعذر تنفيذ الطلب بسبب بيانات غير صحيحة. يرجى مراجعة الحقول ثم إعادة المحاولة.',
                $status === 429 => 'تم إرسال عدد كبير من المحاولات. يرجى الانتظار قليلاً ثم إعادة المحاولة.',
                default => 'تعذر إكمال الطلب حالياً. يرجى إعادة المحاولة، وإذا استمرت المشكلة تواصل مع الدعم الفني.',
            };

            return response()->json(['message' => $message], $status, $e->getHeaders());
        });

        $exceptions->render(function (Throwable $e, Request $request) {
            if (! $request->is('api/*') && ! $request->is('v1/*')) {
                return null;
            }

            // Known Arabic domain messages remain useful when safe; all other
            // exceptions are reduced to a generic message and logged.
            $message = $e->getMessage();
            $isSafeArabic = preg_match('/[\x{0600}-\x{06FF}]/u', $message) === 1
                && preg_match('/sqlstate|stack trace|exception|vendor\/|\.php/i', $message) !== 1;

            return response()->json([
                'message' => $isSafeArabic
                    ? $message
                    : 'تعذر إكمال الطلب حالياً. يرجى إعادة المحاولة، وإذا استمرت المشكلة تواصل مع الدعم الفني.',
            ], 500);
        });
    })->create();
