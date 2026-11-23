<?php

namespace App\Http\Resources\V1;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class ProjectSubmissionRevisionResource extends JsonResource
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
            'revision_number' => $this->revision_number,
            'project_title' => $this->project_title,
            'student_notes' => $this->student_notes,
            'is_late' => $this->is_late,
            'submitted_at' => $this->submitted_at?->toIso8601String(),
            'files' => ProjectSubmissionFileResource::collection($this->whenLoaded('files', $this->files)),
            'review_logs' => $this->whenLoaded('reviewLogs', function () {
                return $this->reviewLogs->map(function ($log) {
                    return [
                        'decision' => $log->decision,
                        'admin_feedback' => $log->admin_feedback,
                        'reviewed_at' => $log->reviewed_at?->toIso8601String(),
                        'reviewer' => [
                            'uuid' => $log->admin?->uuid,
                            'name' => $log->admin?->name,
                        ],
                    ];
                });
            }),
            'created_at' => $this->created_at?->toIso8601String(),
        ];
    }
}
