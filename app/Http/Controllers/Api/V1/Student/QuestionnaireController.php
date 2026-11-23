<?php

namespace App\Http\Controllers\Api\V1\Student;

use App\Http\Requests\V1\SubmitQuestionnaireRequest;
use App\Http\Resources\V1\QuestionnaireQuestionResource;
use App\Http\Resources\V1\QuestionnaireSubmissionResource;
use App\Models\Certificate;
use App\Services\QuestionnaireService;
use Exception;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Routing\Controller;
use Illuminate\Support\Facades\Gate;
use Illuminate\Validation\ValidationException;

class QuestionnaireController extends Controller
{
    public function __construct(
        protected QuestionnaireService $questionnaireService
    ) {}

    /**
     * Get active questionnaire questions for a certificate's course.
     */
    public function getQuestions(Certificate $certificate): AnonymousResourceCollection
    {
        Gate::authorize('view', $certificate);

        $questions = $this->questionnaireService->getQuestionsForCertificate($certificate);

        return QuestionnaireQuestionResource::collection($questions);
    }

    /**
     * Submit questionnaire evaluation for a certificate.
     */
    public function submit(SubmitQuestionnaireRequest $request, Certificate $certificate): JsonResponse
    {
        Gate::authorize('view', $certificate);

        try {
            $submission = $this->questionnaireService->submitAnswers(
                $request->user(),
                $certificate,
                $request->validated('answers')
            );

            return (new QuestionnaireSubmissionResource($submission))->response()->setStatusCode(201);
        } catch (ValidationException $e) {
            return response()->json([
                'message' => $e->getMessage(),
                'errors' => $e->errors(),
            ], 422);
        } catch (Exception $e) {
            return response()->json(['message' => $e->getMessage()], 422);
        }
    }
}
