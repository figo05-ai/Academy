<?php

use App\Http\Controllers\Api\V1\AutocadAuthController;
use App\Http\Controllers\Api\V1\MaxtreeAuthController;
use App\Http\Controllers\AutocadDownloadController;
use App\Http\Controllers\MaxtreeDownloadController;
use App\Http\Controllers\SketchupDownloadController;
use App\Http\Middleware\EnsureAutocadTokenAbility;
use App\Http\Middleware\EnsureMaxtreeTokenAbility;
use Illuminate\Support\Facades\Route;

/*
|--------------------------------------------------------------------------
| Maxtree Tool API Routes (V1)
|--------------------------------------------------------------------------
*/

Route::prefix('v1/maxtree')->group(function () {
    // Installer download route
    Route::get('/download', [MaxtreeDownloadController::class, 'download'])->name('api.v1.maxtree.download');

    // Public authentication route (rate limited to 5 login attempts per minute)
    Route::post('/auth/login', [MaxtreeAuthController::class, 'login'])
        ->middleware('throttle:5,1');

    // Protected license & authentication routes
    Route::middleware(['auth:sanctum', EnsureMaxtreeTokenAbility::class])->group(function () {
        Route::get('/license/status', [MaxtreeAuthController::class, 'status']);
        Route::post('/auth/logout', [MaxtreeAuthController::class, 'logout']);
    });
});

Route::prefix('v1/sketchup')->group(function () {
    // Plugin RBZ download route
    Route::get('/download', [SketchupDownloadController::class, 'download'])->name('api.v1.sketchup.download');

    Route::post('/auth/device', [\App\Http\Controllers\Api\V1\SketchupAuthController::class,'start'])->middleware('throttle:10,1');
    Route::post('/auth/exchange', [\App\Http\Controllers\Api\V1\SketchupAuthController::class,'exchange'])->middleware('throttle:30,1');
    Route::middleware(['auth:sanctum', \App\Http\Middleware\EnsureSketchupTokenAbility::class, 'throttle:120,1'])->group(function () {
        Route::get('/license/status', [\App\Http\Controllers\Api\V1\SketchupAuthController::class,'status']);
        Route::post('/auth/logout', [\App\Http\Controllers\Api\V1\SketchupAuthController::class,'logout']);
    });
});

/*
|--------------------------------------------------------------------------
| AutoCAD / Maktabat Office Tools API Routes (V1)
|--------------------------------------------------------------------------
*/

Route::prefix('v1/autocad')->group(function () {
    Route::get('/download', [AutocadDownloadController::class, 'download'])->name('api.v1.autocad.download');

    Route::post('/auth/device', [AutocadAuthController::class, 'start'])->middleware('throttle:10,1');
    Route::post('/auth/exchange', [AutocadAuthController::class, 'exchange'])->middleware('throttle:30,1');

    Route::post('/auth/login', [AutocadAuthController::class, 'login'])
        ->middleware('throttle:5,1');

    Route::middleware(['auth:sanctum', EnsureAutocadTokenAbility::class, 'throttle:120,1'])->group(function () {
        Route::match(['get', 'post'], '/license/status', [AutocadAuthController::class, 'status']);
        Route::match(['get', 'post'], '/auth/logout', [AutocadAuthController::class, 'logout']);
    });
});

Route::prefix('v1/maktabat')->group(function () {
    Route::get('/download', [AutocadDownloadController::class, 'download'])->name('api.v1.maktabat.download');

    Route::post('/auth/device', [AutocadAuthController::class, 'start'])->middleware('throttle:10,1');
    Route::post('/auth/exchange', [AutocadAuthController::class, 'exchange'])->middleware('throttle:30,1');

    Route::post('/auth/login', [AutocadAuthController::class, 'login'])
        ->middleware('throttle:5,1');

    Route::middleware(['auth:sanctum', EnsureAutocadTokenAbility::class, 'throttle:120,1'])->group(function () {
        Route::match(['get', 'post'], '/license/status', [AutocadAuthController::class, 'status']);
        Route::match(['get', 'post'], '/auth/logout', [AutocadAuthController::class, 'logout']);
    });
});

// Top-level API download aliases
Route::get('/sketchup/download', [SketchupDownloadController::class, 'download'])->name('api.sketchup.download');
Route::get('/maxtree/download', [MaxtreeDownloadController::class, 'download'])->name('api.maxtree.download');
Route::get('/autocad/download', [AutocadDownloadController::class, 'download'])->name('api.autocad.download');
Route::get('/maktabat/download', [AutocadDownloadController::class, 'download'])->name('api.maktabat.download');

/*
|--------------------------------------------------------------------------
| V1 Academy Rounds, Links & Enrollment API Routes
|--------------------------------------------------------------------------
*/

// Public and Student Invitation Endpoints
Route::prefix('v1/invitations')->group(function () {
    Route::get('/{token}', [\App\Http\Controllers\Api\V1\Student\InvitationController::class, 'show'])->name('api.v1.invitations.show');
    Route::post('/{token}/enroll', [\App\Http\Controllers\Api\V1\Student\InvitationController::class, 'enroll'])
        ->middleware('auth:sanctum,web')
        ->name('api.v1.invitations.enroll');
});

// Admin V1 Endpoints (Global Supervisor & Scoped Course Admins)
Route::prefix('v1/admin')->middleware(['auth:sanctum,web', \App\Http\Middleware\AdminMiddleware::class])->group(function () {
    // Course Rounds & Course Admins
    Route::get('/courses/{course}/rounds', [\App\Http\Controllers\Api\V1\Admin\RoundController::class, 'index'])->name('api.v1.admin.courses.rounds.index');
    Route::post('/courses/{course}/rounds', [\App\Http\Controllers\Api\V1\Admin\RoundController::class, 'store'])->name('api.v1.admin.courses.rounds.store');
    Route::post('/courses/{course}/admins', [\App\Http\Controllers\Api\V1\Admin\RoundController::class, 'assignAdmin'])->name('api.v1.admin.courses.admins.assign');
    Route::delete('/courses/{course}/admins/{admin}', [\App\Http\Controllers\Api\V1\Admin\RoundController::class, 'removeAdmin'])->name('api.v1.admin.courses.admins.remove');

    // Round Lifecycle & Management
    Route::get('/rounds/{round}', [\App\Http\Controllers\Api\V1\Admin\RoundController::class, 'show'])->name('api.v1.admin.rounds.show');
    Route::put('/rounds/{round}', [\App\Http\Controllers\Api\V1\Admin\RoundController::class, 'update'])->name('api.v1.admin.rounds.update');
    Route::delete('/rounds/{round}', [\App\Http\Controllers\Api\V1\Admin\RoundController::class, 'destroy'])->name('api.v1.admin.rounds.destroy');
    Route::post('/rounds/{round}/activate', [\App\Http\Controllers\Api\V1\Admin\RoundController::class, 'activate'])->name('api.v1.admin.rounds.activate');
    Route::post('/rounds/{round}/close', [\App\Http\Controllers\Api\V1\Admin\RoundController::class, 'close'])->name('api.v1.admin.rounds.close');
    Route::post('/rounds/{round}/reopen', [\App\Http\Controllers\Api\V1\Admin\RoundController::class, 'reopen'])->name('api.v1.admin.rounds.reopen');
    Route::post('/rounds/{round}/archive', [\App\Http\Controllers\Api\V1\Admin\RoundController::class, 'archive'])->name('api.v1.admin.rounds.archive');
    Route::post('/rounds/{round}/restore', [\App\Http\Controllers\Api\V1\Admin\RoundController::class, 'restore'])->name('api.v1.admin.rounds.restore');

    // Invitation Links
    Route::get('/rounds/{round}/invitation-links', [\App\Http\Controllers\Api\V1\Admin\RoundInvitationLinkController::class, 'index'])->name('api.v1.admin.rounds.links.index');
    Route::post('/rounds/{round}/invitation-links', [\App\Http\Controllers\Api\V1\Admin\RoundInvitationLinkController::class, 'store'])->name('api.v1.admin.rounds.links.store');
    Route::get('/invitation-links/{link}', [\App\Http\Controllers\Api\V1\Admin\RoundInvitationLinkController::class, 'show'])->name('api.v1.admin.links.show');
    Route::put('/invitation-links/{link}', [\App\Http\Controllers\Api\V1\Admin\RoundInvitationLinkController::class, 'update'])->name('api.v1.admin.links.update');
    Route::post('/invitation-links/{link}/suspend', [\App\Http\Controllers\Api\V1\Admin\RoundInvitationLinkController::class, 'suspend'])->name('api.v1.admin.links.suspend');
    Route::post('/invitation-links/{link}/reactivate', [\App\Http\Controllers\Api\V1\Admin\RoundInvitationLinkController::class, 'reactivate'])->name('api.v1.admin.links.reactivate');
    Route::post('/invitation-links/{link}/revoke', [\App\Http\Controllers\Api\V1\Admin\RoundInvitationLinkController::class, 'revoke'])->name('api.v1.admin.links.revoke');
    Route::get('/invitation-links/{link}/report', [\App\Http\Controllers\Api\V1\Admin\RoundInvitationLinkController::class, 'report'])->name('api.v1.admin.links.report');

    // Enrollments
    Route::get('/rounds/{round}/enrollments', [\App\Http\Controllers\Api\V1\Admin\RoundEnrollmentController::class, 'index'])->name('api.v1.admin.rounds.enrollments.index');
    Route::post('/rounds/{round}/enrollments', [\App\Http\Controllers\Api\V1\Admin\RoundEnrollmentController::class, 'store'])->name('api.v1.admin.rounds.enrollments.store');
    Route::post('/enrollments/{enrollment}/cancel', [\App\Http\Controllers\Api\V1\Admin\RoundEnrollmentController::class, 'cancel'])->name('api.v1.admin.enrollments.cancel');
    Route::post('/enrollments/{enrollment}/reactivate', [\App\Http\Controllers\Api\V1\Admin\RoundEnrollmentController::class, 'reactivate'])->name('api.v1.admin.enrollments.reactivate');

    // Graduation Projects Admin Review & Management
    Route::get('/rounds/{round}/submissions', [\App\Http\Controllers\Api\V1\Admin\ProjectReviewController::class, 'index'])->name('api.v1.admin.rounds.submissions.index');
    Route::get('/submissions/{submission}', [\App\Http\Controllers\Api\V1\Admin\ProjectReviewController::class, 'show'])->name('api.v1.admin.submissions.show');
    Route::post('/submissions/{submission}/review', [\App\Http\Controllers\Api\V1\Admin\ProjectReviewController::class, 'review'])->name('api.v1.admin.submissions.review');
    Route::post('/submissions/{submission}/extend', [\App\Http\Controllers\Api\V1\Admin\ProjectReviewController::class, 'extend'])->name('api.v1.admin.submissions.extend');
    Route::post('/rounds/{round}/extend-student', [\App\Http\Controllers\Api\V1\Admin\ProjectReviewController::class, 'extendStudent'])->name('api.v1.admin.rounds.extend_student');
    Route::post('/submissions/{submission}/reopen', [\App\Http\Controllers\Api\V1\Admin\ProjectReviewController::class, 'reopen'])->name('api.v1.admin.submissions.reopen');
});

// Student Graduation Project Submission Routes
Route::prefix('v1')->middleware('auth:sanctum,web')->group(function () {
    Route::post('/rounds/{round}/projects', [\App\Http\Controllers\Api\V1\Student\ProjectSubmissionController::class, 'store'])->name('api.v1.student.projects.store');
    Route::get('/submissions/{submission}', [\App\Http\Controllers\Api\V1\Student\ProjectSubmissionController::class, 'show'])->name('api.v1.student.submissions.show');
});

// Public / Protected Project File Assets View
Route::get('v1/projects/files/{fileUuid}', [\App\Http\Controllers\Api\V1\ProjectFileController::class, 'view'])->name('api.v1.projects.files.view');


