<?php

namespace App\Services;

use App\Models\Certificate;
use App\Models\Course;
use App\Models\QuestionnaireAnswer;
use App\Models\QuestionnaireQuestion;
use App\Models\QuestionnaireSubmission;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class QuestionnaireService
{
    /**
     * Create a questionnaire question for a course.
     */
    public function createQuestion(User $admin, Course $course, array $data): QuestionnaireQuestion
    {
        if (! $admin->canManageCourse($course->id)) {
            throw new \Illuminate\Auth\Access\AuthorizationException('Unauthorized course administration.');
        }

        $type = $data['question_type'];
        if (! in_array($type, ['star_rating', 'single_choice', 'text'])) {
            throw ValidationException::withMessages([
                'question_type' => 'Supported question types are star_rating, single_choice, and text.',
            ]);
        }

        return QuestionnaireQuestion::create([
            'course_id' => $course->id,
            'version' => $data['version'] ?? '1.0',
            'question_text' => $data['question_text'],
            'question_type' => $type,
            'options' => $data['options'] ?? null,
            'is_required' => $data['is_required'] ?? true,
            'sort_order' => $data['sort_order'] ?? 0,
            'is_active' => $data['is_active'] ?? true,
            'created_by_admin_id' => $admin->id,
        ]);
    }

    /**
     * Get active questionnaire questions for a certificate's course.
     */
    public function getQuestionsForCertificate(Certificate $certificate)
    {
        return QuestionnaireQuestion::where('course_id', $certificate->course_id)
            ->where('is_active', true)
            ->orderBy('sort_order')
            ->orderBy('id')
            ->get();
    }

    /**
     * Submit questionnaire evaluation for a certificate with immutable snapshots.
     * Enforces one evaluation per certificate and validates required questions.
     */
    public function submitAnswers(
        User $student,
        Certificate $certificate,
        array $answersData
    ): QuestionnaireSubmission {
        if ($certificate->user_id !== $student->id) {
            throw new \Illuminate\Auth\Access\AuthorizationException('You do not own this certificate.');
        }

        if (! $certificate->is_active) {
            throw ValidationException::withMessages([
                'certificate' => 'Certificate is not active.',
            ]);
        }

        return DB::transaction(function () use ($student, $certificate, $answersData) {
            // Row lock on certificate to prevent race conditions on double submission
            $certificate = Certificate::where('id', $certificate->id)->lockForUpdate()->first();

            if ($certificate->questionnaireSubmission()->exists()) {
                throw ValidationException::withMessages([
                    'evaluation' => 'This certificate has already been evaluated.',
                ]);
            }

            $questions = QuestionnaireQuestion::where('course_id', $certificate->course_id)
                ->where('is_active', true)
                ->get()
                ->keyBy('uuid');

            // Map provided answers keyed by question UUID
            $answersMap = collect($answersData)->keyBy('question_uuid');

            // Validate all required questions are answered
            foreach ($questions as $uuid => $question) {
                if ($question->is_required && ! $answersMap->has($uuid)) {
                    throw ValidationException::withMessages([
                        'answers' => "Question '{$question->question_text}' is required.",
                    ]);
                }
            }

            $submission = QuestionnaireSubmission::create([
                'certificate_id' => $certificate->id,
                'course_id' => $certificate->course_id,
                'round_id' => $certificate->round_id,
                'user_id' => $student->id,
                'submitted_at' => now(),
            ]);

            foreach ($answersData as $ans) {
                $qUuid = $ans['question_uuid'] ?? null;
                $question = $qUuid ? ($questions[$qUuid] ?? null) : null;

                if (! $question) {
                    continue;
                }

                $rating = null;
                $selectedOption = null;
                $textAnswer = null;

                if ($question->question_type === 'star_rating') {
                    $rating = (int) ($ans['rating_value'] ?? 0);
                    if ($rating < 1 || $rating > 5) {
                        throw ValidationException::withMessages([
                            'rating_value' => 'Star ratings must be an integer between 1 and 5.',
                        ]);
                    }
                } elseif ($question->question_type === 'single_choice') {
                    $selectedOption = $ans['selected_option'] ?? null;
                    if ($question->is_required && empty($selectedOption)) {
                        throw ValidationException::withMessages([
                            'selected_option' => 'A choice must be selected for multiple-choice questions.',
                        ]);
                    }
                } elseif ($question->question_type === 'text') {
                    $textAnswer = $ans['text_answer'] ?? null;
                    if ($question->is_required && empty($textAnswer)) {
                        throw ValidationException::withMessages([
                            'text_answer' => 'Text answer is required.',
                        ]);
                    }
                }

                QuestionnaireAnswer::create([
                    'submission_id' => $submission->id,
                    'question_id' => $question->id,
                    'question_text_snapshot' => $question->question_text,
                    'question_type_snapshot' => $question->question_type,
                    'question_version_snapshot' => $question->version,
                    'options_snapshot' => $question->options,
                    'rating_value' => $rating,
                    'selected_option' => $selectedOption,
                    'text_answer' => $textAnswer,
                ]);
            }

            return $submission->load(['answers', 'certificate', 'course', 'user']);
        });
    }

    /**
     * Get aggregate statistics and answers for course questions (Course Admin / Supervisor).
     */
    public function getCourseAggregateStats(User $admin, Course $course): array
    {
        if (! $admin->canManageCourse($course->id)) {
            throw new \Illuminate\Auth\Access\AuthorizationException('Unauthorized course administration.');
        }

        $totalSubmissions = QuestionnaireSubmission::where('course_id', $course->id)->count();

        $questions = QuestionnaireQuestion::where('course_id', $course->id)
            ->with(['answers'])
            ->get();

        $stats = [];
        foreach ($questions as $q) {
            $answers = $q->answers;
            $count = $answers->count();

            $item = [
                'question_uuid' => $q->uuid,
                'question_text' => $q->question_text,
                'question_type' => $q->question_type,
                'total_answers' => $count,
            ];

            if ($q->question_type === 'star_rating') {
                $avg = $count > 0 ? round($answers->avg('rating_value'), 2) : 0;
                $item['average_rating'] = $avg;
            } elseif ($q->question_type === 'single_choice') {
                $item['breakdown'] = $answers->groupBy('selected_option')->map->count();
            }

            $stats[] = $item;
        }

        return [
            'course_uuid' => $course->uuid,
            'course_title' => $course->title,
            'total_evaluations' => $totalSubmissions,
            'questions' => $stats,
        ];
    }
}
