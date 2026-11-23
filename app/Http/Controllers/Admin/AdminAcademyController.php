<?php

namespace App\Http\Controllers\Admin;

use App\Models\Course;
use App\Models\Round;
use App\Models\RoundEnrollment;
use App\Models\RoundInvitationLink;
use App\Models\RoundProjectRequirement;
use App\Models\User;
use App\Services\EnrollmentService;
use App\Services\InvitationLinkService;
use App\Services\RoundService;
use Carbon\Carbon;
use Exception;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Routing\Controller;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;
use Illuminate\Validation\ValidationException;
use Illuminate\View\View;

class AdminAcademyController extends Controller
{
    public function __construct(
        protected RoundService $roundService,
        protected EnrollmentService $enrollmentService,
        protected InvitationLinkService $invitationLinkService
    ) {}

    /**
     * Academy Overview Dashboard.
     */
    public function index(Request $request): View
    {
        $user = $request->user();

        // Scope courses: Global Supervisor sees all, Course Admins see assigned
        $coursesQuery = Course::withCount(['rounds', 'activeRounds'])->latest();
        if (! $user->isSupervisor()) {
            $coursesQuery->whereHas('assignedAdmins', fn ($q) => $q->where('users.id', $user->id));
        }
        $courses = $coursesQuery->get();

        // Calculate global statistics
        $courseIds = $courses->pluck('id');
        $totalRounds = Round::whereIn('course_id', $courseIds)->count();
        $activeRoundsCount = Round::whereIn('course_id', $courseIds)->where('status', 'active')->count();
        $draftRoundsCount = Round::whereIn('course_id', $courseIds)->where('status', 'draft')->count();
        $closedRoundsCount = Round::whereIn('course_id', $courseIds)->where('status', 'closed')->count();
        $totalEnrollmentsCount = RoundEnrollment::whereHas('round', fn ($q) => $q->whereIn('course_id', $courseIds))
            ->where('status', 'active')
            ->count();

        $totalCapacity = Round::whereIn('course_id', $courseIds)->where('status', 'active')->sum('capacity');
        $capacityRate = $totalCapacity > 0 ? round(($totalEnrollmentsCount / $totalCapacity) * 100) : 0;

        return view('Admin.academy.index', compact(
            'courses',
            'totalRounds',
            'activeRoundsCount',
            'draftRoundsCount',
            'closedRoundsCount',
            'totalEnrollmentsCount',
            'totalCapacity',
            'capacityRate'
        ));
    }

    /**
     * Rounds list and Course Admins for a specific course.
     */
    public function courseRounds(Request $request, Course $course): View
    {
        $user = $request->user();
        if (! $user->canManageCourse($course->id)) {
            abort(403, 'غير مصرح لك بإدارة هذا الكورس.');
        }

        $statusFilter = $request->query('status', 'all');

        $roundsQuery = $course->rounds()
            ->with(['projectRequirement'])
            ->withCount(['enrollments as active_enrollments_count' => fn ($q) => $q->where('status', 'active')])
            ->orderBy('round_number', 'desc');

        if ($statusFilter !== 'all') {
            $roundsQuery->where('status', $statusFilter);
        }

        $rounds = $roundsQuery->get();
        $assignedAdmins = $course->assignedAdmins()->get();
        $availableAdmins = $user->isSupervisor()
            ? User::where('is_admin', true)->whereNotIn('id', $assignedAdmins->pluck('id'))->get()
            : collect();

        return view('Admin.academy.course_rounds', compact('course', 'rounds', 'assignedAdmins', 'availableAdmins', 'statusFilter'));
    }

    /**
     * Create Round Form.
     */
    public function createRound(Request $request, Course $course): View
    {
        $user = $request->user();
        if (! $user->canManageCourse($course->id)) {
            abort(403, 'غير مصرح لك بإدارة هذا الكورس.');
        }

        $nextRoundNumber = ($course->rounds()->max('round_number') ?? 0) + 1;

        return view('Admin.academy.create_round', compact('course', 'nextRoundNumber'));
    }

    /**
     * Store a new Round.
     */
    public function storeRound(Request $request, Course $course): RedirectResponse
    {
        $user = $request->user();
        if (! $user->canManageCourse($course->id)) {
            abort(403, 'غير مصرح لك بإدارة هذا الكورس.');
        }

        $validated = $request->validate([
            'round_number' => 'required|integer|min:1',
            'title' => 'required|string|max:255',
            'type' => 'required|in:online,recorded',
            'capacity' => 'required|integer|min:1|max:500',
            'start_date' => 'required|date',
            'end_date' => 'required|date|after:start_date',
            'grace_period_ends_at' => 'nullable|date|after:end_date',
            'is_project_required' => 'required|boolean',
            'project_title' => 'required_if:is_project_required,1|nullable|string|max:255',
            'project_description' => 'required_if:is_project_required,1|nullable|string',
            'required_images_count' => 'required_if:is_project_required,1|nullable|integer|min:1|max:20',
            'max_optional_images_count' => 'required_if:is_project_required,1|nullable|integer|min:0|max:20',
            'max_resubmissions' => 'required_if:is_project_required,1|nullable|integer|min:0|max:10',
        ]);

        if (! empty($validated['is_project_required'])) {
            $validated['project_requirements'] = [
                'title' => $validated['project_title'] ?? 'مشروع التخرج النهائي',
                'description' => $validated['project_description'] ?? null,
                'required_images_count' => (int) ($validated['required_images_count'] ?? 1),
                'max_optional_images_count' => (int) ($validated['max_optional_images_count'] ?? 0),
                'max_resubmissions' => (int) ($validated['max_resubmissions'] ?? 0),
                'grace_period_ends_at' => $validated['grace_period_ends_at'] ?? null,
            ];
        }

        try {
            $round = $this->roundService->createRound($user, $course, $validated);

            return redirect()->route('admin.academy.rounds.show', $round->uuid)
                ->with('success', 'تم إنشاء الدورة التدريبية بنجاح!');
        } catch (ValidationException $e) {
            return back()->withErrors($e->errors())->withInput();
        } catch (Exception $e) {
            return back()->with('error', $e->getMessage())->withInput();
        }
    }

    /**
     * Round Details & Management Hub.
     */
    public function showRound(Request $request, Round $round): View
    {
        $user = $request->user();
        if (! $user->canManageCourse($round->course_id)) {
            abort(403, 'غير مصرح لك بإدارة هذه الدورة.');
        }

        $round->load(['course', 'projectRequirement']);

        $invitationLinks = $round->invitationLinks()
            ->with(['createdByAdmin'])
            ->latest()
            ->get();

        $enrollments = $round->enrollments()
            ->with(['user', 'enrolledByAdmin', 'cancelledByAdmin', 'invitationLink'])
            ->latest('enrolled_at')
            ->get();

        // Registered users not yet enrolled (for manual enrollment dropdown)
        $enrolledUserIds = $enrollments->pluck('user_id');
        $availableStudents = User::where('is_admin', false)
            ->whereNotIn('id', $enrolledUserIds)
            ->orderBy('name')
            ->get();

        return view('Admin.academy.show_round', compact('round', 'invitationLinks', 'enrollments', 'availableStudents'));
    }

    /**
     * Edit Round Form.
     */
    public function editRound(Request $request, Round $round): View
    {
        $user = $request->user();
        if (! $user->canManageCourse($round->course_id)) {
            abort(403, 'غير مصرح لك بتعديل هذه الدورة.');
        }

        $round->load(['course', 'projectRequirement']);

        return view('Admin.academy.edit_round', compact('round'));
    }

    /**
     * Update Round.
     */
    public function updateRound(Request $request, Round $round): RedirectResponse
    {
        $user = $request->user();
        if (! $user->canManageCourse($round->course_id)) {
            abort(403, 'غير مصرح لك بتعديل هذه الدورة.');
        }

        $validated = $request->validate([
            'title' => 'required|string|max:255',
            'type' => 'required|in:online,recorded',
            'capacity' => 'required|integer|min:' . max(1, $round->enrolled_count),
            'start_date' => 'required|date',
            'end_date' => 'required|date|after:start_date',
            'grace_period_ends_at' => 'nullable|date|after:end_date',
            'is_project_required' => 'required|boolean',
            'project_title' => 'required_if:is_project_required,1|nullable|string|max:255',
            'project_description' => 'required_if:is_project_required,1|nullable|string',
            'required_images_count' => 'required_if:is_project_required,1|nullable|integer|min:1|max:20',
            'max_optional_images_count' => 'required_if:is_project_required,1|nullable|integer|min:0|max:20',
            'max_resubmissions' => 'required_if:is_project_required,1|nullable|integer|min:0|max:10',
        ]);

        if (! empty($validated['is_project_required'])) {
            $validated['project_requirements'] = [
                'title' => $validated['project_title'] ?? 'مشروع التخرج النهائي',
                'description' => $validated['project_description'] ?? null,
                'required_images_count' => (int) ($validated['required_images_count'] ?? 1),
                'max_optional_images_count' => (int) ($validated['max_optional_images_count'] ?? 0),
                'max_resubmissions' => (int) ($validated['max_resubmissions'] ?? 0),
                'grace_period_ends_at' => $validated['grace_period_ends_at'] ?? null,
            ];
        }

        try {
            $this->roundService->updateRound($user, $round, $validated);

            return redirect()->route('admin.academy.rounds.show', $round->uuid)
                ->with('success', 'تم تحديث بيانات الدورة بنجاح!');
        } catch (ValidationException $e) {
            return back()->withErrors($e->errors())->withInput();
        } catch (Exception $e) {
            return back()->with('error', $e->getMessage())->withInput();
        }
    }

    /**
     * Activate a draft round.
     */
    public function activateRound(Request $request, Round $round): RedirectResponse
    {
        if (! $request->user()->canManageCourse($round->course_id)) {
            abort(403, 'غير مصرح لك.');
        }

        try {
            $this->roundService->activateRound($request->user(), $round);

            return back()->with('success', 'تم تفعيل الدورة التدريبية بنجاح!');
        } catch (Exception $e) {
            return back()->with('error', $e->getMessage());
        }
    }

    /**
     * Close an active round.
     */
    public function closeRound(Request $request, Round $round): RedirectResponse
    {
        if (! $request->user()->canManageCourse($round->course_id)) {
            abort(403, 'غير مصرح لك.');
        }

        try {
            $this->roundService->closeRound($request->user(), $round);

            return back()->with('success', 'تم إغلاق الدورة التدريبية بنجاح.');
        } catch (Exception $e) {
            return back()->with('error', $e->getMessage());
        }
    }

    /**
     * Reopen a closed round.
     */
    public function reopenRound(Request $request, Round $round): RedirectResponse
    {
        if (! $request->user()->canManageCourse($round->course_id)) {
            abort(403, 'غير مصرح لك.');
        }

        $validated = $request->validate([
            'new_end_date' => 'required|date|after:now',
            'new_grace_period_ends_at' => 'nullable|date|after:new_end_date',
        ]);

        try {
            $newEndDate = Carbon::parse($validated['new_end_date']);
            $newGraceDate = ! empty($validated['new_grace_period_ends_at']) ? Carbon::parse($validated['new_grace_period_ends_at']) : null;

            $this->roundService->reopenRound($request->user(), $round, $newEndDate, $newGraceDate);

            return back()->with('success', 'تم إعادة فتح الدورة التدريبية وتمديد تاريخ الانتهاء بنجاح!');
        } catch (Exception $e) {
            return back()->with('error', $e->getMessage());
        }
    }

    /**
     * Archive a closed round.
     */
    public function archiveRound(Request $request, Round $round): RedirectResponse
    {
        if (! $request->user()->canManageCourse($round->course_id)) {
            abort(403, 'غير مصرح لك.');
        }

        try {
            $this->roundService->archiveRound($request->user(), $round);

            return back()->with('success', 'تم أرشفة الدورة بنجاح.');
        } catch (Exception $e) {
            return back()->with('error', $e->getMessage());
        }
    }

    /**
     * Restore an archived round to closed state.
     */
    public function restoreRound(Request $request, Round $round): RedirectResponse
    {
        if (! $request->user()->canManageCourse($round->course_id)) {
            abort(403, 'غير مصرح لك.');
        }

        try {
            $this->roundService->restoreRound($request->user(), $round);

            return back()->with('success', 'تم استعادة الدورة من الأرشيف بنجاح.');
        } catch (Exception $e) {
            return back()->with('error', $e->getMessage());
        }
    }

    /**
     * Create an invitation link for a round.
     */
    public function storeInvitationLink(Request $request, Round $round): RedirectResponse
    {
        if (! $request->user()->canManageCourse($round->course_id)) {
            abort(403, 'غير مصرح لك.');
        }

        $validated = $request->validate([
            'name' => 'nullable|string|max:100',
            'max_uses' => 'required|integer|min:1|max:1000',
            'expires_at' => 'required|date|after:now',
        ]);

        try {
            $result = $this->invitationLinkService->createLink($request->user(), $round, $validated);

            $linkUrl = url('/invitation/' . $result['raw_token']);

            return back()->with('new_link_url', $linkUrl)
                ->with('new_link_token', $result['raw_token'])
                ->with('success', 'تم إنشاء رابط الدعوة بنجاح!');
        } catch (Exception $e) {
            return back()->with('error', $e->getMessage());
        }
    }

    /**
     * Suspend an invitation link.
     */
    public function suspendInvitationLink(Request $request, RoundInvitationLink $link): RedirectResponse
    {
        if (! $request->user()->canManageCourse($link->round->course_id)) {
            abort(403, 'غير مصرح لك.');
        }

        try {
            $this->invitationLinkService->suspendLink($request->user(), $link);

            return back()->with('success', 'تم تعليق رابط الدعوة.');
        } catch (Exception $e) {
            return back()->with('error', $e->getMessage());
        }
    }

    /**
     * Reactivate an invitation link.
     */
    public function reactivateInvitationLink(Request $request, RoundInvitationLink $link): RedirectResponse
    {
        if (! $request->user()->canManageCourse($link->round->course_id)) {
            abort(403, 'غير مصرح لك.');
        }

        try {
            $this->invitationLinkService->reactivateLink($request->user(), $link);

            return back()->with('success', 'تم إعادة تفعيل رابط الدعوة.');
        } catch (Exception $e) {
            return back()->with('error', $e->getMessage());
        }
    }

    /**
     * Revoke an invitation link permanently.
     */
    public function revokeInvitationLink(Request $request, RoundInvitationLink $link): RedirectResponse
    {
        if (! $request->user()->canManageCourse($link->round->course_id)) {
            abort(403, 'غير مصرح لك.');
        }

        try {
            $this->invitationLinkService->revokeLink($request->user(), $link);

            return back()->with('success', 'تم إلغاء رابط الدعوة نهائياً.');
        } catch (Exception $e) {
            return back()->with('error', $e->getMessage());
        }
    }

    /**
     * Manually enroll a student in a round.
     */
    public function storeEnrollment(Request $request, Round $round): RedirectResponse
    {
        if (! $request->user()->canManageCourse($round->course_id)) {
            abort(403, 'غير مصرح لك.');
        }

        $validated = $request->validate([
            'user_uuid' => 'required|uuid',
            'notes' => 'nullable|string|max:500',
        ]);

        try {
            $student = User::where('uuid', $validated['user_uuid'])->firstOrFail();
            $this->enrollmentService->enrollManually($request->user(), $round, $student);

            return back()->with('success', "تم تسجيل الطالب ({$student->name}) في الدورة بنجاح!");
        } catch (Exception $e) {
            return back()->with('error', $e->getMessage());
        }
    }

    /**
     * Cancel a student enrollment.
     */
    public function cancelEnrollment(Request $request, RoundEnrollment $enrollment): RedirectResponse
    {
        if (! $request->user()->canManageCourse($enrollment->round->course_id)) {
            abort(403, 'غير مصرح لك.');
        }

        $validated = $request->validate([
            'reason' => 'required|string|max:500',
        ]);

        try {
            $this->enrollmentService->cancelEnrollment($request->user(), $enrollment, $validated['reason']);

            return back()->with('success', 'تم إلغاء اشتراك الطالب بنجاح.');
        } catch (Exception $e) {
            return back()->with('error', $e->getMessage());
        }
    }

    /**
     * Reactivate a cancelled enrollment.
     */
    public function reactivateEnrollment(Request $request, RoundEnrollment $enrollment): RedirectResponse
    {
        if (! $request->user()->canManageCourse($enrollment->round->course_id)) {
            abort(403, 'غير مصرح لك.');
        }

        try {
            $this->enrollmentService->reactivateEnrollment($request->user(), $enrollment);

            return back()->with('success', 'تم إعادة تفعيل اشتراك الطالب بنجاح.');
        } catch (Exception $e) {
            return back()->with('error', $e->getMessage());
        }
    }

    /**
     * Assign an admin to manage a course (Supervisor only).
     */
    public function assignCourseAdmin(Request $request, Course $course): RedirectResponse
    {
        if (! $request->user()->isSupervisor()) {
            abort(403, 'فقط المشرف العام يملك صلاحية إسناد مديري الكورسات.');
        }

        $validated = $request->validate([
            'admin_uuid' => 'required|uuid',
        ]);

        $admin = User::where('uuid', $validated['admin_uuid'])->where('is_admin', true)->firstOrFail();

        try {
            $this->roundService->assignCourseAdmin($request->user(), $course, $admin);

            return back()->with('success', "تم إسناد المشرف ({$admin->name}) إلى الكورس بنجاح!");
        } catch (Exception $e) {
            return back()->with('error', $e->getMessage());
        }
    }

    /**
     * Remove an admin assignment from a course (Supervisor only).
     */
    public function removeCourseAdmin(Request $request, Course $course, User $admin): RedirectResponse
    {
        if (! $request->user()->isSupervisor()) {
            abort(403, 'فقط المشرف العام يملك صلاحية تعديل مديري الكورسات.');
        }

        try {
            $this->roundService->removeCourseAdmin($request->user(), $course, $admin);

            return back()->with('success', "تم إلغاء إسناد المشرف ({$admin->name}) بنجاح.");
        } catch (Exception $e) {
            return back()->with('error', $e->getMessage());
        }
    }
}
