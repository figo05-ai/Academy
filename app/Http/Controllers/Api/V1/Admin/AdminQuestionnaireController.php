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
