<?php

namespace App\Http\Controllers\Api\V1;

use App\Models\AuditLog;
use App\Models\Certificate;
use App\Models\CertificateRequest;
use App\Models\Course;
use App\Models\Project;
use App\Models\QuestionnaireQuestion;
use App\Models\QuestionnaireSubmission;
use App\Models\Round;
use App\Models\RoundEnrollment;
use App\Models\Session;
use App\Models\StudentProjectSubmission;
use App\Models\User;
use App\Services\UserServices\UserLifeCycleService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Routing\Controller;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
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

        $user = User::where('email', $credentials['email'])->first();

        if (! $user || ! Hash::check($credentials['password'], $user->password)) {
            throw ValidationException::withMessages([
                'email' => ['البريد الإلكتروني أو كلمة المرور غير صحيحة.'],
            ]);
        }

        $token = $user->createToken('academy-nextjs')->plainTextToken;

        return response()->json([
            'success' => true,
            'token' => $token,
            'user' => [
                'uuid' => $user->uuid,
                'name' => $user->name,
                'email' => $user->email,
                'is_admin' => (bool) $user->is_admin,
            ],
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

        $activeCoursesCount = $user->courses()->wherePivot('status', 'active')->count();

        $legacyCourses = $user->courses()->get()->map(function ($c) use ($user) {
            $sessions = Session::where('course_id', $c->id)->orderBy('order_number')->get();
            $completedSessionIds = DB::table('session_user')
                ->where('user_id', $user->id)
                ->where('is_completed', 1)
                ->pluck('session_id')
                ->toArray();

            return [
                'uuid' => $c->uuid,
                'title' => $c->title,
                'description' => $c->description,
                'image_url' => $c->image_path ? '/storage/' . ltrim($c->image_path, '/') : null,
                'status' => $c->pivot->status ?? 'active',
                'sessions_count' => $sessions->count(),
                'completed_sessions_count' => count($completedSessionIds),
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

        // 1. Courses metrics
        $coursesQuery = Course::query();
        if (! $isSupervisor) {
            $coursesQuery->whereIn('courses.id', $user->assignedCourses()->pluck('courses.id'));
        }
        $totalCourses = (clone $coursesQuery)->count();
        $coursesWithActiveRounds = (clone $coursesQuery)->whereHas('rounds', fn ($q) => $q->where('status', 'active'))->count();
        $coursesWithoutRounds = (clone $coursesQuery)->whereDoesntHave('rounds')->count();

        // 2. Rounds metrics
        $roundsQuery = Round::query();
        if (! $isSupervisor) {
            $roundsQuery->whereIn('course_id', $user->assignedCourses()->pluck('courses.id'));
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

        $legacyStudentsCount = 0;
        if ($isSupervisor) {
            $legacyStudentsCount = DB::table('course_user')->where('status', 'active')->distinct('user_id')->count('user_id');
        } else {
            $assignedCourseIds = $user->assignedCourses()->pluck('courses.id');
            $legacyStudentsCount = DB::table('course_user')
                ->whereIn('course_id', $assignedCourseIds)
                ->where('status', 'active')
                ->distinct('user_id')
                ->count('user_id');
        }

        $totalCapacity = (clone $roundsQuery)->where('status', 'active')->sum('capacity');
        $activeEnrolled = (clone $roundsQuery)->where('status', 'active')->sum('enrolled_count');
        $occupancyPct = $totalCapacity > 0 ? (int) round(($activeEnrolled / $totalCapacity) * 100) : 0;
        $totalRegisteredStudents = User::where('is_admin', false)->count();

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
        $pendingHistoricalClaims = Certificate::where('is_historical', true)->where('claim_status', 'pending_approval')->count();
        $approvedHistoricalClaims = Certificate::where('is_historical', true)->where('claim_status', 'approved')->count();

        // 6. Questionnaires metrics
        $questionnairesQuery = QuestionnaireSubmission::query();
        if (! $isSupervisor) {
            $questionnairesQuery->whereIn('course_id', $user->assignedCourses()->pluck('courses.id'));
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
                'link' => '/admin/academy/rounds',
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
        $recentAuditLogs = AuditLog::with('admin:id,uuid,name,email')
            ->latest('created_at')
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

        // 9. Courses list summary
        $courses = $coursesQuery->withCount([
            'rounds',
            'rounds as active_rounds_count' => fn ($q) => $q->where('status', 'active'),
            'rounds as draft_rounds_count' => fn ($q) => $q->where('status', 'draft'),
            'rounds as closed_rounds_count' => fn ($q) => $q->where('status', 'closed'),
            'rounds as archived_rounds_count' => fn ($q) => $q->where('status', 'archived'),
            'sessions as sessions_count',
            'users as legacy_students_count' => fn ($q) => $q->where('course_user.status', 'active'),
        ])->latest()->get()->map(function ($c) {
            $roundIds = $c->rounds()->pluck('id');
            $roundStudents = RoundEnrollment::whereIn('round_id', $roundIds)
                ->where('status', 'active')
                ->distinct('user_id')
                ->count('user_id');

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

        $logs = AuditLog::with('admin:id,uuid,name,email')
            ->latest('created_at')
            ->limit(50)
            ->get()
            ->map(function ($log) {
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
        ]);
    }

    /**
     * Course details with assigned admins and candidate admins for selection.
     */
    public function courseDetails(Course $course): JsonResponse
    {
        $course->load('assignedAdmins');
        $candidateAdmins = User::where('is_admin', true)->get()->map(fn ($u) => [
            'uuid' => $u->uuid,
            'name' => $u->name,
            'email' => $u->email,
        ]);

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
     * List all student accounts for manual round enrollment.
     */
    public function studentsList(): JsonResponse
    {
        $students = User::where('is_admin', false)->get()->map(fn ($u) => [
            'uuid' => $u->uuid,
            'name' => $u->name,
            'email' => $u->email,
        ]);

        return response()->json([
            'students' => $students,
        ]);
    }

    /**
     * Public Showcase Gallery of Approved & Published Graduation Projects.
     */
    public function publicGallery(Request $request): JsonResponse
    {
        $projects = StudentProjectSubmission::where('is_published_to_works', true)
            ->with([
                'revisions.files',
                'round.course',
                'user',
            ])
            ->latest('published_at')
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
                    'course_title' => $sub->round?->course?->title ?? 'دبلومة اللاندسكيب المتخصصة',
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
                    'project_title' => 'مشروع تصميم لاندسكيب احترافي #' . $proj->id,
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

        $allProjects = $projects->concat($legacyProjects)->values();

        return response()->json([
            'data' => $allProjects,
        ]);
    }

    /**
     * Retrieve single course public information and sessions.
     */
    public function courseContent(Request $request, string $course): JsonResponse
    {
        $courseModel = Course::where('uuid', $course)
            ->orWhere('id', is_numeric($course) ? (int) $course : 0)
            ->first();

        if (! $courseModel) {
            return response()->json([
                'success' => false,
                'message' => 'الدورة التدريبية غير موجودة.',
            ], 404);
        }

        $sessions = Session::where('course_id', $courseModel->id)
            ->orderBy('order_number')
            ->get();

        $user = $request->user();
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

        return response()->json([
            'success' => true,
            'course' => [
                'uuid' => $courseModel->uuid,
                'title' => $courseModel->title,
                'description' => $courseModel->description,
                'price' => (float) $courseModel->price,
                'image_url' => $courseModel->image_path ? '/storage/' . ltrim($courseModel->image_path, '/') : null,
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
