<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Models\AuditLog;
use App\Models\Course;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Routing\Controller;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;

class UserManagementController extends Controller
{
    /**
     * Ensure only Global Supervisors can manage the global user directory & CAD licenses.
     */
    private function authorizeSupervisor(Request $request): void
    {
        $user = $request->user();
        if (! $user || ! $user->is_active || ! $user->is_admin || ! $user->isSupervisor()) {
            abort(403, 'هذه الصلاحية مقصورة على المشرف العام فقط (Global Supervisor).');
        }
    }

    /**
     * Unified paginated user directory with role, status, CAD license, and search filters.
     */
    public function index(Request $request): JsonResponse
    {
        $this->authorizeSupervisor($request);

        $validated = $request->validate([
            'search' => 'nullable|string|max:120',
            'role' => 'nullable|in:all,student,course_admin,supervisor,admin',
            'status' => 'nullable|in:all,active,inactive',
            'cad' => 'nullable|in:all,autocad,sketchup,maxtree',
            'per_page' => 'nullable|integer|min:1|max:100',
        ]);

        $query = User::query()
            ->with([
                'assignedCourses:id,uuid,title',
                'autocadLicense',
                'sketchupLicense',
                'maxtreeLicense',
            ])
            ->withCount(['courses as legacy_courses_count', 'roundEnrollments as round_enrollments_count'])
            ->latest('id');

        if (! empty($validated['search'])) {
            $search = trim($validated['search']);
            $query->where(function ($q) use ($search) {
                $q->where('name', 'like', "%{$search}%")
                    ->orWhere('email', 'like', "%{$search}%")
                    ->orWhere('official_english_name', 'like', "%{$search}%");
            });
        }

        $role = $validated['role'] ?? 'all';
        if ($role === 'student') {
            $query->where('is_admin', false);
        } elseif ($role === 'course_admin') {
            $query->where('is_admin', true)->where('is_supervisor', false);
        } elseif ($role === 'supervisor') {
            $query->where('is_admin', true)->where('is_supervisor', true);
        } elseif ($role === 'admin') {
            $query->where('is_admin', true);
        }

        $status = $validated['status'] ?? 'all';
        if ($status === 'active') {
            $query->where('is_active', true);
        } elseif ($status === 'inactive') {
            $query->where('is_active', false);
        }

        $cad = $validated['cad'] ?? 'all';
        if ($cad === 'autocad') {
            $query->whereHas('autocadLicense', fn ($q) => $q->where('is_active', true));
        } elseif ($cad === 'sketchup') {
            $query->whereHas('sketchupLicense', fn ($q) => $q->where('is_active', true));
        } elseif ($cad === 'maxtree') {
            $query->whereHas('maxtreeLicense', fn ($q) => $q->where('is_active', true));
        }

        $perPage = (int) ($validated['per_page'] ?? 10);
        $paginator = $query->paginate($perPage);

        $stats = [
            'total' => User::count(),
            'students' => User::where('is_admin', false)->count(),
            'course_admins' => User::where('is_admin', true)->where('is_supervisor', false)->count(),
            'supervisors' => User::where('is_admin', true)->where('is_supervisor', true)->count(),
            'active' => User::where('is_active', true)->count(),
            'inactive' => User::where('is_active', false)->count(),
        ];

        $courses = Course::orderBy('title')->get(['uuid', 'title'])->map(fn ($c) => [
            'uuid' => $c->uuid,
            'title' => $c->title,
        ]);

        return response()->json([
            'users' => collect($paginator->items())->map(fn (User $u) => $this->formatUserSummary($u))->values(),
            'meta' => [
                'current_page' => $paginator->currentPage(),
                'last_page' => $paginator->lastPage(),
                'per_page' => $paginator->perPage(),
                'total' => $paginator->total(),
            ],
            'stats' => $stats,
            'courses' => $courses,
        ]);
    }

    /**
     * Detailed user profile including enrollments, assigned courses, and CAD licenses.
     */
    public function show(Request $request, User $user): JsonResponse
    {
        $this->authorizeSupervisor($request);

        $user->load([
            'assignedCourses:id,uuid,title',
            'courses:id,uuid,title',
            'roundEnrollments.round.course:id,uuid,title',
            'autocadLicense',
            'sketchupLicense',
            'maxtreeLicense',
        ]);

        return response()->json([
            'user' => array_merge($this->formatUserSummary($user), [
                'is_english_name_locked' => (bool) $user->is_english_name_locked,
                'legacy_courses' => $user->courses->map(fn ($c) => [
                    'uuid' => $c->uuid,
                    'title' => $c->title,
                    'status' => $c->pivot->status ?? 'active',
                ])->values(),
                'round_enrollments' => $user->roundEnrollments->map(fn ($e) => [
                    'uuid' => $e->uuid,
                    'status' => $e->status,
                    'enrolled_at' => $e->enrolled_at?->toIso8601String(),
                    'round_uuid' => $e->round?->uuid,
                    'round_title' => $e->round?->title,
                    'course_title' => $e->round?->course?->title,
                ])->values(),
            ]),
        ]);
    }

    /**
     * Update user profile, activation status, and administrative role.
     */
    public function update(Request $request, User $user): JsonResponse
    {
        $this->authorizeSupervisor($request);
        $actor = $request->user();

        $validated = $request->validate([
            'name' => 'required|string|max:255',
            'email' => ['required', 'email', 'max:255', Rule::unique('users', 'email')->ignore($user->id)],
            'official_english_name' => 'nullable|string|max:255',
            'is_admin' => 'sometimes|boolean',
            'is_supervisor' => 'sometimes|boolean',
            'can_manage_tools' => 'sometimes|boolean',
            'is_active' => 'sometimes|boolean',
        ]);

        $newIsAdmin = array_key_exists('is_admin', $validated) ? (bool) $validated['is_admin'] : (bool) $user->is_admin;
        $newIsSupervisor = array_key_exists('is_supervisor', $validated) ? (bool) $validated['is_supervisor'] : (bool) $user->is_supervisor;
        $newCanManageTools = array_key_exists('can_manage_tools', $validated) ? (bool) $validated['can_manage_tools'] : (bool) $user->can_manage_tools;
        $newIsActive = array_key_exists('is_active', $validated) ? (bool) $validated['is_active'] : (bool) $user->is_active;

        if (! $newIsAdmin) {
            $newIsSupervisor = false;
            $newCanManageTools = false;
        }

        if ($actor->id === $user->id) {
            if (! $newIsAdmin) {
                return response()->json(['message' => 'لا يمكنك إزالة صلاحية الإدارة عن حسابك الشخصي.'], 422);
            }
            if (! $newIsActive) {
                return response()->json(['message' => 'لا يمكنك تعطيل حسابك الشخصي.'], 422);
            }
        }

        // Prevent removing or deactivating the last remaining active Global Supervisor
        $wasActiveSupervisor = (bool) $user->is_admin && (bool) $user->is_supervisor && (bool) $user->is_active;
        $willRemainActiveSupervisor = $newIsAdmin && $newIsSupervisor && $newIsActive;
        if ($wasActiveSupervisor && ! $willRemainActiveSupervisor) {
            $otherActiveSupervisors = User::where('is_admin', true)
                ->where('is_supervisor', true)
                ->where('is_active', true)
                ->where('id', '!=', $user->id)
                ->count();

            if ($otherActiveSupervisors === 0) {
                return response()->json([
                    'message' => 'لا يمكن تجريد أو تعطيل المشرف العام الأخير النشط في النظام، حفاظاً على استمرارية العمليات الإدارية.',
                ], 422);
            }
        }

        $oldValues = $user->only(['name', 'email', 'official_english_name', 'is_admin', 'is_supervisor', 'can_manage_tools', 'is_active']);
        $user->fill(\Illuminate\Support\Arr::only($validated, ['name', 'email', 'official_english_name']));
        $user->setPrivilegeFlags($newIsAdmin, $newIsSupervisor, $newCanManageTools, $newIsActive);

        // If demoted from admin, remove course admin assignments cleanly
        if (! $newIsAdmin) {
            $user->adminCourseAssignments()->delete();
        }

        if (! $newIsActive) {
            $user->tokens()->delete();
        }

        AuditLog::record($actor, 'user_updated', $user, $oldValues, $user->fresh()->only(array_keys($oldValues)));

        return response()->json([
            'message' => 'تم تحديث بيانات المستخدم بنجاح.',
            'user' => $this->formatUserSummary($user->fresh(['assignedCourses', 'autocadLicense', 'sketchupLicense', 'maxtreeLicense'])),
        ]);
    }

    /**
     * Toggle user active status.
     */
    public function toggleStatus(Request $request, User $user): JsonResponse
    {
        $this->authorizeSupervisor($request);
        $actor = $request->user();

        if ($actor->id === $user->id) {
            return response()->json(['message' => 'لا يمكنك تعطيل حسابك الشخصي.'], 422);
        }

        if ($user->isSupervisor() && $user->is_active) {
            $otherActiveSupervisors = User::where('is_admin', true)
                ->where('is_supervisor', true)
                ->where('is_active', true)
                ->where('id', '!=', $user->id)
                ->count();

            if ($otherActiveSupervisors === 0) {
                return response()->json([
                    'message' => 'لا يمكن تعطيل المشرف العام الأخير النشط في النظام، حفاظاً على استمرارية العمليات الإدارية.',
                ], 422);
            }
        }

        $oldStatus = (bool) $user->is_active;
        $user->is_active = ! $oldStatus;
        $user->save();
        if (! $user->is_active) {
            $user->tokens()->delete();
        }

        AuditLog::record($actor, 'user_status_toggled', $user, ['is_active' => $oldStatus], ['is_active' => (bool) $user->is_active]);

        return response()->json([
            'message' => $user->is_active ? 'تم تفعيل حساب المستخدم بنجاح.' : 'تم تعطيل حساب المستخدم بنجاح.',
            'is_active' => (bool) $user->is_active,
        ]);
    }

    /**
     * Sync legacy course enrollments (course_user) by course UUIDs.
     */
    public function updateLegacyCourses(Request $request, User $user): JsonResponse
    {
        $this->authorizeSupervisor($request);

        $validated = $request->validate([
            'course_uuids' => 'present|array',
            'course_uuids.*' => 'uuid|exists:courses,uuid',
        ]);

        $courseIds = Course::whereIn('uuid', $validated['course_uuids'])->pluck('id')->all();
        $oldIds = $user->courses()->pluck('courses.id')->all();

        $user->courses()->sync($courseIds);

        AuditLog::record($request->user(), 'user_legacy_courses_updated', $user, ['course_ids' => $oldIds], ['course_ids' => $courseIds]);

        return response()->json([
            'message' => 'تم تحديث الدورات المباشرة للمستخدم بنجاح.',
        ]);
    }

    /**
     * Sync Course Admin course assignments (admin_course_assignments) by course UUIDs.
     */
    public function updateAssignedCourses(Request $request, User $user): JsonResponse
    {
        $this->authorizeSupervisor($request);
        $actor = $request->user();

        if (! $user->is_admin) {
            return response()->json([
                'message' => 'يجب ترقية المستخدم إلى دور إداري أولاً قبل إسناد كورسات له.',
            ], 422);
        }

        if ($actor->id === $user->id) {
            return response()->json([
                'message' => 'لا يمكنك تحويل حساب المشرف العام الحالي إلى مدير كورس مقيد.',
            ], 422);
        }

        $validated = $request->validate([
            'course_uuids' => 'present|array',
            'course_uuids.*' => 'uuid|exists:courses,uuid',
        ]);

        $courseIds = Course::whereIn('uuid', $validated['course_uuids'])->pluck('id')->all();
        $oldIds = $user->assignedCourses()->pluck('courses.id')->all();

        DB::transaction(function () use ($user, $courseIds, $actor) {
            $user->adminCourseAssignments()->delete();
            foreach ($courseIds as $cid) {
                $user->adminCourseAssignments()->create([
                    'course_id' => $cid,
                    'assigned_by_admin_id' => $actor->id,
                ]);
            }
        });

        AuditLog::record($actor, 'user_course_assignments_updated', $user, ['course_ids' => $oldIds], ['course_ids' => $courseIds]);

        return response()->json([
            'message' => 'تم تحديث صلاحيات إدارة الكورسات بنجاح.',
        ]);
    }

    public function updateAutocadLicense(Request $request, User $user): JsonResponse
    {
        return $this->updateCadLicense($request, $user, 'autocadLicense', 'AutoCAD', 'autocad_license_updated');
    }

    public function updateSketchupLicense(Request $request, User $user): JsonResponse
    {
        return $this->updateCadLicense($request, $user, 'sketchupLicense', 'SketchUp', 'sketchup_license_updated');
    }

    public function updateMaxtreeLicense(Request $request, User $user): JsonResponse
    {
        return $this->updateCadLicense($request, $user, 'maxtreeLicense', 'Maxtree', 'maxtree_license_updated');
    }

    private function updateCadLicense(
        Request $request,
        User $user,
        string $relation,
        string $toolLabel,
        string $auditAction
    ): JsonResponse {
        $this->authorizeSupervisor($request);

        $validated = $request->validate([
            'is_active' => ['required', 'boolean'],
            'expires_at' => ['nullable', 'date'],
            'notes' => ['nullable', 'string', 'max:1000'],
        ]);

        $expiresAt = ! empty($validated['expires_at']) ? Carbon::parse($validated['expires_at']) : null;
        $existing = $user->{$relation};
        $oldValues = $existing ? $existing->only(['is_active', 'expires_at', 'notes']) : null;

        $license = $user->{$relation}()->updateOrCreate(
            ['user_id' => $user->id],
            [
                'is_active' => (bool) $validated['is_active'],
                'expires_at' => $expiresAt,
                'notes' => $validated['notes'] ?? null,
            ]
        );

        AuditLog::record($request->user(), $auditAction, $user, $oldValues, [
            'is_active' => (bool) $license->is_active,
            'expires_at' => $license->expires_at?->toIso8601String(),
            'notes' => $license->notes,
        ]);

        return response()->json([
            'message' => "تم تحديث ترخيص {$toolLabel} بنجاح.",
            'license' => [
                'is_active' => (bool) $license->is_active,
                'expires_at' => $license->expires_at ? $license->expires_at->format('Y-m-d\TH:i') : null,
                'notes' => $license->notes,
            ],
        ]);
    }

    private function formatUserSummary(User $u): array
    {
        $isSupervisor = $u->isSupervisor();

        return [
            'uuid' => $u->uuid,
            'name' => $u->name,
            'official_english_name' => $u->official_english_name,
            'email' => $u->email,
            'is_admin' => (bool) $u->is_admin,
            'is_supervisor' => $isSupervisor,
            'can_manage_tools' => (bool) $u->is_admin && ($u->isSupervisor() || (bool) $u->can_manage_tools),
            'is_active' => (bool) $u->is_active,
            'created_at' => $u->created_at?->toIso8601String(),
            'assigned_courses' => $u->assignedCourses->map(fn ($c) => [
                'uuid' => $c->uuid,
                'title' => $c->title,
            ])->values(),
            'legacy_courses_count' => (int) ($u->legacy_courses_count ?? 0),
            'round_enrollments_count' => (int) ($u->round_enrollments_count ?? 0),
            'licenses' => [
                'autocad' => $this->formatLicense($u->autocadLicense),
                'sketchup' => $this->formatLicense($u->sketchupLicense),
                'maxtree' => $this->formatLicense($u->maxtreeLicense),
            ],
        ];
    }

    private function formatLicense(mixed $license): ?array
    {
        if (! $license) {
            return null;
        }

        return [
            'is_active' => (bool) $license->is_active,
            'expires_at' => $license->expires_at ? $license->expires_at->format('Y-m-d\TH:i') : null,
            'notes' => $license->notes,
        ];
    }
}
