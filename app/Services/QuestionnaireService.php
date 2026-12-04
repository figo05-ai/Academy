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

    /**
     * Update a question, strictly enforcing version immutability if answers already exist.
     */
    public function updateQuestion(
        User $admin,
        Course $course,
        QuestionnaireQuestion $question,
        array $data
    ): QuestionnaireQuestion {
        if (! $admin->canManageCourse($course->id)) {
            throw new \Illuminate\Auth\Access\AuthorizationException('Unauthorized course administration.');
        }

        if ($question->course_id !== $course->id) {
            throw ValidationException::withMessages([
                'question' => 'Question does not belong to this course.',
            ]);
        }

        return DB::transaction(function () use ($admin, $course, $question, $data) {
            $hasAnswers = $question->answers()->exists();

            // Detect if core evaluation content changed
            $contentChanged = false;
            if (isset($data['question_text']) && trim($data['question_text']) !== trim($question->question_text)) {
                $contentChanged = true;
            }
            if (isset($data['question_type']) && $data['question_type'] !== $question->question_type) {
                $contentChanged = true;
            }
            if (isset($data['options']) && json_encode($data['options']) !== json_encode($question->options)) {
                $contentChanged = true;
            }

            // If answers exist and content changed: archive old and spawn new version
            if ($hasAnswers && $contentChanged) {
                $question->update(['is_active' => false]);

                $currentVer = (float) ($question->version ?: 1.0);
                $nextVer = number_format($currentVer + 1.0, 1);

                return QuestionnaireQuestion::create([
                    'course_id' => $course->id,
                    'version' => $data['version'] ?? $nextVer,
                    'question_text' => $data['question_text'] ?? $question->question_text,
                    'question_type' => $data['question_type'] ?? $question->question_type,
                    'options' => array_key_exists('options', $data) ? $data['options'] : $question->options,
                    'is_required' => $data['is_required'] ?? $question->is_required,
                    'sort_order' => $data['sort_order'] ?? $question->sort_order,
                    'is_active' => $data['is_active'] ?? true,
                    'created_by_admin_id' => $admin->id,
                ]);
            }

            // Safe in-place update
            $question->update([
                'question_text' => $data['question_text'] ?? $question->question_text,
                'question_type' => $data['question_type'] ?? $question->question_type,
                'options' => array_key_exists('options', $data) ? $data['options'] : $question->options,
                'is_required' => $data['is_required'] ?? $question->is_required,
                'sort_order' => $data['sort_order'] ?? $question->sort_order,
                'is_active' => $data['is_active'] ?? $question->is_active,
                'version' => $data['version'] ?? $question->version,
            ]);

            return $question->fresh();
        });
    }

    /**
     * Safely delete or deactivate a question.
     */
    public function deleteQuestion(User $admin, Course $course, QuestionnaireQuestion $question): void
    {
        if (! $admin->canManageCourse($course->id)) {
            throw new \Illuminate\Auth\Access\AuthorizationException('Unauthorized course administration.');
        }

        if ($question->course_id !== $course->id) {
            throw ValidationException::withMessages([
                'question' => 'Question does not belong to this course.',
            ]);
        }

        // If answers exist, preserve historic data and soft-deactivate
        if ($question->answers()->exists()) {
            $question->update(['is_active' => false]);
            return;
        }

        $question->delete();
    }

    /**
     * Reorder questions for a course.
     */
    public function reorderQuestions(User $admin, Course $course, array $questionUuids): void
    {
        if (! $admin->canManageCourse($course->id)) {
            throw new \Illuminate\Auth\Access\AuthorizationException('Unauthorized course administration.');
        }

        DB::transaction(function () use ($course, $questionUuids) {
            foreach ($questionUuids as $order => $uuid) {
                QuestionnaireQuestion::where('course_id', $course->id)
                    ->where('uuid', $uuid)
                    ->update(['sort_order' => $order]);
            }
        });
    }
}

