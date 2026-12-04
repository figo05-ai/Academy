<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Requests\V1\StoreQuestionnaireQuestionRequest;
use App\Http\Resources\V1\QuestionnaireQuestionResource;
use App\Models\Course;
use App\Models\QuestionnaireQuestion;
use App\Services\QuestionnaireService;
use Exception;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Routing\Controller;
use Illuminate\Validation\ValidationException;

use App\Http\Requests\V1\UpdateQuestionnaireQuestionRequest;
use Illuminate\Http\Request;

class AdminQuestionnaireController extends Controller
{
    public function __construct(
        protected QuestionnaireService $questionnaireService
    ) {}

    /**
     * List all questions for a course.
     */
    public function index(Course $course): AnonymousResourceCollection
    {
        if (! auth()->user()->canManageCourse($course->id)) {
            abort(403, 'Unauthorized access to course.');
        }

        $questions = $course->questionnaireQuestions()->orderBy('sort_order')->orderBy('id')->get();

        return QuestionnaireQuestionResource::collection($questions);
    }

    /**
     * Create a questionnaire question for a course.
     */
    public function store(StoreQuestionnaireQuestionRequest $request, Course $course): JsonResponse
    {
        try {
            $question = $this->questionnaireService->createQuestion(
                $request->user(),
                $course,
                $request->validated()
            );

            return (new QuestionnaireQuestionResource($question))->response()->setStatusCode(201);
        } catch (ValidationException $e) {
            return response()->json([
                'message' => $e->getMessage(),
                'errors' => $e->errors(),
            ], 422);
        } catch (Exception $e) {
            return response()->json(['message' => $e->getMessage()], 422);
        }
    }

    /**
     * Update a questionnaire question with version immutability.
     */
    public function update(
        UpdateQuestionnaireQuestionRequest $request,
        Course $course,
        QuestionnaireQuestion $question
    ): JsonResponse {
        try {
            $updated = $this->questionnaireService->updateQuestion(
                $request->user(),
                $course,
                $question,
                $request->validated()
            );

            return (new QuestionnaireQuestionResource($updated))->response()->setStatusCode(200);
        } catch (ValidationException $e) {
            return response()->json([
                'message' => $e->getMessage(),
                'errors' => $e->errors(),
            ], 422);
        } catch (Exception $e) {
            return response()->json(['message' => $e->getMessage()], 422);
        }
    }

    /**
     * Safely delete or deactivate a questionnaire question.
     */
    public function destroy(Course $course, QuestionnaireQuestion $question): JsonResponse
    {
        try {
            $this->questionnaireService->deleteQuestion(
                auth()->user(),
                $course,
                $question
            );

            return response()->json(['message' => 'تم تحديث أو حذف السؤال بنجاح.'], 200);
        } catch (Exception $e) {
            return response()->json(['message' => $e->getMessage()], 422);
        }
    }

    /**
     * Reorder questionnaire questions.
     */
    public function reorder(Request $request, Course $course): JsonResponse
    {
        $validated = $request->validate([
            'question_uuids' => 'required|array',
            'question_uuids.*' => 'uuid|exists:questionnaire_questions,uuid',
        ]);

        try {
            $this->questionnaireService->reorderQuestions(
                $request->user(),
                $course,
                $validated['question_uuids']
            );

            return response()->json(['message' => 'تم إعادة ترتيب الأسئلة بنجاح.'], 200);
        } catch (Exception $e) {
            return response()->json(['message' => $e->getMessage()], 422);
        }
    }

    /**
     * Get aggregate statistics and answers for course questionnaire.
     */
    public function stats(Course $course): JsonResponse
    {
        try {
            $stats = $this->questionnaireService->getCourseAggregateStats(auth()->user(), $course);

            return response()->json(['data' => $stats], 200);
        } catch (Exception $e) {
            return response()->json(['message' => $e->getMessage()], 422);
        }
    }
}
