<?php

namespace App\Http\Resources\V1;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class QuestionnaireSubmissionResource extends JsonResource
{
    /**
     * Transform the resource into an array.
     *
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'uuid' => $this->uuid,
            'certificate_uuid' => $this->certificate?->uuid,
            'course' => [
                'uuid' => $this->course?->uuid,
                'title' => $this->course?->title,
            ],
            'student' => [
                'uuid' => $this->user?->uuid,
                'name' => $this->user?->name,
            ],
            'submitted_at' => $this->submitted_at?->toIso8601String(),
            'answers' => $this->whenLoaded('answers', function () {
                return $this->answers->map(function ($ans) {
                    return [
                        'question_text' => $ans->question_text_snapshot,
                        'question_type' => $ans->question_type_snapshot,
                        'question_version' => $ans->question_version_snapshot,
                        'rating_value' => $ans->rating_value,
                        'selected_option' => $ans->selected_option,
                        'text_answer' => $ans->text_answer,
                    ];
                });
            }),
            'created_at' => $this->created_at?->toIso8601String(),
        ];
    }
}
