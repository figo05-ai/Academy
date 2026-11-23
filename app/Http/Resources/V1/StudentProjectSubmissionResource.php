<?php

namespace App\Http\Resources\V1;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class StudentProjectSubmissionResource extends JsonResource
{
    /**
     * Transform the resource into an array.
     * Enforces strict identifier policy: exposes UUIDs and hides internal numeric IDs.
     *
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'uuid' => $this->uuid,
            'round' => [
                'uuid' => $this->round?->uuid,
                'round_number' => $this->round?->round_number,
                'title' => $this->round?->title,
                'status' => $this->round?->status,
                'course' => [
                    'uuid' => $this->round?->course?->uuid,
                    'title' => $this->round?->course?->title,
                ],
            ],
            'student' => [
                'uuid' => $this->user?->uuid,
                'name' => $this->user?->name,
                'email' => $this->user?->email,
            ],
            'status' => $this->status,
            'is_published_to_works' => $this->is_published_to_works,
            'published_at' => $this->published_at?->toIso8601String(),
            'current_revision_number' => $this->current_revision_number,
            'max_allowed_revisions' => $this->maxAllowedRevisions(),
            'can_resubmit' => $this->canResubmit(),
            'remaining_resubmissions' => $this->remainingResubmissions(),
            'individual_deadline_extension' => $this->individual_deadline_extension?->toIso8601String(),
            'extension_reason' => $this->extension_reason,
            'extended_by_admin' => $this->when($this->extendedByAdmin !== null, function () {
                return [
                    'uuid' => $this->extendedByAdmin?->uuid,
                    'name' => $this->extendedByAdmin?->name,
                ];
            }),
            'first_submitted_at' => $this->first_submitted_at?->toIso8601String(),
            'last_submitted_at' => $this->last_submitted_at?->toIso8601String(),
            'latest_revision' => new ProjectSubmissionRevisionResource($this->whenLoaded('latestRevision', $this->latestRevision)),
            'revisions' => ProjectSubmissionRevisionResource::collection($this->whenLoaded('revisions')),
            'created_at' => $this->created_at?->toIso8601String(),
        ];
    }
}
