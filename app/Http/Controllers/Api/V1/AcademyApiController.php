<?php

namespace App\Http\Controllers\Api\V1;

use App\Models\AuditLog;
use App\Models\Certificate;
use App\Models\CertificateRequest;
use App\Models\CertificateTemplate;
use App\Models\Course;
use App\Models\Project;
use App\Models\QuestionnaireQuestion;
use App\Models\QuestionnaireSubmission;
use App\Models\Round;
use App\Models\RoundEnrollment;
use App\Models\RoundInvitationLink;
use App\Models\Session;
use App\Models\StudentProjectSubmission;
use App\Models\User;
use App\Services\UserServices\UserLifeCycleService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Routing\Controller;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\ValidationException;

class AcademyApiController extends Controller
{
    /**
     * Authenticate user and issue a Sanctum bearer token.
     */
    public function login(Request $request): JsonResponse
    {
        $credentials = $request->validate([
            'email' => 'required|email',
            'password' => 'required|string',
        ]);

        $user = User::whereRaw('LOWER(email) = ?', [strtolower(trim($credentials['email']))])->first();

        if (! $user || ! Hash::check($credentials['password'], $user->password)) {
            throw ValidationException::withMessages([
                'email' => ['البريد الإلكتروني أو كلمة المرور غير صحيحة.'],
            ]);
        }

        if (! $user->is_active) {
            return response()->json([
                'success' => false,
                'message' => 'هذا الحساب معطل. يرجى التواصل مع إدارة الأكاديمية.',
            ], 403);
        }

        $token = $this->createBrowserToken($user);

        return response()->json([
            'success' => true,
            'token' => $token,
            'user' => [
                'uuid' => $user->uuid,
                'name' => $user->name,
                'email' => $user->email,
                'is_admin' => (bool) $user->is_admin,
                'is_supervisor' => (bool) $user->isSupervisor(),
                'can_manage_tools' => $user->canManageTools(),
            ],
        ]);
    }

    /**
     * Register a new student account.
     */
    public function register(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'name' => 'required|string|max:255',
            'email' => 'required|email|max:255|unique:users,email',
            'password' => 'required|string|min:8|confirmed',
            'official_english_name' => 'nullable|string|max:255',
        ], [
            'name.required' => 'الاسم الكامل مطلوب.',
            'email.required' => 'البريد الإلكتروني مطلوب.',
            'email.email' => 'يرجى إدخال بريد إلكتروني صحيح.',
            'email.unique' => 'هذا البريد الإلكتروني مسجل بالفعل لدينا.',
            'password.required' => 'كلمة المرور مطلوبة.',
            'password.min' => 'يجب ألا تقل كلمة المرور عن 8 أحرف.',
            'password.confirmed' => 'تأكيد كلمة المرور غير متطابق.',
        ]);

        $user = User::forceCreate([
            'name' => trim($validated['name']),
            'email' => strtolower(trim($validated['email'])),
            'password' => Hash::make($validated['password']),
            'official_english_name' => ! empty($validated['official_english_name']) ? trim($validated['official_english_name']) : null,
            'is_admin' => false,
            'is_supervisor' => false,
            'can_manage_tools' => false,
            'is_active' => true,
        ]);

        app(\App\Services\ConsentOutboxService::class)->recordConsent(
            $user,
            'terms_and_privacy',
            [
                'action' => 'student_registration',
                'email' => $user->email,
                'terms_version' => '1.0',
            ],
            $request->ip(),
            $request->userAgent()
        );

        $token = $this->createBrowserToken($user);

        return response()->json([
            'success' => true,
            'message' => 'تم إنشاء حسابك في أكاديمية المكتب الفني بنجاح.',
            'token' => $token,
            'user' => [
                'uuid' => $user->uuid,
                'name' => $user->name,
                'email' => $user->email,
                'is_admin' => false,
                'is_supervisor' => false,
            ],
        ], 201);
    }

    /**
     * Browser-facing tokens inherit the configured session lifetime so the BFF
     * cannot keep a first-party login alive indefinitely.
     */
    private function createBrowserToken(User $user): string
    {
        $expiresAt = now()->addMinutes((int) config('session.lifetime', 120));

        return $user->createToken('academy-nextjs', ['academy:web'], $expiresAt)->plainTextToken;
    }

    /**
     * Update student profile.
     */
    public function updateProfile(Request $request): JsonResponse
    {
        $user = $request->user();

        $validated = $request->validate([
            'name' => 'sometimes|required|string|max:255',
            'official_english_name' => 'nullable|string|max:255',
            'current_password' => 'required_with:new_password|string',
            'new_password' => 'nullable|string|min:8|confirmed',
        ], [
            'current_password.required_with' => 'يرجى إدخال كلمة المرور الحالية لتأكيد التغيير.',
            'new_password.min' => 'يجب ألا تقل كلمة المرور الجديدة عن 8 أحرف.',
            'new_password.confirmed' => 'تأكيد كلمة المرور الجديدة غير متطابق.',
        ]);

        if (isset($validated['new_password'])) {
            if (! Hash::check($validated['current_password'], $user->password)) {
                throw ValidationException::withMessages([
                    'current_password' => ['كلمة المرور الحالية غير صحيحة.'],
                ]);
            }
            $user->password = Hash::make($validated['new_password']);
        }

        if (isset($validated['name'])) {
            $user->name = trim($validated['name']);
        }

        if (array_key_exists('official_english_name', $validated)) {
            if ($user->is_english_name_locked && $user->official_english_name !== $validated['official_english_name']) {
                throw ValidationException::withMessages([
                    'official_english_name' => ['تم تثبيت واعتماد الاسم الإنجليزي مسبقاً في الشهادات المعتمدة ولا يمكن تعديله إلا عبر المشرف العام.'],
                ]);
            }
            $user->official_english_name = $validated['official_english_name'] ? trim($validated['official_english_name']) : null;
        }

        $user->save();

        return response()->json([
            'success' => true,
            'message' => 'تم تحديث بياناتك الشخصية بنجاح.',
            'user' => [
                'uuid' => $user->uuid,
                'name' => $user->name,
                'email' => $user->email,
                'official_english_name' => $user->official_english_name,
                'is_english_name_locked' => (bool) $user->is_english_name_locked,
                'is_admin' => (bool) $user->is_admin,
                'is_supervisor' => (bool) $user->isSupervisor(),
            ],
        ]);
    }

    /**
     * Request a password reset token.
     */
    public function forgotPassword(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'email' => 'required|email',
        ]);

        $user = User::where('email', strtolower(trim($validated['email'])))->first();

        if (! $user) {
            return response()->json([
                'success' => true,
                'message' => 'إذا كان البريد الإلكتروني مسجلاً لدينا، فستتلقى رمز استعادة كلمة المرور.',
            ]);
        }

        $token = strtoupper(bin2hex(random_bytes(3)));

        DB::table('password_reset_tokens')->updateOrInsert(
            ['email' => $user->email],
            [
                'token' => Hash::make($token),
                'created_at' => now(),
            ]
        );

        return response()->json([
            'success' => true,
            'message' => 'تم إنشاء رمز استعادة كلمة المرور بنجاح.',
            'reset_code' => app()->environment('local', 'testing') ? $token : null,
        ]);
    }

    /**
     * Reset password using token/code.
     */
    public function resetPassword(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'email' => 'required|email',
            'token' => 'required|string',
            'password' => 'required|string|min:8|confirmed',
        ], [
            'password.min' => 'يجب ألا تقل كلمة المرور عن 8 أحرف.',
            'password.confirmed' => 'تأكيد كلمة المرور غير متطابق.',
        ]);

        $record = DB::table('password_reset_tokens')
            ->where('email', strtolower(trim($validated['email'])))
            ->first();

        if (! $record || ! Hash::check($validated['token'], $record->token)) {
            throw ValidationException::withMessages([
                'token' => ['رمز الاستعادة غير صحيح أو انتهت صلاحيته.'],
            ]);
        }

        if (\Illuminate\Support\Carbon::parse($record->created_at)->addHours(2)->isPast()) {
            DB::table('password_reset_tokens')->where('email', $record->email)->delete();
            throw ValidationException::withMessages([
                'token' => ['انتهت صلاحية رمز الاستعادة (صالح لمدة ساعتين). يرجى طلب رمز جديد.'],
            ]);
        }

        $user = User::where('email', $record->email)->firstOrFail();
        if (! $user->is_active) {
            DB::table('password_reset_tokens')->where('email', $record->email)->delete();
            throw ValidationException::withMessages([
                'email' => ['هذا الحساب معطل. يرجى التواصل مع إدارة الأكاديمية.'],
            ]);
        }

        $user->password = Hash::make($validated['password']);
        $user->save();
        $user->tokens()->delete();

        DB::table('password_reset_tokens')->where('email', $record->email)->delete();

        return response()->json([
            'success' => true,
            'message' => 'تم تغيير كلمة المرور بنجاح. يمكنك الآن تسجيل الدخول بحسابك.',
        ]);
    }

    /**
     * Return authenticated user profile.
     */
    public function me(Request $request): JsonResponse
    {
        $user = $request->user();

        return response()->json([
            'user' => [
                'uuid' => $user->uuid,
                'name' => $user->name,
                'email' => $user->email,
                'is_admin' => (bool) $user->is_admin,
                'is_supervisor' => (bool) $user->isSupervisor(),
                'can_manage_tools' => $user->canManageTools(),
                'official_english_name' => $user->official_english_name,
                'is_english_name_locked' => (bool) $user->is_english_name_locked,
            ],
        ]);
    }

    /**
     * Invalidate current authentication token / session.
     */
    public function logout(Request $request): JsonResponse
    {
        $user = $request->user();

        if ($user && $user->currentAccessToken()) {
            $user->currentAccessToken()->delete();
        }

        return response()->json([
            'success' => true,
            'message' => 'تم تسجيل الخروج بنجاح وإلغاء الجلسة.',
        ]);
    }

    /**
     * Student Academy Dashboard Data.
     */
    public function studentDashboard(Request $request, UserLifeCycleService $userService): JsonResponse
    {
        $user = $request->user();

        $roundEnrollments = $user->roundEnrollments()
            ->with([
                'round.course',
                'round.projectRequirement',
            ])
            ->latest('enrolled_at')
            ->get()
            ->map(function ($enrollment) {
                $round = $enrollment->round;
                $course = $round?->course;
                $projectReq = $round?->projectRequirement;

                return [
                    'uuid' => $enrollment->uuid,
                    'status' => $enrollment->status,
                    'cancellation_reason' => $enrollment->cancellation_reason,
                    'enrolled_at' => $enrollment->enrolled_at?->toIso8601String(),
                    'round' => $round ? [
                        'uuid' => $round->uuid,
                        'round_number' => $round->round_number,
                        'title' => $round->title,
                        'type' => $round->type,
                        'status' => $round->status,
                        'capacity' => $round->capacity,
                        'enrolled_count' => $round->enrolled_count,
                        'start_date' => $round->start_date?->toIso8601String(),
                        'end_date' => $round->end_date?->toIso8601String(),
                        'is_project_required' => (bool) $round->is_project_required,
                        'is_draft' => $round->isDraft(),
                        'is_active' => $round->isActive(),
                        'is_closed' => $round->isClosed(),
                        'is_archived' => $round->isArchived(),
                        'project_requirement' => $projectReq ? [
                            'title' => $projectReq->title,
                            'required_images_count' => $projectReq->required_images_count,
                            'max_optional_images_count' => $projectReq->max_optional_images_count,
                            'max_resubmissions' => $projectReq->max_resubmissions,
                            'grace_period_ends_at' => $projectReq->grace_period_ends_at?->toIso8601String(),
                            'is_grace_period_active' => $projectReq->grace_period_ends_at ? now()->lt($projectReq->grace_period_ends_at) : false,
                        ] : null,
                    ] : null,
                    'course' => $course ? [
                        'uuid' => $course->uuid,
                        'title' => $course->title,
                    ] : null,
                ];
            });

        // Load the legacy catalogue once and derive the aggregate counters from
        // the same collection. The previous implementation ran a Session query
        // plus the completed-session query inside the map (an N+1).
        $legacyCourseRows = $user->courses()->withCount('sessions')->get();
        $activeCoursesCount = $legacyCourseRows
            ->filter(fn ($course) => ($course->pivot->status ?? 'active') === 'active')
            ->count();
        $completedSessionsCount = DB::table('session_user')
            ->where('user_id', $user->id)
            ->where('is_completed', 1)
            ->pluck('session_id')
            ->count();

        $legacyCourses = $legacyCourseRows->map(function ($c) use ($completedSessionsCount) {
            return [
                'uuid' => $c->uuid,
                'title' => $c->title,
                'description' => $c->description,
                'image_url' => $c->image_path ? '/storage/' . ltrim($c->image_path, '/') : null,
                'status' => $c->pivot->status ?? 'active',
                'sessions_count' => $c->sessions_count,
                'completed_sessions_count' => $completedSessionsCount,
            ];
        });

        return response()->json([
            'student' => [
                'uuid' => $user->uuid,
                'name' => $user->name,
                'email' => $user->email,
            ],
            'round_enrollments' => $roundEnrollments,
            'legacy_courses' => $legacyCourses,
            'stats' => [
                'enrolled_rounds_count' => $roundEnrollments->count(),
                'active_courses_count' => $activeCoursesCount,
                'overall_progress_percentage' => 0,
            ],
        ]);
    }

    /**
     * Admin Academy Overview Stats & Courses List.
     */
    public function adminOverview(Request $request): JsonResponse
    {
        $user = $request->user();
        $isSupervisor = $user->isSupervisor();
        $assignedCourseIds = $isSupervisor ? collect() : $user->assignedCourses()->pluck('courses.id');

        // 1. Courses metrics
        $coursesQuery = Course::query();
        if (! $isSupervisor) {
            $coursesQuery->whereIn('courses.id', $assignedCourseIds);
        }
        $totalCourses = (clone $coursesQuery)->count();
        $coursesWithActiveRounds = (clone $coursesQuery)->whereHas('rounds', fn ($q) => $q->where('status', 'active'))->count();
        $coursesWithoutRounds = (clone $coursesQuery)->whereDoesntHave('rounds')->count();

        // 2. Rounds metrics
        $roundsQuery = Round::query();
        if (! $isSupervisor) {
            $roundsQuery->whereIn('course_id', $assignedCourseIds);
        }
        $totalRounds = (clone $roundsQuery)->count();
        $activeRounds = (clone $roundsQuery)->where('status', 'active')->count();
        $draftRounds = (clone $roundsQuery)->where('status', 'draft')->count();
        $closedRounds = (clone $roundsQuery)->where('status', 'closed')->count();
        $archivedRounds = (clone $roundsQuery)->where('status', 'archived')->count();

        // 3. Students metrics
        $scopedRoundIds = (clone $roundsQuery)->pluck('id');
        $roundStudentsCount = RoundEnrollment::whereIn('round_id', $scopedRoundIds)
            ->where('status', 'active')
            ->distinct('user_id')
            ->count('user_id');

        if ($isSupervisor) {
            $legacyStudentsCount = DB::table('course_user')->where('status', 'active')->distinct('user_id')->count('user_id');
            $totalRegisteredStudents = User::where('is_admin', false)->count();
        } else {
            $legacyStudentsCount = DB::table('course_user')
                ->whereIn('course_id', $assignedCourseIds)
                ->where('status', 'active')
                ->distinct('user_id')
                ->count('user_id');
            $totalRegisteredStudents = $roundStudentsCount + $legacyStudentsCount;
        }

        $totalCapacity = (clone $roundsQuery)->where('status', 'active')->sum('capacity');
        $activeEnrolled = (clone $roundsQuery)->where('status', 'active')->sum('enrolled_count');
        $occupancyPct = $totalCapacity > 0 ? (int) round(($activeEnrolled / $totalCapacity) * 100) : 0;

        // 4. Graduation Projects metrics
        $submissionsQuery = StudentProjectSubmission::whereIn('round_id', $scopedRoundIds);
        $pendingProjectReviews = (clone $submissionsQuery)->whereIn('status', ['submitted', 'under_review', 'resubmitted'])->count();
        $approvedProjects = (clone $submissionsQuery)->where('status', 'approved')->count();
        $publishedProjects = (clone $submissionsQuery)->where('is_published_to_works', true)->count();
        $changesRequestedProjects = (clone $submissionsQuery)->where('status', 'rejected')->count();

        // 5. Certificates & Claims metrics
        $certRequestsQuery = CertificateRequest::whereIn('round_id', $scopedRoundIds);
        $pendingCertRequests = (clone $certRequestsQuery)->whereIn('status', ['awaiting_english_name', 'approved', 'processing'])->count();
        $certificatesQuery = Certificate::whereIn('round_id', $scopedRoundIds);
        $issuedCertificates = (clone $certificatesQuery)->where('is_active', true)->count();

        $historicalClaimsQuery = Certificate::where('is_historical', true);
        if (! $isSupervisor) {
            $historicalClaimsQuery->whereIn('course_id', $assignedCourseIds);
        }
        $pendingHistoricalClaims = (clone $historicalClaimsQuery)->where('claim_status', 'pending_approval')->count();
        $approvedHistoricalClaims = (clone $historicalClaimsQuery)->where('claim_status', 'approved')->count();

        // 6. Questionnaires metrics
        $questionnairesQuery = QuestionnaireSubmission::query();
        if (! $isSupervisor) {
            $questionnairesQuery->whereIn('course_id', $assignedCourseIds);
        }
        $totalQuestionnaireSubmissions = (clone $questionnairesQuery)->count();

        // 7. Operational Warnings / Action Items
        $warnings = [];
        if ($pendingProjectReviews > 0) {
            $warnings[] = [
                'type' => 'warning',
                'severity' => 'high',
                'icon' => 'fa-laptop-file',
                'title' => 'مشاريع تخرج بانتظار المراجعة والاعتماد',
                'description' => "يوجد {$pendingProjectReviews} مشروع تخرج تم تسليمه ويتطلب قرار المراجعة.",
                'count' => $pendingProjectReviews,
                'link' => '/admin/academy/courses',
            ];
        }
        if ($pendingCertRequests > 0) {
            $warnings[] = [
                'type' => 'warning',
                'severity' => 'high',
                'icon' => 'fa-award',
                'title' => 'طلبات إصدار شهادات معلقة',
                'description' => "يوجد {$pendingCertRequests} طلب إصدار شهادة تخرج معلق يتطلب الاعتماد.",
                'count' => $pendingCertRequests,
                'link' => '/admin/academy/certificates',
            ];
        }
        if ($pendingHistoricalClaims > 0) {
            $warnings[] = [
                'type' => 'info',
                'severity' => 'medium',
                'icon' => 'fa-clock-rotate-left',
                'title' => 'مطالبات شهادات سابقة تتطلب التحقق',
                'description' => "يوجد {$pendingHistoricalClaims} مطالبة بشهادة قديمة مرفوعة بانتظار التحقق.",
                'count' => $pendingHistoricalClaims,
                'link' => '/admin/academy/certificates',
            ];
        }

        // Check for rounds reaching capacity (>= 90%)
        $nearCapacityRounds = (clone $roundsQuery)
            ->where('status', 'active')
            ->where('capacity', '>', 0)
            ->whereRaw('enrolled_count >= (capacity * 0.9)')
            ->get();
        foreach ($nearCapacityRounds as $ncr) {
            $warnings[] = [
                'type' => 'notice',
                'severity' => 'medium',
                'icon' => 'fa-triangle-exclamation',
                'title' => "الدفعة {$ncr->round_number} قاربت على الامتلاء",
                'description' => "نسبة الإشغال في \"{$ncr->title}\" بلغت " . round(($ncr->enrolled_count / $ncr->capacity) * 100) . "% ({$ncr->enrolled_count}/{$ncr->capacity}).",
                'count' => $ncr->capacity - $ncr->enrolled_count,
                'link' => "/admin/academy/rounds/{$ncr->uuid}",
            ];
        }

        // 8. Recent Administrative Actions (Audit Logs)
        $auditLogsQuery = AuditLog::with('admin:id,uuid,name,email')->latest('created_at');
        if (! $isSupervisor) {
            $enrollmentIds = RoundEnrollment::whereIn('round_id', $scopedRoundIds)->pluck('id');
            $linkIds = RoundInvitationLink::whereIn('round_id', $scopedRoundIds)->pluck('id');
            $submissionIds = StudentProjectSubmission::whereIn('round_id', $scopedRoundIds)->pluck('id');
            $certIds = Certificate::whereIn('course_id', $assignedCourseIds)->pluck('id');
            $certRequestIds = CertificateRequest::whereIn('round_id', $scopedRoundIds)->pluck('id');
            $templateIds = CertificateTemplate::whereIn('course_id', $assignedCourseIds)->pluck('id');

            $auditLogsQuery->where(function ($q) use (
                $assignedCourseIds,
                $scopedRoundIds,
                $enrollmentIds,
                $linkIds,
                $submissionIds,
                $certIds,
                $certRequestIds,
                $templateIds
            ) {
                $q->where(fn ($sub) => $sub->where('entity_type', 'Course')->whereIn('entity_id', $assignedCourseIds))
                    ->orWhere(fn ($sub) => $sub->where('entity_type', 'Round')->whereIn('entity_id', $scopedRoundIds))
                    ->orWhere(fn ($sub) => $sub->where('entity_type', 'RoundEnrollment')->whereIn('entity_id', $enrollmentIds))
                    ->orWhere(fn ($sub) => $sub->where('entity_type', 'RoundInvitationLink')->whereIn('entity_id', $linkIds))
                    ->orWhere(fn ($sub) => $sub->where('entity_type', 'StudentProjectSubmission')->whereIn('entity_id', $submissionIds))
                    ->orWhere(fn ($sub) => $sub->where('entity_type', 'Certificate')->whereIn('entity_id', $certIds))
                    ->orWhere(fn ($sub) => $sub->where('entity_type', 'CertificateRequest')->whereIn('entity_id', $certRequestIds))
                    ->orWhere(fn ($sub) => $sub->where('entity_type', 'CertificateTemplate')->whereIn('entity_id', $templateIds));
            });
        }

        $recentAuditLogs = $auditLogsQuery
            ->limit(10)
            ->get()
            ->map(function ($log) {
                return [
                    'uuid' => $log->uuid,
                    'action' => $log->action,
                    'entity_type' => $log->entity_type,
                    'admin_name' => $log->admin?->name ?? 'مسؤول النظام',
                    'created_at' => $log->created_at?->toIso8601String(),
                    'created_at_human' => $log->created_at?->diffForHumans(),
                ];
            });

        // 9. Courses list summary. Round-student counts are aggregated once
        // instead of running two extra queries for every course.
        $courseList = $coursesQuery->withCount([
            'rounds',
            'rounds as active_rounds_count' => fn ($q) => $q->where('status', 'active'),
            'rounds as draft_rounds_count' => fn ($q) => $q->where('status', 'draft'),
            'rounds as closed_rounds_count' => fn ($q) => $q->where('status', 'closed'),
            'rounds as archived_rounds_count' => fn ($q) => $q->where('status', 'archived'),
            'sessions as sessions_count',
            'users as legacy_students_count' => fn ($q) => $q->where('course_user.status', 'active'),
        ])->latest()->get();

        $roundStudentCounts = RoundEnrollment::query()
            ->join('rounds', 'rounds.id', '=', 'round_enrollments.round_id')
            ->whereIn('rounds.course_id', $courseList->pluck('id'))
            ->where('round_enrollments.status', 'active')
            ->selectRaw('rounds.course_id as course_id, COUNT(DISTINCT round_enrollments.user_id) as students')
            ->groupBy('rounds.course_id')
            ->pluck('students', 'course_id');

        $courses = $courseList->map(function ($c) use ($roundStudentCounts) {
            $roundStudents = (int) ($roundStudentCounts[$c->id] ?? 0);

            $imageUrl = null;
            if ($c->image_path) {
                $imageUrl = str_starts_with($c->image_path, 'http')
                    ? $c->image_path
                    : (str_starts_with($c->image_path, '/') ? $c->image_path : '/storage/' . ltrim($c->image_path, '/'));
            }

            return [
                'uuid' => $c->uuid,
                'title' => $c->title,
                'description' => $c->description,
                'price' => (float) $c->price,
                'image_url' => $imageUrl,
                'rounds_count' => $c->rounds_count,
                'active_rounds_count' => $c->active_rounds_count,
                'draft_rounds_count' => $c->draft_rounds_count,
                'closed_rounds_count' => $c->closed_rounds_count,
                'archived_rounds_count' => $c->archived_rounds_count,
                'sessions_count' => $c->sessions_count,
                'legacy_students_count' => $c->legacy_students_count,
                'round_students_count' => $roundStudents,
                'total_students_count' => (int) $c->legacy_students_count + $roundStudents,
            ];
        });

        // 10. System Health & Operational Monitoring
        $dbStart = microtime(true);
        $dbConnected = true;
        $dbName = config('database.connections.mysql.database');
        try {
            DB::connection()->getPdo();
        } catch (\Throwable) {
            $dbConnected = false;
        }
        $dbLatencyMs = round((microtime(true) - $dbStart) * 1000, 1);

        $storageWritable = is_writable(storage_path('app/public'));

        $pendingJobs = DB::table('jobs')->count();
        $failedJobs = DB::table('failed_jobs')->count();

        // "Active" here means usable right now: enabled AND not expired.
        // Counting only is_active previously included expired licences in the
        // operational dashboard even though activation endpoints reject them.
        $now = now();
        $licenseStats = function (string $table) use ($now): array {
            $row = DB::table($table)->selectRaw(
                'COUNT(*) as total,
                 SUM(CASE WHEN is_active = 1 AND (expires_at IS NULL OR expires_at >= ?) THEN 1 ELSE 0 END) as valid,
                 SUM(CASE WHEN is_active = 1 AND expires_at IS NOT NULL AND expires_at < ? THEN 1 ELSE 0 END) as expired',
                [$now, $now]
            )->first();

            return [
                'valid' => (int) ($row->valid ?? 0),
                'expired' => (int) ($row->expired ?? 0),
                'total' => (int) ($row->total ?? 0),
            ];
        };

        $autocadStats = $licenseStats('autocad_licenses');
        $sketchupStats = $licenseStats('sketchup_licenses');
        $maxtreeStats = $licenseStats('maxtree_licenses');

        $activeCadLicenses = [
            'autocad' => $autocadStats['valid'],
            'sketchup' => $sketchupStats['valid'],
            'maxtree' => $maxtreeStats['valid'],
        ];
        $expiredCadLicenses = [
            'autocad' => $autocadStats['expired'],
            'sketchup' => $sketchupStats['expired'],
            'maxtree' => $maxtreeStats['expired'],
        ];
        $totalCadLicenses = [
            'autocad' => $autocadStats['total'],
            'sketchup' => $sketchupStats['total'],
            'maxtree' => $maxtreeStats['total'],
        ];

        $cadStatus = array_sum($activeCadLicenses) === 0
            ? 'down'
            : (in_array(0, $activeCadLicenses, true) ? 'degraded' : 'operational');

        $systemHealth = [
            'database' => [
                'status' => $dbConnected ? 'healthy' : 'down',
                'name' => $dbName,
                'latency_ms' => $dbLatencyMs,
            ],
            'storage' => [
                'status' => $storageWritable ? 'healthy' : 'read_only',
                'disk' => 'public',
            ],
            'queue_worker' => [
                'status' => $failedJobs > 0 ? 'warning' : 'healthy',
                'pending_jobs' => $pendingJobs,
                'failed_jobs' => $failedJobs,
            ],
            'cad_licensing' => [
                'status' => $cadStatus,
                'active_licenses' => $activeCadLicenses,
                'expired_licenses' => $expiredCadLicenses,
                'total_licenses' => $totalCadLicenses,
            ],
            'runtime' => [
                'php_version' => PHP_VERSION,
                'laravel_version' => app()->version(),
                'memory_usage_mb' => round(memory_get_usage(true) / 1024 / 1024, 1),
            ],
        ];

        return response()->json([
            'is_supervisor' => (bool) $isSupervisor,
            'stats' => [
                // Rounds
                'total_rounds' => $totalRounds,
                'active_rounds' => $activeRounds,
                'draft_rounds' => $draftRounds,
                'closed_rounds' => $closedRounds,
                'archived_rounds' => $archivedRounds,
                // Courses
                'total_courses' => $totalCourses,
                'courses_with_active_rounds' => $coursesWithActiveRounds,
                'courses_without_rounds' => $coursesWithoutRounds,
                // Students & Capacity
                'round_students_count' => $roundStudentsCount,
                'legacy_students_count' => $legacyStudentsCount,
                'total_students' => $roundStudentsCount + $legacyStudentsCount,
                'total_registered_students' => $totalRegisteredStudents,
                'total_capacity' => $totalCapacity,
                'active_enrolled' => $activeEnrolled,
                'occupancy_pct' => $occupancyPct,
                // Projects
                'pending_project_reviews' => $pendingProjectReviews,
                'approved_projects' => $approvedProjects,
                'published_projects' => $publishedProjects,
                'changes_requested_projects' => $changesRequestedProjects,
                // Certificates
                'pending_certificate_requests' => $pendingCertRequests,
                'issued_certificates' => $issuedCertificates,
                'pending_historical_claims' => $pendingHistoricalClaims,
                'approved_historical_claims' => $approvedHistoricalClaims,
                // Questionnaires
                'total_questionnaire_submissions' => $totalQuestionnaireSubmissions,
            ],
            'warnings' => $warnings,
            'recent_audit_logs' => $recentAuditLogs,
            'courses' => $courses,
            'system_health' => $systemHealth,
        ]);
    }

    /**
     * Audit logs list endpoint for administrators.
     */
    public function auditLogs(Request $request): JsonResponse
    {
        $user = $request->user();
        if (! $user->isSupervisor()) {
            return response()->json([
                'message' => 'سجل التدقيق متاح فقط للمشرف العام.',
            ], 403);
        }

        $query = AuditLog::with('admin:id,uuid,name,email')->latest('created_at');

        if ($request->filled('action')) {
            $query->where('action', $request->input('action'));
        }

        if ($request->filled('search')) {
            $search = trim($request->input('search'));
            $query->where(function ($q) use ($search) {
                $q->where('action', 'like', "%{$search}%")
                    ->orWhere('entity_type', 'like', "%{$search}%")
                    ->orWhere('ip_address', 'like', "%{$search}%")
                    ->orWhereHas('admin', function ($aq) use ($search) {
                        $aq->where('name', 'like', "%{$search}%")
                            ->orWhere('email', 'like', "%{$search}%");
                    });
            });
        }

        $perPage = (int) $request->input('per_page', 10);
        $paginator = $query->paginate($perPage);

        $logs = collect($paginator->items())->map(function ($log) {
            return [
                'uuid' => $log->uuid,
                'action' => $log->action,
                'entity_type' => $log->entity_type,
                'entity_id' => $log->entity_id,
                'old_values' => $log->old_values,
                'new_values' => $log->new_values,
                'ip_address' => $log->ip_address,
                'admin' => $log->admin ? [
                    'uuid' => $log->admin->uuid,
                    'name' => $log->admin->name,
                    'email' => $log->admin->email,
                ] : null,
                'created_at' => $log->created_at?->toIso8601String(),
                'created_at_human' => $log->created_at?->diffForHumans(),
            ];
        });

        return response()->json([
            'logs' => $logs,
            'meta' => [
                'current_page' => $paginator->currentPage(),
                'last_page' => $paginator->lastPage(),
                'per_page' => $paginator->perPage(),
                'total' => $paginator->total(),
            ],
            'actions' => AuditLog::distinct()->pluck('action')->filter()->values(),
        ]);
    }

    /**
     * Course details with assigned admins and candidate admins for selection.
     */
    public function courseDetails(Request $request, Course $course): JsonResponse
    {
        Gate::authorize('view', $course);

        $course->load('assignedAdmins');
        $candidateAdmins = $request->user()->isSupervisor()
            ? User::where('is_admin', true)->get()->map(fn ($u) => [
                'uuid' => $u->uuid,
                'name' => $u->name,
                'email' => $u->email,
            ])
            : [];

        return response()->json([
            'course' => [
                'uuid' => $course->uuid,
                'title' => $course->title,
                'description' => $course->description,
                'assigned_admins' => $course->assignedAdmins->map(fn ($a) => [
                    'uuid' => $a->uuid,
                    'name' => $a->name,
                    'email' => $a->email,
                ]),
            ],
            'candidate_admins' => $candidateAdmins,
        ]);
    }

    /**
     * List student accounts scoped to round/course context with search and pagination.
     */
    public function studentsList(Request $request): JsonResponse
    {
        $user = $request->user();
        $validated = $request->validate([
            'round_uuid' => 'nullable|uuid',
            'course_uuid' => 'nullable|uuid',
            'search' => 'nullable|string|max:100',
            'per_page' => 'nullable|integer|min:1|max:100',
        ]);

        if (! empty($validated['round_uuid'])) {
            $round = Round::where('uuid', $validated['round_uuid'])->firstOrFail();
            Gate::authorize('viewAny', [RoundEnrollment::class, $round]);
        } elseif (! empty($validated['course_uuid'])) {
            $course = Course::where('uuid', $validated['course_uuid'])->firstOrFail();
            Gate::authorize('view', $course);
        } elseif (! $user->isSupervisor()) {
            return response()->json([
                'message' => 'يجب تحديد الكورس أو الدفعة لعرض قائمة الطلاب ضمن نطاق صلاحياتك.',
            ], 403);
        }

        $query = User::where('is_admin', false)
            ->select(['uuid', 'name', 'email'])
            ->orderBy('name');

        if (! empty($validated['search'])) {
            $search = trim($validated['search']);
            $query->where(function ($q) use ($search) {
                $q->where('name', 'like', "%{$search}%")
                    ->orWhere('email', 'like', "%{$search}%");
            });
        }

        $perPage = (int) ($validated['per_page'] ?? 25);
        $paginator = $query->paginate($perPage);

        return response()->json([
            'students' => collect($paginator->items())->map(fn ($u) => [
                'uuid' => $u->uuid,
                'name' => $u->name,
                'email' => $u->email,
            ])->values(),
            'meta' => [
                'current_page' => $paginator->currentPage(),
                'last_page' => $paginator->lastPage(),
                'per_page' => $paginator->perPage(),
                'total' => $paginator->total(),
            ],
        ]);
    }

    /**
     * Public Showcase Gallery of Approved & Published Graduation Projects.
     */
    public function publicGallery(Request $request): JsonResponse
    {
        $page = max(1, (int) $request->query('page', 1));
        $perPage = min(50, max(1, (int) $request->query('per_page', 10)));
        $courseFilter = trim((string) $request->query('course', ''));

        $projects = StudentProjectSubmission::where('is_published_to_works', true)
            ->with([
                'revisions.files',
                'round.course',
                'user',
            ])
            ->get()
            ->map(function ($sub) {
                // Find latest revision that has approved public files, or fallback to latest
                $approvedRevision = $sub->revisions
                    ->filter(fn ($rev) => $rev->files->contains('is_approved_for_public', true))
                    ->sortByDesc('revision_number')
                    ->first() ?? $sub->latestRevision;

                $files = $approvedRevision ? $approvedRevision->files->where('is_approved_for_public', true) : collect();
                $cover = $files->firstWhere('is_cover', true) ?? $files->first();

                if (! $cover && $files->isEmpty()) {
                    return null;
                }

                return [
                    'uuid' => $sub->uuid,
                    'project_title' => $approvedRevision?->project_title ?? 'مشروع التخرج المعتمد',
                    'student_name' => $sub->user?->name ?? 'متدرب متميز',
                    'course_title' => $sub->round?->course?->title ?? 'دبلومة اللآندسكيب المتخصصة',
                    'round_number' => $sub->round?->round_number,
                    'published_at' => $sub->published_at?->toIso8601String(),
                    'cover_image' => $cover ? [
                        'uuid' => $cover->uuid,
                        'view_url' => url('/api/v1/projects/files/' . $cover->uuid),
                        'width' => $cover->width,
                        'height' => $cover->height,
                    ] : null,
                    'images' => $files->values()->map(function ($f) {
                        return [
                            'uuid' => $f->uuid,
                            'view_url' => url('/api/v1/projects/files/' . $f->uuid),
                            'width' => $f->width,
                            'height' => $f->height,
                            'is_cover' => (bool) $f->is_cover,
                            'slot_type' => $f->slot_type,
                        ];
                    }),
                ];
            })
            ->filter()
            ->values();

        $legacyProjects = Project::orderBy('id', 'asc')
            ->get()
            ->map(function ($proj) {
                if (! $proj->image_path) {
                    return null;
                }
                $imageUrl = '/storage/' . ltrim($proj->image_path, '/');

                return [
                    'uuid' => 'legacy-' . $proj->id,
                    'project_title' => 'مشروع تصميم لآندسكيب احترافي #' . $proj->id,
                    'student_name' => 'متدرب بأكاديمية المكتب الفني',
                    'course_title' => 'أعمال ودبلومات الأكاديمية السابقة',
                    'round_number' => 1,
                    'published_at' => $proj->created_at?->toIso8601String(),
                    'cover_image' => [
                        'uuid' => 'legacy-img-' . $proj->id,
                        'view_url' => $imageUrl,
                        'width' => 1920,
                        'height' => 1080,
                    ],
                    'images' => [
                        [
                            'uuid' => 'legacy-img-' . $proj->id,
                            'view_url' => $imageUrl,
                            'width' => 1920,
                            'height' => 1080,
                            'is_cover' => true,
                            'slot_type' => 'required',
                        ],
                    ],
                    'facebook_link' => $proj->facebook_link,
                    'drive_link' => $proj->drive_link,
                ];
            })
            ->filter()
            ->values();

        $merged = $projects->concat($legacyProjects)->values();
        $allCourseTitles = $merged->pluck('course_title')->filter()->unique()->values();

        $filtered = $courseFilter !== ''
            ? $merged->where('course_title', $courseFilter)->values()
            : $merged;

        // Newest first. Round number is a tie-breaker so a later round is not
        // placed below an earlier round when two records share a timestamp.
        $sorted = $filtered->sort(function ($a, $b) {
            $aDate = $a['published_at'] ?? '';
            $bDate = $b['published_at'] ?? '';
            if ($aDate !== $bDate) {
                return strcmp($bDate, $aDate);
            }

            return ((int) ($b['round_number'] ?? 0)) <=> ((int) ($a['round_number'] ?? 0));
        })->values();

        $total = $sorted->count();
        $lastPage = max(1, (int) ceil($total / $perPage));
        $page = min($page, $lastPage);
        $items = $sorted->slice(($page - 1) * $perPage, $perPage)->values();

        return response()->json([
            'data' => $items,
            'meta' => [
                'current_page' => $page,
                'last_page' => $lastPage,
                'per_page' => $perPage,
                'total' => $total,
                'total_all' => $merged->count(),
                'from' => $total > 0 ? (($page - 1) * $perPage) + 1 : null,
                'to' => $total > 0 ? min($page * $perPage, $total) : null,
            ],
            'filters' => [
                'courses' => $allCourseTitles,
            ],
        ]);
    }

    /**
     * Public course catalog listing.
     */
    public function publicCourses(Request $request): JsonResponse
    {
        $search = trim((string) $request->query('search', ''));
        $user = auth('sanctum')->user() ?? $request->user();

        $query = Course::query()
            ->where('is_published', true)
            ->withCount([
                'sessions',
                'rounds',
                'activeRounds',
            ]);

        if ($request->boolean('featured')) {
            $query->where('is_featured', true);
        }

        if ($search !== '') {
            $query->where(function ($q) use ($search) {
                $q->where('title', 'like', "%{$search}%")
                  ->orWhere('description', 'like', "%{$search}%");
            });
        }

        $courses = $query->orderBy('created_at', 'desc')->get();

        $enrolledCourseIds = [];
        if ($user) {
            $legacyCourseIds = $user->courses()->pluck('courses.id')->toArray();
            $roundCourseIds = RoundEnrollment::where('user_id', $user->id)
                ->join('rounds', 'round_enrollments.round_id', '=', 'rounds.id')
                ->pluck('rounds.course_id')
                ->toArray();
            $enrolledCourseIds = array_unique(array_merge($legacyCourseIds, $roundCourseIds));
        }

        return response()->json([
            'success' => true,
            'data' => $courses->map(function ($course) use ($user, $enrolledCourseIds) {
                $isEnrolled = $user ? ((bool) $user->is_admin || in_array($course->id, $enrolledCourseIds)) : false;

                return [
                    'uuid' => $course->uuid,
                    'title' => $course->title,
                    'description' => $course->description,
                    'price' => (float) $course->price,
                    'image_url' => $course->image_path ? '/storage/' . ltrim($course->image_path, '/') : null,
                    'is_featured' => (bool) $course->is_featured,
                    'training_program' => $course->training_program,
                    'delivery_mode' => $course->delivery_mode,
                    'sessions_count' => (int) $course->sessions_count,
                    'rounds_count' => (int) $course->rounds_count,
                    'active_rounds_count' => (int) $course->active_rounds_count,
                    'is_enrolled' => $isEnrolled,
                    'created_at' => $course->created_at?->toISOString(),
                ];
            }),
        ]);
    }

    /**
     * Retrieve single course public information and sessions.
     */
    public function courseContent(Request $request, string $course): JsonResponse
    {
        $courseModel = Course::where('uuid', $course)
            ->orWhere('id', is_numeric($course) ? (int) $course : 0)
            ->with(['instructors:id,uuid,slug,name', 'topics'])
            ->first();

        if (! $courseModel) {
            return response()->json([
                'success' => false,
                'message' => 'الدورة التدريبية غير موجودة.',
            ], 404);
        }

        $user = auth('sanctum')->user() ?? $request->user();
        if (! $courseModel->is_published) {
            $canViewDraft = $user && (
                $user->is_admin
                || $user->courses()->where('courses.id', $courseModel->id)->exists()
            );

            if (! $canViewDraft) {
                return response()->json([
                    'success' => false,
                    'message' => 'الدورة التدريبية غير موجودة.',
                ], 404);
            }
        }

        $sessions = Session::where('course_id', $courseModel->id)
            ->orderBy('order_number')
            ->get();

        $isEnrolled = false;
        $completedSessionIds = [];

        if ($user) {
            $isEnrolled = (bool) $user->is_admin || $user->courses()->where('courses.id', $courseModel->id)->exists();
            $completedSessionIds = DB::table('session_user')
                ->where('user_id', $user->id)
                ->where('is_completed', 1)
                ->pluck('session_id')
                ->toArray();
        }

        $relatedCourses = $courseModel->training_program
            ? Course::query()
                ->where('id', '!=', $courseModel->id)
                ->where('is_published', true)
                ->where('training_program', $courseModel->training_program)
                ->orderBy('id')
                ->limit(3)
                ->get()
            : collect();

        return response()->json([
            'success' => true,
            'course' => [
                'uuid' => $courseModel->uuid,
                'title' => $courseModel->title,
                'description' => $courseModel->description,
                'price' => (float) $courseModel->price,
                'image_url' => $courseModel->image_path ? '/storage/' . ltrim($courseModel->image_path, '/') : null,
                'training_program' => $courseModel->training_program,
                'delivery_mode' => $courseModel->delivery_mode,
                'has_digital_content' => (bool) ($courseModel->has_digital_content ?? false),
                'instructors' => $courseModel->instructors->map(fn ($instructor) => [
                    'uuid' => $instructor->uuid,
                    'slug' => $instructor->slug,
                    'name' => $instructor->name,
                    'title' => $instructor->title,
                ])->values(),
                'topics' => $courseModel->topics->map(fn ($topic) => [
                    'id' => $topic->id,
                    'title' => $topic->title,
                    'description' => $topic->description,
                    'display_order' => $topic->display_order,
                ])->values(),
                'related_courses' => $relatedCourses->map(fn ($course) => [
                    'uuid' => $course->uuid,
                    'title' => $course->title,
                    'price' => (float) $course->price,
                    'image_url' => $course->image_path ? '/storage/' . ltrim($course->image_path, '/') : null,
                    'delivery_mode' => $course->delivery_mode,
                ])->values(),
                'is_enrolled' => $isEnrolled,
                'sessions_count' => $sessions->count(),
                'sessions' => $sessions->map(function ($s) use ($isEnrolled, $completedSessionIds) {
                    return [
                        'id' => $s->id,
                        'order_number' => $s->order_number,
                        'category_name' => $s->category_name ?? 'المحاضرات',
                        'title' => $s->title,
                        'description' => $s->description,
                        'drive_link' => $isEnrolled ? $s->drive_link : null,
                        'facebook_group_link' => $isEnrolled ? $s->facebook_group_link : null,
                        'is_completed' => in_array($s->id, $completedSessionIds),
                    ];
                }),
            ],
        ]);
    }
}
