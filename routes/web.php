<?php

use App\Http\Controllers\Admin\AdminAutocadLicenseController;
use App\Http\Controllers\Admin\AdminCourseController;
use App\Http\Controllers\Admin\AdminSessionController;
use App\Http\Controllers\Admin\AdminSketchupLicenseController;
use App\Http\Controllers\Admin\AdminUserController;
use App\Http\Controllers\AutocadAuthorizationController;
use App\Http\Controllers\AutocadDownloadController;
use App\Http\Controllers\MaxtreeDownloadController;
use App\Http\Controllers\SketchupAuthorizationController;
use App\Http\Controllers\SketchupDownloadController;
use App\Http\Middleware\AdminMiddleware;
use App\Models\User;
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
| frontend (FRONTEND_URL, default http://localhost:3000) without loops.
|
*/

// Root Entry Point
Route::get('/', function () {
    $frontendUrl = rtrim(config('app.frontend_url', env('FRONTEND_URL', 'http://localhost:3000')), '/');
    return redirect()->away($frontendUrl);
})->name('home');

// Authentication Entry Points
Route::get('/login', function () {
    $frontendUrl = rtrim(config('app.frontend_url', env('FRONTEND_URL', 'http://localhost:3000')), '/');
    return redirect()->away($frontendUrl . '/signin');
})->name('login');

Route::get('/register', function () {
    $frontendUrl = rtrim(config('app.frontend_url', env('FRONTEND_URL', 'http://localhost:3000')), '/');
    return redirect()->away($frontendUrl . '/signup');
})->name('register');

Route::post('/logout', function (Request $request) {
    Auth::logout();
    $request->session()->invalidate();
    $request->session()->regenerateToken();
    $frontendUrl = rtrim(config('app.frontend_url', env('FRONTEND_URL', 'http://localhost:3000')), '/');
    return redirect()->away($frontendUrl . '/signin');
})->name('logout');

// Public Academy Pages
Route::get('/courses', function () {
    $frontendUrl = rtrim(config('app.frontend_url', env('FRONTEND_URL', 'http://localhost:3000')), '/');
    return redirect()->away($frontendUrl . '/course-list');
})->name('courses.index');

Route::get('/invitation/{token}', function (string $token) {
    $frontendUrl = rtrim(config('app.frontend_url', env('FRONTEND_URL', 'http://localhost:3000')), '/');
    return redirect()->away($frontendUrl . '/invitation/' . $token);
})->name('invitations.web.show');

Route::get('/certificates/verify/{uuid}', function (string $uuid) {
    $frontendUrl = rtrim(config('app.frontend_url', env('FRONTEND_URL', 'http://localhost:3000')), '/');
    return redirect()->away($frontendUrl . '/certificates/verify/' . $uuid);
})->name('certificates.verify.web');

// Student Dashboard & Pages
Route::prefix('user')->group(function () {
    Route::get('/dashboard', function () {
        $frontendUrl = rtrim(config('app.frontend_url', env('FRONTEND_URL', 'http://localhost:3000')), '/');
        return redirect()->away($frontendUrl . '/user/dashboard');
    })->name('user.dashboard');

    Route::get('/explore-courses', function () {
        $frontendUrl = rtrim(config('app.frontend_url', env('FRONTEND_URL', 'http://localhost:3000')), '/');
        return redirect()->away($frontendUrl . '/course-list');
    })->name('user.explore_courses');

    Route::get('/my-courses', function () {
        $frontendUrl = rtrim(config('app.frontend_url', env('FRONTEND_URL', 'http://localhost:3000')), '/');
        return redirect()->away($frontendUrl . '/user/dashboard');
    })->name('user.my_courses');

    Route::get('/courses/{course}', function () {
        $frontendUrl = rtrim(config('app.frontend_url', env('FRONTEND_URL', 'http://localhost:3000')), '/');
        return redirect()->away($frontendUrl . '/course-list');
    })->name('user.course_details');
});

// Admin Academy Pages
Route::prefix('admin')->group(function () {
    Route::get('/', function () {
        $frontendUrl = rtrim(config('app.frontend_url', env('FRONTEND_URL', 'http://localhost:3000')), '/');
        return redirect()->away($frontendUrl . '/admin/academy');
    })->name('admin.index');

    Route::prefix('academy')->name('admin.academy.')->group(function () {
        Route::get('/', function () {
            $frontendUrl = rtrim(config('app.frontend_url', env('FRONTEND_URL', 'http://localhost:3000')), '/');
            return redirect()->away($frontendUrl . '/admin/academy');
        })->name('index');

        Route::get('/courses/{course}/rounds', function () {
            $frontendUrl = rtrim(config('app.frontend_url', env('FRONTEND_URL', 'http://localhost:3000')), '/');
            return redirect()->away($frontendUrl . '/admin/academy/courses');
        })->name('courses.rounds');

        Route::get('/courses/{course}/rounds/create', function () {
            $frontendUrl = rtrim(config('app.frontend_url', env('FRONTEND_URL', 'http://localhost:3000')), '/');
            return redirect()->away($frontendUrl . '/admin/academy/rounds');
        })->name('rounds.create');

        Route::get('/rounds/{round}', function () {
            $frontendUrl = rtrim(config('app.frontend_url', env('FRONTEND_URL', 'http://localhost:3000')), '/');
            return redirect()->away($frontendUrl . '/admin/academy/rounds');
        })->name('rounds.show');

        Route::get('/rounds/{round}/edit', function () {
            $frontendUrl = rtrim(config('app.frontend_url', env('FRONTEND_URL', 'http://localhost:3000')), '/');
            return redirect()->away($frontendUrl . '/admin/academy/rounds');
        })->name('rounds.edit');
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
Route::middleware('auth')->group(function () {
    Route::get('/sketchup/authorize', [SketchupAuthorizationController::class, 'show'])->name('sketchup.authorize');
    Route::post('/sketchup/authorize', [SketchupAuthorizationController::class, 'approve'])->middleware('throttle:10,1')->name('sketchup.approve');
    Route::get('/autocad/authorize', [AutocadAuthorizationController::class, 'show'])->name('autocad.authorize');
    Route::post('/autocad/authorize', [AutocadAuthorizationController::class, 'approve'])->middleware('throttle:10,1')->name('autocad.approve');
});

// CAD Admin License Management
Route::middleware(['auth', AdminMiddleware::class])->group(function () {
    Route::get('/admin/users', [AdminUserController::class, 'index'])->name('admin.users.index');
    Route::get('/admin/users/{user}/sketchup-license/edit', fn (User $user) => view('Admin.users.sketchup', compact('user')))->name('admin.users.sketchup.edit');
    Route::get('/admin/users/{user}/sketchup-license', [AdminSketchupLicenseController::class, 'getSketchupLicense'])->name('admin.users.sketchup.get');
    Route::put('/admin/users/{user}/sketchup-license', [AdminSketchupLicenseController::class, 'updateSketchupLicense'])->name('admin.users.sketchup.update');
    Route::get('/admin/users/{user}/autocad-license', [AdminAutocadLicenseController::class, 'getAutocadLicense'])->name('admin.users.autocad.get');
    Route::put('/admin/users/{user}/autocad-license', [AdminAutocadLicenseController::class, 'updateAutocadLicense'])->name('admin.users.autocad.update');
    Route::get('/admin/users/{user}/maxtree-license', [AdminUserController::class, 'getMaxtreeLicense'])->name('admin.users.maxtree.get');
    Route::put('/admin/users/{user}/maxtree-license', [AdminUserController::class, 'updateMaxtreeLicense'])->name('admin.users.maxtree.update');
    Route::put('/admin/users/{user}/courses', [AdminUserController::class, 'updateUserCourses'])->name('admin.users.courses.update');
    Route::post('/admin/users/{user}/toggle-status', [AdminUserController::class, 'toggleStatus'])->name('admin.users.toggle_status');
    Route::put('/admin/users/{user}', [AdminUserController::class, 'update'])->name('admin.users.update');
    Route::delete('/admin/users/{user}', [AdminUserController::class, 'destroy'])->name('admin.users.destroy');

    // Admin Course Management
    Route::post('/admin/courses', [AdminCourseController::class, 'store'])->name('admin.courses.store');
    Route::put('/admin/courses/{course}', [AdminCourseController::class, 'update'])->name('admin.courses.update');
    Route::delete('/admin/courses/{course}', [AdminCourseController::class, 'destroy'])->name('admin.courses.destroy');
    Route::get('/admin/courses/{course}/sessions', [AdminCourseController::class, 'getSessions'])->name('admin.courses.sessions');

    // Admin Session Management
    Route::post('/admin/courses/{course}/sessions', [AdminSessionController::class, 'store'])->name('admin.sessions.store');
    Route::put('/admin/sessions/{session}', [AdminSessionController::class, 'update'])->name('admin.sessions.update');
    Route::delete('/admin/sessions/{session}', [AdminSessionController::class, 'destroy'])->name('admin.sessions.destroy');
    Route::post('/admin/sessions/reorder', [AdminSessionController::class, 'reorder'])->name('admin.sessions.reorder');
});

Route::fallback(function () {
    return view('Errors.custom-404');
});
