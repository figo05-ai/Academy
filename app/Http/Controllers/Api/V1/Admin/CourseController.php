<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Requests\V1\ReorderSessionsApiRequest;
use App\Http\Requests\V1\StoreCourseApiRequest;
use App\Http\Requests\V1\StoreSessionApiRequest;
use App\Http\Requests\V1\UpdateCourseApiRequest;
use App\Http\Requests\V1\UpdateSessionApiRequest;
use App\Http\Resources\V1\CourseAdminResource;
use App\Models\Course;
use App\Models\Session;
use App\Services\CourseService;
use Exception;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Routing\Controller;
use Illuminate\Support\Facades\Gate;
use Illuminate\Validation\ValidationException;

class CourseController extends Controller
{
    public function __construct(
        protected CourseService $courseService
    ) {}

    /**
     * List all courses with metrics, search, filtering, and sorting.
     *
     * Pass `per_page` to opt into server-side pagination (with a `meta` block);
     * without it, the response keeps the original flat `data` array shape.
     */
    public function index(Request $request): AnonymousResourceCollection|JsonResponse
    {
        Gate::authorize('viewAny', Course::class);

        $validated = $request->validate([
            'search' => 'nullable|string|max:191',
            'round_status' => 'nullable|in:active,draft,closed,archived,no_rounds',
            'sort_by' => 'nullable|in:latest,oldest,title_asc,title_desc,price_asc,price_desc',
            'per_page' => 'nullable|integer|min:1|max:100',
            'page' => 'nullable|integer|min:1',
        ]);

        $filters = [
            'search' => $validated['search'] ?? null,
            'round_status' => $validated['round_status'] ?? null,
            'sort_by' => $validated['sort_by'] ?? 'latest',
        ];

        if (! isset($validated['per_page'])) {
            $courses = $this->courseService->listCourses($request->user(), $filters);

            return CourseAdminResource::collection($courses);
        }

        $paginator = $this->courseService->listCoursesPaginated(
            $request->user(),
            $filters,
            (int) $validated['per_page'],
            (int) ($validated['page'] ?? 1),
        );

        return response()->json([
            'data' => CourseAdminResource::collection($paginator->getCollection())->resolve(),
            'meta' => [
                'current_page' => $paginator->currentPage(),
                'last_page' => $paginator->lastPage(),
                'per_page' => $paginator->perPage(),
                'total' => $paginator->total(),
                'from' => $paginator->firstItem(),
                'to' => $paginator->lastItem(),
            ],
        ]);
    }

    /**
     * Store a newly created course.
     */
    public function store(StoreCourseApiRequest $request): JsonResponse
    {
        Gate::authorize('create', Course::class);

        try {
            $course = $this->courseService->createCourse(
                $request->user(),
                $request->validated(),
                $request->file('image')
            );

            return (new CourseAdminResource($this->courseService->getCourseDetails($request->user(), $course)))
                ->response()
                ->setStatusCode(201);
        } catch (ValidationException $e) {
            return response()->json([
                'message' => $e->getMessage(),
                'errors' => $e->errors(),
            ], 422);
        } catch (Exception $e) {
            return response()->json([
                'message' => 'فشل إنشاء الدورة التدريبية: ' . $e->getMessage(),
            ], 500);
        }
    }

    /**
     * Display a specific course with full operational details.
     */
    public function show(Request $request, Course $course): CourseAdminResource
    {
        Gate::authorize('view', $course);

        $detailedCourse = $this->courseService->getCourseDetails($request->user(), $course);

        return new CourseAdminResource($detailedCourse);
    }

    /**
     * Update an existing course.
     */
    public function update(UpdateCourseApiRequest $request, Course $course): JsonResponse
    {
        Gate::authorize('update', $course);

        try {
            $updated = $this->courseService->updateCourse(
                $request->user(),
                $course,
                $request->validated(),
                $request->file('image')
            );

            return (new CourseAdminResource($this->courseService->getCourseDetails($request->user(), $updated)))
                ->response()
                ->setStatusCode(200);
        } catch (ValidationException $e) {
            return response()->json([
                'message' => $e->getMessage(),
                'errors' => $e->errors(),
            ], 422);
        } catch (Exception $e) {
            return response()->json([
                'message' => 'فشل تحديث الدورة التدريبية: ' . $e->getMessage(),
            ], 500);
        }
    }

    /**
     * Safely delete a course enforcing business rules and dependency checks.
     */
    public function destroy(Request $request, Course $course): JsonResponse
    {
        Gate::authorize('delete', $course);

        try {
            $this->courseService->deleteCourse($request->user(), $course);

            return response()->json([
                'success' => true,
                'message' => 'تم حذف الدورة التدريبية بنجاح.',
            ], 200);
        } catch (ValidationException $e) {
            return response()->json([
                'message' => 'لا يمكن حذف هذه الدورة التدريبية لوجود ارتباطات تشغيلية معتمدة.',
                'errors' => $e->errors(),
            ], 422);
        } catch (Exception $e) {
            return response()->json([
                'message' => 'فشل حذف الدورة التدريبية: ' . $e->getMessage(),
            ], 500);
        }
    }

    /**
     * List all sessions for a course.
     */
    public function sessions(Request $request, Course $course): JsonResponse
    {
        Gate::authorize('view', $course);

        $sessions = $course->sessions()->orderBy('order_number')->get()->map(fn ($s) => [
            'id' => $s->id,
            'order_number' => $s->order_number,
            'category_name' => $s->category_name ?? 'المحاضرات',
            'title' => $s->title,
            'description' => $s->description,
            'drive_link' => $s->drive_link,
            'facebook_group_link' => $s->facebook_group_link,
        ]);

        return response()->json([
            'course' => [
                'uuid' => $course->uuid,
                'title' => $course->title,
            ],
            'sessions' => $sessions,
        ]);
    }

    /**
     * Store a new session for a course.
     */
    public function storeSession(StoreSessionApiRequest $request, Course $course): JsonResponse
    {
        Gate::authorize('update', $course);

        $session = $this->courseService->addSession($request->user(), $course, $request->validated());

        return response()->json([
            'success' => true,
            'message' => 'تمت إضافة المحاضرة بنجاح.',
            'session' => [
                'id' => $session->id,
                'order_number' => $session->order_number,
                'category_name' => $session->category_name,
                'title' => $session->title,
                'description' => $session->description,
                'drive_link' => $session->drive_link,
                'facebook_group_link' => $session->facebook_group_link,
            ],
        ], 201);
    }

    /**
     * Update an existing session.
     */
    public function updateSession(UpdateSessionApiRequest $request, Course $course, Session $session): JsonResponse
    {
        Gate::authorize('update', $course);

        $updated = $this->courseService->updateSession($request->user(), $course, $session, $request->validated());

        return response()->json([
            'success' => true,
            'message' => 'تم تحديث المحاضرة بنجاح.',
            'session' => [
                'id' => $updated->id,
                'order_number' => $updated->order_number,
                'category_name' => $updated->category_name,
                'title' => $updated->title,
                'description' => $updated->description,
                'drive_link' => $updated->drive_link,
                'facebook_group_link' => $updated->facebook_group_link,
            ],
        ]);
    }

    /**
     * Delete an existing session.
     */
    public function destroySession(Request $request, Course $course, Session $session): JsonResponse
    {
        Gate::authorize('update', $course);

        $this->courseService->deleteSession($request->user(), $course, $session);

        return response()->json([
            'success' => true,
            'message' => 'تم حذف المحاضرة وإعادة ترتيب المحاضرات بنجاح.',
        ]);
    }

    /**
     * Reorder sessions of a course.
     */
    public function reorderSessions(ReorderSessionsApiRequest $request, Course $course): JsonResponse
    {
        Gate::authorize('update', $course);

        $this->courseService->reorderSessions($request->user(), $course, $request->validated()['order']);

        return response()->json([
            'success' => true,
            'message' => 'تم تحديث ترتيب المحاضرات بنجاح.',
        ]);
    }

    /**
     * Compare owner-approved catalog course definitions against existing database courses.
     */
    public function catalogCompare(Request $request): JsonResponse
    {
        Gate::authorize('create', Course::class);

        $existingCourses = Course::all();

        // 6 official owner-approved courses from company catalog (pages 7, 8, 9)
        $catalogCourses = [
            [
                'id' => 'technical-office-diploma',
                'title' => 'دبلومة المكتب الفني الشاملة',
                'title_en' => 'Technical Office Diploma (TOD)',
                'category' => 'المكتب الفني',
                'catalog_source' => 'كتالوج الأكاديمية — صفحة 7',
                'description' => 'تأهيل متكامل لمهندسي المكتب الفني يغطي حصر الكميات، إعداد المستخلصات، دراسة الأسعار، وإدارة وتوثيق مشروعات اللآندسكيب وفق أصول التنفيذ.',
                'image_path' => 'images/courses/technical-office-diploma.jpg',
                'suggested_price' => 3500.00,
            ],
            [
                'id' => 'autocad-2d-landscape',
                'title' => 'تصميم اللآندسكيب بالأوتوكاد',
                'title_en' => 'AutoCAD for Landscape Design (2D)',
                'category' => 'تصميم اللآندسكيب',
                'catalog_source' => 'كتالوج الأكاديمية — صفحة 8',
                'description' => 'إعداد المخططات التنفيذية والرسومات التفصيلية ثنائية الأبعاد، وتوزيع عناصر الهاردسكيب والسوفتسكيب وفق المعايير الفنية المعتمدة.',
                'image_path' => 'images/courses/autocad-2d-render.webp',
                'suggested_price' => 1500.00,
            ],
            [
                'id' => 'sketchup-lumion-landscape',
                'title' => 'تصميم اللآندسكيب بـ SketchUp و Lumion',
                'title_en' => 'SketchUp & Lumion for Landscape Design',
                'category' => 'تصميم اللآندسكيب',
                'catalog_source' => 'كتالوج الأكاديمية — صفحة 8',
                'description' => 'النمذجة ثلاثية الأبعاد للمشاريع، إضافة الخامات والإضاءة الواقعية، وإنتاج لقطات وفيديوهات إظهار معماري احترافية تحاكي الواقع.',
                'image_path' => 'images/courses/sketchup-lumion-render.webp',
                'suggested_price' => 1800.00,
            ],
            [
                'id' => '3dsmax-corona-landscape',
                'title' => 'تصميم اللآندسكيب بـ 3ds Max و Corona',
                'title_en' => '3ds Max & Corona Render',
                'category' => 'تصميم اللآندسكيب',
                'catalog_source' => 'كتالوج الأكاديمية — صفحة 8',
                'description' => 'الإخراج والنمذجة المعمارية المتقدمة، محاكاة المواد الطبيعية، وضبط الإضاءة الاحترافية لإنتاج مناظير لآندسكيب عالية الدقة والواقعية.',
                'image_path' => 'images/courses/3dsmax-corona-render.webp',
                'suggested_price' => 2200.00,
            ],
            [
                'id' => 'irrigation-core-package',
                'title' => 'تصميم شبكات الري — الباقة الأساسية',
                'title_en' => 'Irrigation Design — Core Package',
                'category' => 'تصميم شبكات الري',
                'catalog_source' => 'كتالوج الأكاديمية — صفحة 9',
                'description' => 'أسس الهيدروليكا، حسابات الضغوط والأقطار، وحساب الاحتياجات المائية للنباتات، مع التصميم اليدوي والتطبيقي لشبكات الري الأوتوماتيكية.',
                'image_path' => 'images/courses/irrigation-core-package.jpg',
                'suggested_price' => 1800.00,
            ],
            [
                'id' => 'irrigation-master-package',
                'title' => 'تصميم شبكات الري — باقة الاحتراف',
                'title_en' => 'Irrigation Design — Master Package',
                'category' => 'تصميم شبكات الري',
                'catalog_source' => 'كتالوج الأكاديمية — صفحة 9',
                'description' => 'التصميم المتقدم لشبكات الري باستخدام أحدث البرامج الهندسية (RainCAD و WaterGEMS)، مع محاكاة الضغوط ومحطات الطلمبات للمشاريع الكبرى.',
                'image_path' => 'images/courses/irrigation-master-package.jpg',
                'suggested_price' => 2800.00,
            ],
        ];

        $comparison = array_map(function ($cat) use ($existingCourses) {
            $matched = $existingCourses->first(function ($c) use ($cat) {
                return trim($c->title) === trim($cat['title']) ||
                       str_contains($c->title, $cat['title']);
            });

            return [
                ...$cat,
                'exists_in_database' => (bool) $matched,
                'existing_course_uuid' => $matched?->uuid,
                'existing_price' => $matched ? (float) $matched->price : null,
            ];
        }, $catalogCourses);

        return response()->json([
            'comparison' => $comparison,
            'summary' => [
                'total_catalog_courses' => count($catalogCourses),
                'existing_in_database' => count(array_filter($comparison, fn ($c) => $c['exists_in_database'])),
                'missing_from_database' => count(array_filter($comparison, fn ($c) => ! $c['exists_in_database'])),
            ],
        ]);
    }
}
