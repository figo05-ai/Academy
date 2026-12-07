<?php

namespace App\Services;

use App\Models\AuditLog;
use App\Models\Certificate;
use App\Models\Course;
use App\Models\Round;
use App\Models\RoundEnrollment;
use App\Models\Session;
use App\Models\StudentProjectSubmission;
use App\Models\User;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\ValidationException;

class CourseService
{
    /**
     * List all courses with scoped authorization, search, filters, and computed metrics.
     */
    public function listCourses(User $admin, array $filters = []): Collection
    {
        $courses = $this->buildCourseListQuery($admin, $filters)
            ->get();

        return $this->decorateCoursesWithMetrics($courses);
    }

    /**
     * Paginated course listing with the same scoping, filters, and computed metrics.
     *
     * Pagination is opt-in so existing consumers that expect a flat "data" array
     * (questionnaires, rounds, tests) keep working unchanged.
     */
    public function listCoursesPaginated(User $admin, array $filters = [], int $perPage = 9, int $page = 1): LengthAwarePaginator
    {
        $paginator = $this->buildCourseListQuery($admin, $filters)
            ->paginate($perPage, ['*'], 'page', max(1, $page));

        $paginator->setCollection(
            $this->decorateCoursesWithMetrics($paginator->getCollection())
        );

        return $paginator;
    }

    /**
     * Build the filtered, scoped, and sorted course query shared by both listings.
     */
    protected function buildCourseListQuery(User $admin, array $filters)
    {
        $query = Course::query();

        // Scope to assigned courses if admin is a Course Admin (not Global Supervisor)
        if (! $admin->isSupervisor()) {
            $query->whereIn('courses.id', $admin->assignedCourses()->pluck('courses.id'));
        }

        // Search by title or description
        if (! empty($filters['search'])) {
            $search = trim($filters['search']);
            $query->where(function ($q) use ($search) {
                $q->where('title', 'like', "%{$search}%")
                  ->orWhere('description', 'like', "%{$search}%");
            });
        }

        // Filter by round status
        if (! empty($filters['round_status'])) {
            match ($filters['round_status']) {
                'active' => $query->whereHas('rounds', fn ($q) => $q->where('status', 'active')),
                'draft' => $query->whereHas('rounds', fn ($q) => $q->where('status', 'draft')),
                'closed' => $query->whereHas('rounds', fn ($q) => $q->where('status', 'closed')),
                'archived' => $query->whereHas('rounds', fn ($q) => $q->where('status', 'archived')),
                'no_rounds' => $query->whereDoesntHave('rounds'),
                default => null,
            };
        }

        // Sorting
        $sortBy = $filters['sort_by'] ?? 'latest';
        match ($sortBy) {
            'oldest' => $query->orderBy('created_at', 'asc'),
            'title_asc' => $query->orderBy('title', 'asc'),
            'title_desc' => $query->orderBy('title', 'desc'),
            'price_asc' => $query->orderBy('price', 'asc'),
            'price_desc' => $query->orderBy('price', 'desc'),
            default => $query->orderBy('created_at', 'desc'),
        };

        return $query->with([
            'assignedAdmins:id,uuid,name,email',
            'instructors:id,uuid,slug,name',
            'topics',
        ])
        ->withCount([
            'rounds',
            'rounds as active_rounds_count' => fn ($q) => $q->where('status', 'active'),
            'rounds as draft_rounds_count' => fn ($q) => $q->where('status', 'draft'),
            'rounds as closed_rounds_count' => fn ($q) => $q->where('status', 'closed'),
            'rounds as archived_rounds_count' => fn ($q) => $q->where('status', 'archived'),
            'sessions as sessions_count',
            'users as legacy_students_count' => fn ($q) => $q->where('course_user.status', 'active'),
        ]);
    }

    /**
     * Attach round enrollment counts and deletion safety metadata to each course.
     */
    protected function decorateCoursesWithMetrics(Collection $courses): Collection
    {
        return $courses->map(function (Course $course) {
            $roundIds = $course->rounds()->pluck('id');
            $roundStudentsCount = RoundEnrollment::whereIn('round_id', $roundIds)
                ->where('status', 'active')
                ->distinct('user_id')
                ->count('user_id');

            $course->round_students_count = $roundStudentsCount;
            $course->total_students_count = (int) $course->legacy_students_count + $roundStudentsCount;

            $safety = $this->checkDeletionSafety($course);
            $course->can_delete = $safety['can_delete'];
            $course->delete_block_reasons = $safety['reasons'];

            return $course;
        });
    }

    /**
     * Retrieve single course full details including sessions, rounds, admins, and metrics.
     */
    public function getCourseDetails(User $admin, Course $course): Course
    {
        $course->load([
            'sessions' => fn ($q) => $q->orderBy('order_number'),
            'rounds.projectRequirement',
            'assignedAdmins:id,uuid,name,email',
            'instructors:id,uuid,slug,name',
            'topics',
            'defaultCertificateTemplate',
        ]);

        $course->loadCount([
            'rounds',
            'rounds as active_rounds_count' => fn ($q) => $q->where('status', 'active'),
            'rounds as draft_rounds_count' => fn ($q) => $q->where('status', 'draft'),
            'rounds as closed_rounds_count' => fn ($q) => $q->where('status', 'closed'),
            'rounds as archived_rounds_count' => fn ($q) => $q->where('status', 'archived'),
            'sessions as sessions_count',
            'users as legacy_students_count' => fn ($q) => $q->where('course_user.status', 'active'),
        ]);

        $roundIds = $course->rounds()->pluck('id');
        $roundStudentsCount = RoundEnrollment::whereIn('round_id', $roundIds)
            ->where('status', 'active')
            ->distinct('user_id')
            ->count('user_id');

        $course->round_students_count = $roundStudentsCount;
        $course->total_students_count = (int) $course->legacy_students_count + $roundStudentsCount;

        $safety = $this->checkDeletionSafety($course);
        $course->can_delete = $safety['can_delete'];
        $course->delete_block_reasons = $safety['reasons'];

        return $course;
    }

    /**
     * Create a new course with audit logging.
     */
    public function createCourse(User $admin, array $data, ?UploadedFile $imageFile = null): Course
    {
        return DB::transaction(function () use ($admin, $data, $imageFile) {
            $imagePath = null;
            if ($imageFile) {
                $imagePath = $imageFile->store('courses', 'public');
            } elseif (! empty($data['image_path'])) {
                $imagePath = $data['image_path'];
            }

            $placement = $data['catalog_placement'] ?? 'general';
            $course = Course::create([
                'title' => trim($data['title']),
                'description' => trim($data['description']),
                'price' => (float) $data['price'],
                'image_path' => $imagePath,
                'certificate_template' => $data['certificate_template'] ?? 'default',
                'catalog_placement' => $placement,
                'training_program' => $placement === 'training_program' ? ($data['training_program'] ?? null) : null,
                'delivery_mode' => $data['delivery_mode'] ?? null,
                'has_digital_content' => filter_var($data['has_digital_content'] ?? false, FILTER_VALIDATE_BOOLEAN),
                'is_published' => array_key_exists('is_published', $data)
                    ? filter_var($data['is_published'], FILTER_VALIDATE_BOOLEAN)
                    : true,
                'is_featured' => filter_var($data['is_featured'] ?? false, FILTER_VALIDATE_BOOLEAN),
            ]);

            if (array_key_exists('instructor_ids', $data) && is_array($data['instructor_ids'])) {
                $course->instructors()->sync($data['instructor_ids']);
            }

            $this->syncTopics($course, $data['topics'] ?? []);

            AuditLog::record($admin, 'course_created', $course, null, [
                'uuid' => $course->uuid,
                'title' => $course->title,
                'price' => $course->price,
                'image_path' => $course->image_path,
            ]);

            return $course;
        });
    }

    /**
     * Update an existing course with audit logging.
     */
    public function updateCourse(User $admin, Course $course, array $data, ?UploadedFile $imageFile = null): Course
    {
        return DB::transaction(function () use ($admin, $course, $data, $imageFile) {
            $course = Course::where('id', $course->id)->lockForUpdate()->first();
            $oldValues = [
                'title' => $course->title,
                'description' => $course->description,
                'price' => $course->price,
                'image_path' => $course->image_path,
                'certificate_template' => $course->certificate_template,
            ];

            if ($imageFile) {
                // If old image exists and is not the historical production image, remove it
                if ($course->image_path &&
                    ! str_contains($course->image_path, 'OCFvAWZh1J2ntu6haRNolYrqFkQNxcbXoZDmG3Wq') &&
                    Storage::disk('public')->exists($course->image_path)) {
                    Storage::disk('public')->delete($course->image_path);
                }
                $course->image_path = $imageFile->store('courses', 'public');
            } elseif (isset($data['image_path'])) {
                $course->image_path = $data['image_path'];
            }

            if (isset($data['title'])) {
                $course->title = trim($data['title']);
            }
            if (isset($data['description'])) {
                $course->description = trim($data['description']);
            }
            if (isset($data['price'])) {
                $course->price = (float) $data['price'];
            }
            if (isset($data['certificate_template'])) {
                $course->certificate_template = trim($data['certificate_template']);
            }
            if (array_key_exists('catalog_placement', $data)) {
                $course->catalog_placement = $data['catalog_placement'] ?: 'general';
                if ($course->catalog_placement !== 'training_program') {
                    $course->training_program = null;
                }
            }
            if (array_key_exists('training_program', $data) && $course->catalog_placement === 'training_program') {
                $course->training_program = $data['training_program'] ?: null;
            }
            if (array_key_exists('delivery_mode', $data)) {
                $course->delivery_mode = $data['delivery_mode'] ?: null;
            }
            if (array_key_exists('has_digital_content', $data)) {
                $course->has_digital_content = filter_var($data['has_digital_content'], FILTER_VALIDATE_BOOLEAN);
            }
            if (array_key_exists('is_published', $data)) {
                $course->is_published = filter_var($data['is_published'], FILTER_VALIDATE_BOOLEAN);
            }
            if (array_key_exists('is_featured', $data)) {
                $course->is_featured = filter_var($data['is_featured'], FILTER_VALIDATE_BOOLEAN);
            }

            $course->save();

            if (array_key_exists('instructor_ids', $data) && is_array($data['instructor_ids'])) {
                $course->instructors()->sync($data['instructor_ids']);
            }

            if (array_key_exists('topics', $data)) {
                $this->syncTopics($course, $data['topics'] ?? []);
            }

            AuditLog::record($admin, 'course_updated', $course, $oldValues, [
                'title' => $course->title,
                'description' => $course->description,
                'price' => $course->price,
                'image_path' => $course->image_path,
                'certificate_template' => $course->certificate_template,
            ]);

            return $course;
        });
    }

    /**
     * Replace the course's managed topic list.
     */
    protected function syncTopics(Course $course, array $topics): void
    {
        $course->topics()->delete();

        $order = 0;
        foreach (array_values($topics) as $topic) {
            $title = trim((string) ($topic['title'] ?? ''));
            if ($title === '') {
                continue;
            }

            $course->topics()->create([
                'title' => $title,
                'description' => filled($topic['description'] ?? null) ? trim((string) $topic['description']) : null,
                'display_order' => $order++,
            ]);
        }
    }

    /**
     * Safely delete a course, enforcing integrity constraints.
     */
    public function deleteCourse(User $admin, Course $course): void
    {
        DB::transaction(function () use ($admin, $course) {
            $course = Course::where('id', $course->id)->lockForUpdate()->first();
            $safety = $this->checkDeletionSafety($course);

            if (! $safety['can_delete']) {
                throw ValidationException::withMessages([
                    'course' => $safety['reasons'],
                ]);
            }

            $oldValues = [
                'uuid' => $course->uuid,
                'title' => $course->title,
                'price' => $course->price,
            ];

            // Safely delete image if not historical original
            if ($course->image_path &&
                ! str_contains($course->image_path, 'OCFvAWZh1J2ntu6haRNolYrqFkQNxcbXoZDmG3Wq') &&
                Storage::disk('public')->exists($course->image_path)) {
                Storage::disk('public')->delete($course->image_path);
            }

            $course->delete();

            AuditLog::record($admin, 'course_deleted', $course, $oldValues, null);
        });
    }

    /**
     * Check whether a course can be safely deleted or if business rules protect it.
     */
    public function checkDeletionSafety(Course $course): array
    {
        $reasons = [];

        // 1. Protected original historical course
        if ($course->id === 1 || $course->uuid === '97f4d1ce-6e1f-4526-9bdf-0a3500ec2150') {
            $reasons[] = 'لا يمكن حذف الكورس الأصلي التاريخي المستعاد من النسخة الاحتياطية للإنتاج.';
        }

        // 2. Dependent Rounds
        $roundsCount = $course->rounds()->count();
        if ($roundsCount > 0) {
            $reasons[] = "يوجد {$roundsCount} دفعة تدريبية مرتبطة بهذا الكورس.";
        }

        // 3. Dependent Course Sessions
        $sessionsCount = $course->sessions()->count();
        if ($sessionsCount > 0) {
            $reasons[] = "يوجد {$sessionsCount} محاضرة مسجلة في محتوى الكورس.";
        }

        // 4. Dependent Legacy Student Enrollments
        $legacyCount = $course->users()->count();
        if ($legacyCount > 0) {
            $reasons[] = "يوجد {$legacyCount} متدرب مسجل تاريخياً في هذا الكورس.";
        }

        // 5. Dependent Round Enrollments
        $roundIds = $course->rounds()->pluck('id');
        $roundEnrollmentsCount = RoundEnrollment::whereIn('round_id', $roundIds)->count();
        if ($roundEnrollmentsCount > 0) {
            $reasons[] = "يوجد {$roundEnrollmentsCount} اشتراك متدرب في دفعات الكورس.";
        }

        // 6. Dependent Project Submissions
        $submissionsCount = StudentProjectSubmission::whereIn('round_id', $roundIds)->count();
        if ($submissionsCount > 0) {
            $reasons[] = "يوجد {$submissionsCount} تسليم مشاريع تخرج تابعة لدفعات الكورس.";
        }

        // 7. Dependent Certificates
        $certificatesCount = Certificate::whereIn('round_id', $roundIds)->count();
        if ($certificatesCount > 0) {
            $reasons[] = "يوجد {$certificatesCount} شهادة معتمدة تم إصدارها لمتدربي الكورس.";
        }

        // 8. Dependent Certificate Templates
        $templatesCount = $course->certificateTemplates()->count();
        if ($templatesCount > 0) {
            $reasons[] = "يوجد {$templatesCount} قالب شهادة مرتبط بهذا الكورس.";
        }

        return [
            'can_delete' => empty($reasons),
            'reasons' => $reasons,
        ];
    }

    /**
     * Add a session to course.
     */
    public function addSession(User $admin, Course $course, array $data): Session
    {
        return DB::transaction(function () use ($admin, $course, $data) {
            $maxOrder = $course->sessions()->max('order_number') ?? 0;

            $session = $course->sessions()->create([
                'title' => trim($data['title']),
                'category_name' => ! empty($data['category_name']) ? trim($data['category_name']) : 'المحاضرات',
                'description' => $data['description'] ?? null,
                'drive_link' => $data['drive_link'] ?? null,
                'facebook_group_link' => $data['facebook_group_link'] ?? null,
                'order_number' => $maxOrder + 1,
            ]);

            AuditLog::record($admin, 'session_created', $course, null, [
                'session_id' => $session->id,
                'title' => $session->title,
                'order_number' => $session->order_number,
            ]);

            return $session;
        });
    }

    /**
     * Update an existing session.
     */
    public function updateSession(User $admin, Course $course, Session $session, array $data): Session
    {
        return DB::transaction(function () use ($admin, $course, $session, $data) {
            if ($session->course_id !== $course->id) {
                throw new \DomainException('المحاضرة غير تابعة لهذه الدورة التدريبية.');
            }

            $oldValues = $session->toArray();

            if (isset($data['title'])) {
                $session->title = trim($data['title']);
            }
            if (isset($data['category_name'])) {
                $session->category_name = trim($data['category_name']);
            }
            if (isset($data['description'])) {
                $session->description = $data['description'];
            }
            if (array_key_exists('drive_link', $data)) {
                $session->drive_link = $data['drive_link'];
            }
            if (array_key_exists('facebook_group_link', $data)) {
                $session->facebook_group_link = $data['facebook_group_link'];
            }

            $session->save();

            AuditLog::record($admin, 'session_updated', $course, $oldValues, $session->toArray());

            return $session;
        });
    }

    /**
     * Delete a session.
     */
    public function deleteSession(User $admin, Course $course, Session $session): void
    {
        DB::transaction(function () use ($admin, $course, $session) {
            if ($session->course_id !== $course->id) {
                throw new \DomainException('المحاضرة غير تابعة لهذه الدورة التدريبية.');
            }

            $oldValues = $session->toArray();
            $deletedOrder = $session->order_number;

            $session->delete();

            // Re-sequence remaining sessions
            $course->sessions()
                ->where('order_number', '>', $deletedOrder)
                ->decrement('order_number');

            AuditLog::record($admin, 'session_deleted', $course, $oldValues, null);
        });
    }

    /**
     * Reorder sessions of a course.
     */
    public function reorderSessions(User $admin, Course $course, array $orderedIds): void
    {
        DB::transaction(function () use ($admin, $course, $orderedIds) {
            foreach ($orderedIds as $index => $sessionId) {
                Session::where('course_id', $course->id)
                    ->where('id', $sessionId)
                    ->update(['order_number' => $index + 1]);
            }

            AuditLog::record($admin, 'sessions_reordered', $course, null, ['ordered_ids' => $orderedIds]);
        });
    }
}
