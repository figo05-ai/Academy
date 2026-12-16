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

    Route::post('/auth/device', [\App\Http\Controllers\Api\V1\SketchupAuthController::class, 'start'])->middleware('throttle:10,1');
    Route::post('/auth/exchange', [\App\Http\Controllers\Api\V1\SketchupAuthController::class, 'exchange'])->middleware('throttle:30,1');
    Route::middleware(['auth:sanctum', \App\Http\Middleware\EnsureSketchupTokenAbility::class, 'throttle:120,1'])->group(function () {
        Route::get('/license/status', [\App\Http\Controllers\Api\V1\SketchupAuthController::class, 'status']);
        Route::post('/auth/logout', [\App\Http\Controllers\Api\V1\SketchupAuthController::class, 'logout']);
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

// Dynamic Tools CMS public catalog, details and signed installer delivery
Route::get('v1/tools', [\App\Http\Controllers\Api\V1\ToolsPublicController::class, 'index'])->name('api.v1.tools.index');
Route::get('v1/tools/{slug}/preview', [\App\Http\Controllers\Api\V1\ToolsPublicController::class, 'preview'])->name('api.v1.tools.preview');
Route::get('v1/tools/{slug}', [\App\Http\Controllers\Api\V1\ToolsPublicController::class, 'show'])->name('api.v1.tools.show');
Route::get('v1/tools/{slug}/versions/{version}/download', [\App\Http\Controllers\Api\V1\ToolsPublicController::class, 'download'])->name('api.v1.tools.download');

/*
|--------------------------------------------------------------------------
| V1 Academy Rounds, Links & Enrollment API Routes
|--------------------------------------------------------------------------
*/

// Public and Student Invitation Endpoints
Route::prefix('v1/invitations')->group(function () {
    Route::get('/{token}', [\App\Http\Controllers\Api\V1\Student\InvitationController::class, 'show'])->name('api.v1.invitations.show');
    Route::post('/{token}/enroll', [\App\Http\Controllers\Api\V1\Student\InvitationController::class, 'enroll'])
        ->middleware(['auth:sanctum,web', \App\Http\Middleware\EnsureUserIsActive::class])
        ->name('api.v1.invitations.enroll');
});

// Admin V1 Endpoints (Global Supervisor & Scoped Course Admins)
Route::prefix('v1/admin')->middleware(['auth:sanctum,web', \App\Http\Middleware\AdminMiddleware::class])->group(function () {
    // Course Management (CRUD, Sessions & Catalog Comparison)
    Route::get('/courses', [\App\Http\Controllers\Api\V1\Admin\CourseController::class, 'index'])->name('api.v1.admin.courses.index');
    Route::post('/courses', [\App\Http\Controllers\Api\V1\Admin\CourseController::class, 'store'])->name('api.v1.admin.courses.store');
    Route::get('/courses/catalog-compare', [\App\Http\Controllers\Api\V1\Admin\CourseController::class, 'catalogCompare'])->name('api.v1.admin.courses.catalog_compare');
    Route::get('/courses/{course}', [\App\Http\Controllers\Api\V1\Admin\CourseController::class, 'show'])->name('api.v1.admin.courses.show');
    Route::put('/courses/{course}', [\App\Http\Controllers\Api\V1\Admin\CourseController::class, 'update'])->name('api.v1.admin.courses.update');
    Route::delete('/courses/{course}', [\App\Http\Controllers\Api\V1\Admin\CourseController::class, 'destroy'])->name('api.v1.admin.courses.destroy');
    Route::get('/courses/{course}/sessions', [\App\Http\Controllers\Api\V1\Admin\CourseController::class, 'sessions'])->name('api.v1.admin.courses.sessions.index');
    Route::post('/courses/{course}/sessions', [\App\Http\Controllers\Api\V1\Admin\CourseController::class, 'storeSession'])->name('api.v1.admin.courses.sessions.store');
    Route::put('/courses/{course}/sessions/{session}', [\App\Http\Controllers\Api\V1\Admin\CourseController::class, 'updateSession'])->name('api.v1.admin.courses.sessions.update');
    Route::delete('/courses/{course}/sessions/{session}', [\App\Http\Controllers\Api\V1\Admin\CourseController::class, 'destroySession'])->name('api.v1.admin.courses.sessions.destroy');
    Route::post('/courses/{course}/sessions/reorder', [\App\Http\Controllers\Api\V1\Admin\CourseController::class, 'reorderSessions'])->name('api.v1.admin.courses.sessions.reorder');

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
    Route::post('/submissions/{submission}/toggle-publication', [\App\Http\Controllers\Api\V1\Admin\ProjectReviewController::class, 'togglePublication'])->name('api.v1.admin.submissions.toggle_publication');

    // Certificate Management & Issuance
    Route::get('/certificates', [\App\Http\Controllers\Api\V1\Admin\CertificateManagementController::class, 'index'])->name('api.v1.admin.certificates.index');
    Route::get('/certificate-requests', [\App\Http\Controllers\Api\V1\Admin\CertificateManagementController::class, 'listAllRequests'])->name('api.v1.admin.cert_requests.all');
    Route::get('/rounds/{round}/certificate-requests', [\App\Http\Controllers\Api\V1\Admin\CertificateManagementController::class, 'listRequests'])->name('api.v1.admin.rounds.cert_requests.index');
    Route::post('/rounds/{round}/certificates/manual-eligibility', [\App\Http\Controllers\Api\V1\Admin\CertificateManagementController::class, 'manualEligibility'])->name('api.v1.admin.rounds.cert_manual_eligibility');
    Route::post('/rounds/{round}/certificates/exceptions', [\App\Http\Controllers\Api\V1\Admin\CertificateManagementController::class, 'grantException'])->name('api.v1.admin.rounds.cert_exceptions');
    Route::post('/certificate-requests/{certRequest}/issue', [\App\Http\Controllers\Api\V1\Admin\CertificateManagementController::class, 'issue'])->name('api.v1.admin.cert_requests.issue');
    Route::post('/certificates/historical/import', [\App\Http\Controllers\Api\V1\Admin\CertificateManagementController::class, 'importHistorical'])->name('api.v1.admin.certificates.historical.import');
    Route::get('/certificates/claims', [\App\Http\Controllers\Api\V1\Admin\CertificateManagementController::class, 'listClaims'])->name('api.v1.admin.certificates.claims.index');
    Route::post('/certificates/{certificate}/claims/review', [\App\Http\Controllers\Api\V1\Admin\CertificateManagementController::class, 'reviewClaim'])->name('api.v1.admin.certificates.claims.review');
    Route::post('/certificates/{certificate}/reopen-download', [\App\Http\Controllers\Api\V1\Admin\CertificateManagementController::class, 'reopenDownload'])->name('api.v1.admin.certificates.reopen_download');
    Route::post('/users/{student}/correct-english-name', [\App\Http\Controllers\Api\V1\Admin\CertificateManagementController::class, 'correctEnglishName'])->name('api.v1.admin.users.correct_english_name');
    Route::post('/certificates/{certificate}/regenerate-pdf', [\App\Http\Controllers\Api\V1\Admin\CertificateManagementController::class, 'regeneratePdf'])->name('api.v1.admin.certificates.regenerate_pdf');
    Route::post('/certificates/{certificate}/toggle-status', [\App\Http\Controllers\Api\V1\Admin\CertificateManagementController::class, 'toggleStatus'])->name('api.v1.admin.certificates.toggle_status');

    // Certificate PDF Templates
    Route::get('/courses/{course}/certificate-templates', [\App\Http\Controllers\Api\V1\Admin\CertificateTemplateController::class, 'index'])->name('api.v1.admin.courses.cert_templates.index');
    Route::post('/courses/{course}/certificate-templates', [\App\Http\Controllers\Api\V1\Admin\CertificateTemplateController::class, 'store'])->name('api.v1.admin.courses.cert_templates.store');
    Route::get('/certificate-templates/{template}', [\App\Http\Controllers\Api\V1\Admin\CertificateTemplateController::class, 'show'])->name('api.v1.admin.cert_templates.show');
    Route::post('/courses/{course}/certificate-templates/{template}/set-default', [\App\Http\Controllers\Api\V1\Admin\CertificateTemplateController::class, 'setDefault'])->name('api.v1.admin.courses.cert_templates.set_default');

    // Course Questionnaires
    Route::get('/courses/{course}/questionnaires', [\App\Http\Controllers\Api\V1\Admin\AdminQuestionnaireController::class, 'index'])->name('api.v1.admin.courses.questionnaires.index');
    Route::post('/courses/{course}/questionnaires', [\App\Http\Controllers\Api\V1\Admin\AdminQuestionnaireController::class, 'store'])->name('api.v1.admin.courses.questionnaires.store');
    Route::put('/courses/{course}/questionnaires/{question}', [\App\Http\Controllers\Api\V1\Admin\AdminQuestionnaireController::class, 'update'])->name('api.v1.admin.courses.questionnaires.update');
    Route::delete('/courses/{course}/questionnaires/{question}', [\App\Http\Controllers\Api\V1\Admin\AdminQuestionnaireController::class, 'destroy'])->name('api.v1.admin.courses.questionnaires.destroy');
    Route::post('/courses/{course}/questionnaires/reorder', [\App\Http\Controllers\Api\V1\Admin\AdminQuestionnaireController::class, 'reorder'])->name('api.v1.admin.courses.questionnaires.reorder');
    Route::get('/courses/{course}/questionnaires/stats', [\App\Http\Controllers\Api\V1\Admin\AdminQuestionnaireController::class, 'stats'])->name('api.v1.admin.courses.questionnaires.stats');

    // Queue Worker & Failed Jobs Management (Supervisor Only)
    Route::get('/queue/failed-jobs', [\App\Http\Controllers\Api\V1\Admin\QueueManagementController::class, 'index'])->name('api.v1.admin.queue.failed_jobs.index');
    Route::post('/queue/failed-jobs/retry-all', [\App\Http\Controllers\Api\V1\Admin\QueueManagementController::class, 'retryAll'])->name('api.v1.admin.queue.failed_jobs.retry_all');
    Route::post('/queue/failed-jobs/flush', [\App\Http\Controllers\Api\V1\Admin\QueueManagementController::class, 'flush'])->name('api.v1.admin.queue.failed_jobs.flush');
    Route::post('/queue/failed-jobs/{id}/retry', [\App\Http\Controllers\Api\V1\Admin\QueueManagementController::class, 'retry'])->name('api.v1.admin.queue.failed_jobs.retry');
    Route::delete('/queue/failed-jobs/{id}', [\App\Http\Controllers\Api\V1\Admin\QueueManagementController::class, 'forget'])->name('api.v1.admin.queue.failed_jobs.forget');
});

// Student Protected Routes
Route::prefix('v1')->middleware(['auth:sanctum,web', \App\Http\Middleware\EnsureUserIsActive::class])->group(function () {
    Route::get('/rounds/{round}/project', [\App\Http\Controllers\Api\V1\Student\ProjectSubmissionController::class, 'showByRound'])->name('api.v1.student.projects.show_by_round');
    Route::post('/rounds/{round}/projects', [\App\Http\Controllers\Api\V1\Student\ProjectSubmissionController::class, 'store'])->name('api.v1.student.projects.store');
    Route::get('/submissions/{submission}', [\App\Http\Controllers\Api\V1\Student\ProjectSubmissionController::class, 'show'])->name('api.v1.student.submissions.show');

    // Student Certificate Eligibility & Claim (must precede /student/certificates/{certificate})
    Route::get('/student/certificates/eligibility', [\App\Http\Controllers\Api\V1\Student\StudentCertificateEligibilityController::class, 'index'])->name('api.v1.student.certificates.eligibility');
    Route::post('/student/certificates/claim', [\App\Http\Controllers\Api\V1\Student\StudentCertificateEligibilityController::class, 'claim'])->name('api.v1.student.certificates.claim_by_course');

    // In-App Notifications
    Route::get('/notifications', [\App\Http\Controllers\Api\V1\NotificationController::class, 'index'])->name('api.v1.notifications.index');
    Route::post('/notifications/read-all', [\App\Http\Controllers\Api\V1\NotificationController::class, 'markAllRead'])->name('api.v1.notifications.read_all');
    Route::post('/notifications/{notification}/read', [\App\Http\Controllers\Api\V1\NotificationController::class, 'markRead'])->name('api.v1.notifications.read');

    // Student Certificates & Questionnaires
    Route::get('/student/certificates', [\App\Http\Controllers\Api\V1\Student\StudentCertificateController::class, 'index'])->name('api.v1.student.certificates.index');
    Route::get('/student/certificates/{certificate}', [\App\Http\Controllers\Api\V1\Student\StudentCertificateController::class, 'show'])->name('api.v1.student.certificates.show');
    Route::post('/student/certificates/english-name', [\App\Http\Controllers\Api\V1\Student\StudentCertificateController::class, 'submitEnglishName'])->name('api.v1.student.certificates.english_name');
    Route::post('/student/certificates/{certificate}/claim', [\App\Http\Controllers\Api\V1\Student\StudentCertificateController::class, 'submitClaim'])->name('api.v1.student.certificates.claim');
    Route::post('/student/certificates/{certificate}/request-download', [\App\Http\Controllers\Api\V1\Student\StudentCertificateController::class, 'requestDownload'])->name('api.v1.student.certificates.request_download');
    Route::get('/student/certificates/{certificate}/questionnaire', [\App\Http\Controllers\Api\V1\Student\QuestionnaireController::class, 'getQuestions'])->name('api.v1.student.certificates.questionnaire.questions');
    Route::post('/student/certificates/{certificate}/questionnaire', [\App\Http\Controllers\Api\V1\Student\QuestionnaireController::class, 'submit'])->name('api.v1.student.certificates.questionnaire.submit');
});

// Public Verification & Direct Token Download Routes
// Test environments use a much higher rate limit to avoid throttling during
// E2E runs; production keeps the real limits.
$certVerifyThrottle = app()->environment(['testing', 'local']) ? 'throttle:120,1' : 'throttle:20,1';
$certVerifyUuidThrottle = app()->environment(['testing', 'local']) ? 'throttle:120,1' : 'throttle:30,1';
Route::post('v1/certificates/verify', [\App\Http\Controllers\Api\V1\PublicCertificateController::class, 'verifyByNumber'])->middleware($certVerifyThrottle)->name('api.v1.certificates.verify_number');
Route::get('v1/certificates/verify/{uuid}', [\App\Http\Controllers\Api\V1\PublicCertificateController::class, 'verify'])->middleware($certVerifyUuidThrottle)->name('api.v1.certificates.verify');
Route::get('v1/certificates/{certificateUuid}/download', [\App\Http\Controllers\Api\V1\Student\StudentCertificateController::class, 'download'])->name('api.v1.certificates.download');

// Public / Protected Project File Assets View
Route::get('v1/projects/files/{fileUuid}', [\App\Http\Controllers\Api\V1\ProjectFileController::class, 'view'])->name('api.v1.projects.files.view');

// Public Showcase Gallery of Approved Projects
Route::get('v1/gallery/projects', [\App\Http\Controllers\Api\V1\AcademyApiController::class, 'publicGallery'])->name('api.v1.gallery.projects');
Route::get('v1/instructors', function () {
    return response()->json([
        'data' => \App\Models\Instructor::where('is_active', true)->orderBy('id')->get(['id', 'uuid', 'slug', 'name', 'title']),
    ]);
});
Route::get('v1/courses/public', function (\Illuminate\Http\Request $request) {
    $query = \App\Models\Course::with(['instructors:id,uuid,slug,name', 'topics'])
        ->where('is_published', true);
    if ($request->filled('catalog_placement')) {
        $query->where('catalog_placement', $request->string('catalog_placement'));
    }
    if ($request->filled('training_program')) {
        // Program curricula are authored in a fixed order in the catalogue;
        // id order keeps that sequence stable (manual → AutoCAD → …).
        $query->where('training_program', $request->string('training_program'))->orderBy('id');
    } else {
        $query->orderBy('created_at', 'desc');
    }
    $courses = $query->get()->map(function ($course) {
        $imageUrl = null;
        if ($course->image_path) {
            $imageUrl = str_starts_with($course->image_path, 'http')
                ? $course->image_path
                : (str_starts_with($course->image_path, '/')
                    ? $course->image_path
                    : '/storage/' . ltrim($course->image_path, '/'));
        }
        return [
            'uuid' => $course->uuid,
            'title' => $course->title,
            'description' => $course->description,
            'price' => (float) $course->price,
            'image_url' => $imageUrl,
            'catalog_placement' => $course->catalog_placement ?? 'general',
            'training_program' => $course->training_program,
            'delivery_mode' => $course->delivery_mode,
            'has_digital_content' => (bool) ($course->has_digital_content ?? false),
            'instructors' => $course->instructors->map(fn ($i) => [
                'id' => $i->id,
                'uuid' => $i->uuid,
                'slug' => $i->slug,
                'name' => $i->name,
            ])->values(),
            'topics' => $course->topics->map(fn ($topic) => [
                'id' => $topic->id,
                'title' => $topic->title,
                'description' => $topic->description,
                'display_order' => $topic->display_order,
            ])->values(),
        ];
    });
    return response()->json(['data' => $courses]);
});

// Course Content & Legacy Sessions Endpoint
Route::get('v1/courses', [\App\Http\Controllers\Api\V1\AcademyApiController::class, 'publicCourses'])->name('api.v1.courses.index');
Route::get('v1/courses/{course}/content', [\App\Http\Controllers\Api\V1\AcademyApiController::class, 'courseContent'])->name('api.v1.courses.content');

// Next.js Academy Integration Endpoints
$authThrottle = app()->environment(['testing', 'local']) ? 'throttle:120,1' : 'throttle:5,1';

Route::post('v1/auth/login', [\App\Http\Controllers\Api\V1\AcademyApiController::class, 'login'])
    ->middleware($authThrottle)
    ->name('api.v1.auth.login');

Route::post('v1/auth/register', [\App\Http\Controllers\Api\V1\AcademyApiController::class, 'register'])
    ->middleware($authThrottle)
    ->name('api.v1.auth.register');

Route::post('v1/auth/forgot-password', [\App\Http\Controllers\Api\V1\AcademyApiController::class, 'forgotPassword'])
    ->middleware('throttle:5,1')
    ->name('api.v1.auth.forgot_password');

Route::post('v1/auth/reset-password', [\App\Http\Controllers\Api\V1\AcademyApiController::class, 'resetPassword'])
    ->middleware('throttle:5,1')
    ->name('api.v1.auth.reset_password');

Route::middleware(['auth:sanctum,web', \App\Http\Middleware\EnsureUserIsActive::class])->group(function () {
    Route::get('v1/auth/me', [\App\Http\Controllers\Api\V1\AcademyApiController::class, 'me'])->name('api.v1.auth.me');
    Route::put('v1/auth/profile', [\App\Http\Controllers\Api\V1\AcademyApiController::class, 'updateProfile'])->name('api.v1.auth.profile.update');
    Route::post('v1/auth/logout', [\App\Http\Controllers\Api\V1\AcademyApiController::class, 'logout'])->name('api.v1.auth.logout');
    Route::get('v1/student/dashboard', [\App\Http\Controllers\Api\V1\AcademyApiController::class, 'studentDashboard'])->name('api.v1.student.dashboard');

    // CAD Device Authorization (Approved via authenticated web/API session for Next.js)
    Route::get('v1/autocad/auth/device-code/verify', [\App\Http\Controllers\AutocadAuthorizationController::class, 'verifyCode'])->name('api.v1.autocad.device.verify');
    Route::post('v1/autocad/auth/approve', [\App\Http\Controllers\AutocadAuthorizationController::class, 'approve'])->name('api.v1.autocad.device.approve');
    Route::post('v1/autocad/auth/reject', [\App\Http\Controllers\AutocadAuthorizationController::class, 'reject'])->name('api.v1.autocad.device.reject');

    Route::get('v1/sketchup/auth/device-code/verify', [\App\Http\Controllers\SketchupAuthorizationController::class, 'verifyCode'])->name('api.v1.sketchup.device.verify');
    Route::post('v1/sketchup/auth/approve', [\App\Http\Controllers\SketchupAuthorizationController::class, 'approve'])->name('api.v1.sketchup.device.approve');
    Route::post('v1/sketchup/auth/reject', [\App\Http\Controllers\SketchupAuthorizationController::class, 'reject'])->name('api.v1.sketchup.device.reject');

    // Generic tool device authorization, resolved through the selected activation provider.
    Route::get('v1/tools/{slug}/activation/device-code/verify', [\App\Http\Controllers\Api\V1\ToolActivationPublicController::class, 'verify'])->name('api.v1.tools.activation.verify');
    Route::post('v1/tools/{slug}/activation/approve', [\App\Http\Controllers\Api\V1\ToolActivationPublicController::class, 'approve'])->name('api.v1.tools.activation.approve');
    Route::post('v1/tools/{slug}/activation/reject', [\App\Http\Controllers\Api\V1\ToolActivationPublicController::class, 'reject'])->name('api.v1.tools.activation.reject');
});

Route::prefix('v1/admin')->middleware(['auth:sanctum,web', \App\Http\Middleware\AdminMiddleware::class])->group(function () {
    Route::get('/academy/overview', [\App\Http\Controllers\Api\V1\AcademyApiController::class, 'adminOverview'])->name('api.v1.admin.academy.overview');
    Route::get('/courses/{course}/details', [\App\Http\Controllers\Api\V1\AcademyApiController::class, 'courseDetails'])->name('api.v1.admin.courses.details');
    Route::get('/students', [\App\Http\Controllers\Api\V1\AcademyApiController::class, 'studentsList'])->name('api.v1.admin.students.list');
    Route::get('/audit-logs', [\App\Http\Controllers\Api\V1\AcademyApiController::class, 'auditLogs'])->name('api.v1.admin.audit_logs');

    // Unified User Directory, Role Management & CAD/BIM License Administration (Global Supervisor)
    Route::get('/users', [\App\Http\Controllers\Api\V1\Admin\UserManagementController::class, 'index'])->name('api.v1.admin.users.index');
    Route::get('/users/{user}', [\App\Http\Controllers\Api\V1\Admin\UserManagementController::class, 'show'])->name('api.v1.admin.users.show');
    Route::put('/users/{user}', [\App\Http\Controllers\Api\V1\Admin\UserManagementController::class, 'update'])->name('api.v1.admin.users.update');
    Route::post('/users/{user}/toggle-status', [\App\Http\Controllers\Api\V1\Admin\UserManagementController::class, 'toggleStatus'])->name('api.v1.admin.users.toggle_status');
    Route::put('/users/{user}/courses', [\App\Http\Controllers\Api\V1\Admin\UserManagementController::class, 'updateLegacyCourses'])->name('api.v1.admin.users.courses.update');
    Route::put('/users/{user}/assigned-courses', [\App\Http\Controllers\Api\V1\Admin\UserManagementController::class, 'updateAssignedCourses'])->name('api.v1.admin.users.assigned_courses.update');
    Route::put('/users/{user}/autocad-license', [\App\Http\Controllers\Api\V1\Admin\UserManagementController::class, 'updateAutocadLicense'])->name('api.v1.admin.users.autocad_license.update');
    Route::put('/users/{user}/sketchup-license', [\App\Http\Controllers\Api\V1\Admin\UserManagementController::class, 'updateSketchupLicense'])->name('api.v1.admin.users.sketchup_license.update');
    Route::put('/users/{user}/maxtree-license', [\App\Http\Controllers\Api\V1\Admin\UserManagementController::class, 'updateMaxtreeLicense'])->name('api.v1.admin.users.maxtree_license.update');

    // Dynamic Tools CMS
    Route::get('/tools', [\App\Http\Controllers\Api\V1\Admin\ToolsController::class, 'index'])->name('api.v1.admin.tools.index');
    Route::post('/tools', [\App\Http\Controllers\Api\V1\Admin\ToolsController::class, 'store'])->name('api.v1.admin.tools.store');
    Route::post('/tools/reorder', [\App\Http\Controllers\Api\V1\Admin\ToolsController::class, 'reorder'])->name('api.v1.admin.tools.reorder');
    Route::post('/tools/import-legacy', [\App\Http\Controllers\Api\V1\Admin\ToolsController::class, 'importLegacy'])->name('api.v1.admin.tools.import_legacy');
    Route::get('/tools/{tool}', [\App\Http\Controllers\Api\V1\Admin\ToolsController::class, 'show'])->name('api.v1.admin.tools.show');
    Route::put('/tools/{tool}', [\App\Http\Controllers\Api\V1\Admin\ToolsController::class, 'update'])->name('api.v1.admin.tools.update');
    Route::delete('/tools/{tool}', [\App\Http\Controllers\Api\V1\Admin\ToolsController::class, 'destroy'])->name('api.v1.admin.tools.destroy');
    Route::get('/tools/{tool}/preview', [\App\Http\Controllers\Api\V1\Admin\ToolsController::class, 'preview'])->name('api.v1.admin.tools.preview');
    Route::post('/tools/{tool}/publish', [\App\Http\Controllers\Api\V1\Admin\ToolsController::class, 'publish'])->name('api.v1.admin.tools.publish');
    Route::post('/tools/{tool}/unpublish', [\App\Http\Controllers\Api\V1\Admin\ToolsController::class, 'unpublish'])->name('api.v1.admin.tools.unpublish');
    Route::post('/tools/{tool}/archive', [\App\Http\Controllers\Api\V1\Admin\ToolsController::class, 'archive'])->name('api.v1.admin.tools.archive');
    Route::post('/tools/{tool}/restore', [\App\Http\Controllers\Api\V1\Admin\ToolsController::class, 'restore'])->name('api.v1.admin.tools.restore');
    Route::post('/tools/{tool}/versions', [\App\Http\Controllers\Api\V1\Admin\ToolVersionsController::class, 'store'])->name('api.v1.admin.tools.versions.store');
    Route::put('/tools/{tool}/versions/{version}', [\App\Http\Controllers\Api\V1\Admin\ToolVersionsController::class, 'update'])->name('api.v1.admin.tools.versions.update');
    Route::delete('/tools/{tool}/versions/{version}', [\App\Http\Controllers\Api\V1\Admin\ToolVersionsController::class, 'destroy'])->name('api.v1.admin.tools.versions.destroy');
    Route::post('/tools/{tool}/media', [\App\Http\Controllers\Api\V1\Admin\ToolMediaController::class, 'store'])->name('api.v1.admin.tools.media.store');
    Route::post('/tools/{tool}/images/{kind}', [\App\Http\Controllers\Api\V1\Admin\ToolImageController::class, 'store'])->whereIn('kind', ['logo', 'cover'])->name('api.v1.admin.tools.images.store');
    Route::delete('/tools/{tool}/media/{media}', [\App\Http\Controllers\Api\V1\Admin\ToolMediaController::class, 'destroy'])->name('api.v1.admin.tools.media.destroy');
    Route::get('/tools/{tool}/activation', [\App\Http\Controllers\Api\V1\Admin\ToolActivationController::class, 'show'])->name('api.v1.admin.tools.activation.show');
    Route::put('/tools/{tool}/activation', [\App\Http\Controllers\Api\V1\Admin\ToolActivationController::class, 'updateConfig'])->name('api.v1.admin.tools.activation.update');
    Route::put('/tools/{tool}/activation/users/{user}/license', [\App\Http\Controllers\Api\V1\Admin\ToolActivationController::class, 'updateLicense'])->name('api.v1.admin.tools.activation.license.update');
    Route::post('/tools/{tool}/activation/deactivate', [\App\Http\Controllers\Api\V1\Admin\ToolActivationController::class, 'deactivate'])->name('api.v1.admin.tools.activation.deactivate');
    Route::post('/tools/{tool}/activation/reactivate', [\App\Http\Controllers\Api\V1\Admin\ToolActivationController::class, 'reactivate'])->name('api.v1.admin.tools.activation.reactivate');
    Route::post('/tools/{tool}/activation/requests/{requestId}/approve', [\App\Http\Controllers\Api\V1\Admin\ToolActivationController::class, 'approve'])->whereNumber('requestId')->name('api.v1.admin.tools.activation.approve');
    Route::post('/tools/{tool}/activation/requests/{requestId}/reject', [\App\Http\Controllers\Api\V1\Admin\ToolActivationController::class, 'reject'])->whereNumber('requestId')->name('api.v1.admin.tools.activation.reject');
    Route::post('/tools/{tool}/activation/devices/{requestId}/revoke', [\App\Http\Controllers\Api\V1\Admin\ToolActivationController::class, 'revokeDevice'])->whereNumber('requestId')->name('api.v1.admin.tools.activation.revoke');
});
