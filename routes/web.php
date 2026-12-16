<?php

use App\Http\Controllers\Admin\AdminAutocadLicenseController;
use App\Http\Controllers\Admin\AdminSketchupLicenseController;
use App\Http\Controllers\Admin\AdminUserController;
use App\Http\Controllers\AutocadAuthorizationController;
use App\Http\Controllers\AutocadDownloadController;
use App\Http\Controllers\MaxtreeDownloadController;
use App\Http\Controllers\SketchupAuthorizationController;
use App\Http\Controllers\SketchupDownloadController;
use App\Http\Middleware\AdminMiddleware;
use App\Http\Middleware\EnsureUserIsActive;
use App\Http\Middleware\SupervisorMiddleware;
use App\Models\User;
use App\Services\Routing\LegacyRedirectService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Route;

/*
|--------------------------------------------------------------------------
| Application Frontend Redirections (Next.js is the Primary Frontend)
|--------------------------------------------------------------------------
|
| The user-facing website and academy frontend is powered by Next.js 16.
| Opening browser URLs on port 8000 safely redirects users to the Next.js
| frontend (FRONTEND_URL, default http://localhost:3000) preserving context
| (UUIDs) without exposing internal numeric IDs or causing redirect loops.
|
*/

// Root Entry Point
Route::get('/', fn () => redirect()->away(LegacyRedirectService::frontendUrl()))->name('home');

// Authentication Entry Points
Route::get('/login', fn () => redirect()->away(LegacyRedirectService::frontendUrl('signin')))->name('login');
Route::get('/register', fn () => redirect()->away(LegacyRedirectService::frontendUrl('signup')))->name('register');

Route::post('/logout', function (Request $request) {
    Auth::logout();
    $request->session()->invalidate();
    $request->session()->regenerateToken();

    return redirect()->away(LegacyRedirectService::frontendUrl('signin'));
})->name('logout');

// Public Academy Pages
Route::get('/courses', fn () => redirect()->away(LegacyRedirectService::frontendUrl('course-list')))->name('courses.index');

Route::get('/courses/{course}', function (mixed $course) {
    $uuid = LegacyRedirectService::resolveCourseUuid($course);

    return redirect()->away(
        $uuid
            ? LegacyRedirectService::frontendUrl('single-course', ['id' => $uuid])
            : LegacyRedirectService::frontendUrl('course-list')
    );
})->name('courses.show');

Route::get('/invitation/{token}', fn (string $token) => redirect()->away(
    LegacyRedirectService::frontendUrl("invitation/{$token}")
))->name('invitations.web.show');

Route::get('/certificates/verify/{uuid}', fn (string $uuid) => redirect()->away(
    LegacyRedirectService::frontendUrl("certificates/verify/{$uuid}")
))->name('certificates.verify.web');

// Student Dashboard & Pages
Route::prefix('user')->group(function () {
    Route::get('/dashboard', fn () => redirect()->away(LegacyRedirectService::frontendUrl('user/dashboard')))->name('user.dashboard');
    Route::get('/explore-courses', fn () => redirect()->away(LegacyRedirectService::frontendUrl('course-list')))->name('user.explore_courses');
    Route::get('/my-courses', fn () => redirect()->away(LegacyRedirectService::frontendUrl('user/dashboard')))->name('user.my_courses');
    Route::get('/certificates', fn () => redirect()->away(LegacyRedirectService::frontendUrl('user/certificates')))->name('user.certificates');

    Route::get('/courses/{course}', function (mixed $course) {
        $uuid = LegacyRedirectService::resolveCourseUuid($course);

        return redirect()->away(
            $uuid
                ? LegacyRedirectService::frontendUrl('single-course', ['id' => $uuid])
                : LegacyRedirectService::frontendUrl('course-list')
        );
    })->name('user.course_details');

    Route::get('/rounds/{round}', function (mixed $round) {
        $uuid = LegacyRedirectService::resolveRoundUuid($round);

        return redirect()->away(
            $uuid
                ? LegacyRedirectService::frontendUrl("user/rounds/{$uuid}/project")
                : LegacyRedirectService::frontendUrl('user/dashboard')
        );
    })->name('user.rounds.show');

    Route::get('/rounds/{round}/project', function (mixed $round) {
        $uuid = LegacyRedirectService::resolveRoundUuid($round);

        return redirect()->away(
            $uuid
                ? LegacyRedirectService::frontendUrl("user/rounds/{$uuid}/project")
                : LegacyRedirectService::frontendUrl('user/dashboard')
        );
    })->name('user.rounds.project');
});

// Admin Academy Pages
// Legacy redirect entry points are protected too: guests are bounced to the
// Next.js sign-in page and signed-in students receive 403.
Route::prefix('admin')->middleware(['auth', AdminMiddleware::class])->group(function () {
    Route::get('/', fn () => redirect()->away(LegacyRedirectService::frontendUrl('admin/academy')))->name('admin.index');

    Route::prefix('academy')->name('admin.academy.')->group(function () {
        Route::get('/', fn () => redirect()->away(LegacyRedirectService::frontendUrl('admin/academy')))->name('index');
        Route::get('/courses', fn () => redirect()->away(LegacyRedirectService::frontendUrl('admin/academy/courses')))->name('courses');
        Route::get('/certificates', fn () => redirect()->away(LegacyRedirectService::frontendUrl('admin/academy/certificates')))->name('certificates');

        // Course rounds list deep link
        Route::get('/courses/{course}/rounds', function (mixed $course) {
            $uuid = LegacyRedirectService::resolveCourseUuid($course);

            return redirect()->away(
                $uuid
                    ? LegacyRedirectService::frontendUrl("admin/academy/courses/{$uuid}/rounds")
                    : LegacyRedirectService::frontendUrl('admin/academy')
            );
        })->name('courses.rounds');

        // Create round under course deep link
        Route::get('/courses/{course}/rounds/create', function (mixed $course) {
            $uuid = LegacyRedirectService::resolveCourseUuid($course);

            return redirect()->away(
                $uuid
                    ? LegacyRedirectService::frontendUrl("admin/academy/courses/{$uuid}/rounds/create")
                    : LegacyRedirectService::frontendUrl('admin/academy')
            );
        })->name('rounds.create');

        // Course certificate templates deep link
        Route::get('/courses/{course}/certificate-templates', function (mixed $course) {
            $uuid = LegacyRedirectService::resolveCourseUuid($course);

            return redirect()->away(
                $uuid
                    ? LegacyRedirectService::frontendUrl("admin/academy/courses/{$uuid}/certificate-templates")
                    : LegacyRedirectService::frontendUrl('admin/academy/certificates')
            );
        })->name('courses.templates');

        // Round Hub deep link
        Route::get('/rounds/{round}', function (mixed $round) {
            $uuid = LegacyRedirectService::resolveRoundUuid($round);

            return redirect()->away(
                $uuid
                    ? LegacyRedirectService::frontendUrl("admin/academy/rounds/{$uuid}")
                    : LegacyRedirectService::frontendUrl('admin/academy')
            );
        })->name('rounds.show');

        // Edit round deep link
        Route::get('/rounds/{round}/edit', function (mixed $round) {
            $uuid = LegacyRedirectService::resolveRoundUuid($round);

            return redirect()->away(
                $uuid
                    ? LegacyRedirectService::frontendUrl("admin/academy/rounds/{$uuid}/edit")
                    : LegacyRedirectService::frontendUrl('admin/academy')
            );
        })->name('rounds.edit');

        // Round submissions / projects review deep link
        Route::get('/rounds/{round}/projects', function (mixed $round) {
            $uuid = LegacyRedirectService::resolveRoundUuid($round);

            return redirect()->away(
                $uuid
                    ? LegacyRedirectService::frontendUrl("admin/academy/rounds/{$uuid}/projects")
                    : LegacyRedirectService::frontendUrl('admin/academy')
            );
        })->name('rounds.projects');

        // Single submission detail deep link
        Route::get('/rounds/{round}/projects/{project}', function (mixed $round, mixed $project) {
            $roundUuid = LegacyRedirectService::resolveRoundUuid($round);
            $projectUuid = LegacyRedirectService::resolveProjectUuid($project);

            if ($roundUuid && $projectUuid) {
                return redirect()->away(LegacyRedirectService::frontendUrl("admin/academy/rounds/{$roundUuid}/projects/{$projectUuid}"));
            }

            if ($roundUuid) {
                return redirect()->away(LegacyRedirectService::frontendUrl("admin/academy/rounds/{$roundUuid}/projects"));
            }

            return redirect()->away(LegacyRedirectService::frontendUrl('admin/academy'));
        })->name('rounds.projects.show');
    });
});

/*
|--------------------------------------------------------------------------
| CAD Licensing & Tools Web Routes (PRESERVED)
|--------------------------------------------------------------------------
*/

// Maxtree Tool Installer Public Download Route
Route::get('/maxtree/download', [MaxtreeDownloadController::class, 'download'])->name('maxtree.download');

// AutoCAD Tool Installer Public Download Routes
Route::get('/autocad/download', [AutocadDownloadController::class, 'download'])->name('autocad.download');
Route::get('/maktabat/download', [AutocadDownloadController::class, 'download'])->name('maktabat.download');

// SketchUp Tool Installer Public Download Route
Route::get('/sketchup/download', [SketchupDownloadController::class, 'download'])->name('sketchup.download');

// CAD Device Code Authorization (Browser OAuth-like flow)
Route::middleware(['auth', EnsureUserIsActive::class])->group(function () {
    Route::get('/sketchup/authorize', [SketchupAuthorizationController::class, 'show'])->name('sketchup.authorize');
    Route::post('/sketchup/authorize', [SketchupAuthorizationController::class, 'approve'])->middleware('throttle:10,1')->name('sketchup.approve');
    Route::post('/sketchup/reject', [SketchupAuthorizationController::class, 'reject'])->name('sketchup.reject');
    Route::get('/sketchup/approved', fn () => redirect()->away(LegacyRedirectService::frontendUrl('sketchup/approved')))->name('sketchup.approved');

    Route::get('/autocad/authorize', [AutocadAuthorizationController::class, 'show'])->name('autocad.authorize');
    Route::post('/autocad/authorize', [AutocadAuthorizationController::class, 'approve'])->middleware('throttle:10,1')->name('autocad.approve');
    Route::post('/autocad/reject', [AutocadAuthorizationController::class, 'reject'])->name('autocad.reject');
    Route::get('/autocad/approved', fn () => redirect()->away(LegacyRedirectService::frontendUrl('autocad/approved')))->name('autocad.approved');
});

// Legacy /admin/users Blade UI retired -> redirect to Next.js Admin Users & CAD Hub
Route::middleware(['auth', AdminMiddleware::class])->group(function () {
    Route::get('/admin/users', fn () => redirect()->away(LegacyRedirectService::frontendUrl('admin/academy/users')))->name('admin.users.index');
    Route::get('/admin/users/{user}/sketchup-license/edit', fn () => redirect()->away(LegacyRedirectService::frontendUrl('admin/academy/users')))->name('admin.users.sketchup.edit');

    // Preserved CAD/BIM JSON License Endpoints (Global Supervisor only)
    Route::middleware(SupervisorMiddleware::class)->group(function () {
        Route::get('/admin/users/{user}/sketchup-license', [AdminSketchupLicenseController::class, 'getSketchupLicense'])->name('admin.users.sketchup.get');
        Route::put('/admin/users/{user}/sketchup-license', [AdminSketchupLicenseController::class, 'updateSketchupLicense'])->name('admin.users.sketchup.update');
        Route::get('/admin/users/{user}/autocad-license', [AdminAutocadLicenseController::class, 'getAutocadLicense'])->name('admin.users.autocad.get');
        Route::put('/admin/users/{user}/autocad-license', [AdminAutocadLicenseController::class, 'updateAutocadLicense'])->name('admin.users.autocad.update');
        Route::get('/admin/users/{user}/maxtree-license', [AdminUserController::class, 'getMaxtreeLicense'])->name('admin.users.maxtree.get');
        Route::put('/admin/users/{user}/maxtree-license', [AdminUserController::class, 'updateMaxtreeLicense'])->name('admin.users.maxtree.update');
    });
});

Route::fallback(function (Request $request) {
    if ($request->expectsJson() || $request->is('api/*') || $request->is('v1/*')) {
        return response()->json([
            'status' => 'error',
            'message' => 'المسار المطلوب غير موجود.',
        ], 404);
    }

    return redirect()->away(LegacyRedirectService::frontendUrl('404'));
});
