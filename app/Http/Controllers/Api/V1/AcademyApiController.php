<?php

namespace App\Http\Controllers\Api\V1;

use App\Models\Course;
use App\Models\Round;
use App\Models\RoundEnrollment;
use App\Models\StudentProjectSubmission;
use App\Models\User;
use App\Services\UserServices\UserLifeCycleService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Routing\Controller;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Hash;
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

        return response()->json([
            'student' => [
                'uuid' => $user->uuid,
                'name' => $user->name,
                'email' => $user->email,
            ],
            'round_enrollments' => $roundEnrollments,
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
        $totalRounds = Round::count();
        $activeRounds = Round::where('status', 'active')->count();
        $draftRounds = Round::where('status', 'draft')->count();
        $closedRounds = Round::where('status', 'closed')->count();
        $totalStudents = RoundEnrollment::where('status', 'active')->distinct('user_id')->count('user_id');
        $totalCapacity = Round::where('status', 'active')->sum('capacity');
        $activeEnrolled = Round::where('status', 'active')->sum('enrolled_count');
        $occupancyPct = $totalCapacity > 0 ? (int) round(($activeEnrolled / $totalCapacity) * 100) : 0;

        $courses = Course::withCount([
            'rounds',
            'rounds as active_rounds_count' => fn ($q) => $q->where('status', 'active'),
            'rounds as draft_rounds_count' => fn ($q) => $q->where('status', 'draft'),
        ])->latest()->get()->map(function ($c) {
            return [
                'uuid' => $c->uuid,
                'title' => $c->title,
                'description' => $c->description,
                'rounds_count' => $c->rounds_count,
                'active_rounds_count' => $c->active_rounds_count,
                'draft_rounds_count' => $c->draft_rounds_count,
            ];
        });

        return response()->json([
            'stats' => [
                'total_rounds' => $totalRounds,
                'active_rounds' => $activeRounds,
                'draft_rounds' => $draftRounds,
                'closed_rounds' => $closedRounds,
                'total_students' => $totalStudents,
                'occupancy_pct' => $occupancyPct,
            ],
            'courses' => $courses,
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

        return response()->json([
            'data' => $projects,
        ]);
    }
}
