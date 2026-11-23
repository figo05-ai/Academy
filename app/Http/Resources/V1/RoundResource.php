<?php

namespace App\Http\Resources\V1;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class RoundResource extends JsonResource
{
    /**
     * Transform the resource into an array.
     * Enforces the V1 identifier policy: exposes UUIDs and hides internal numeric IDs.
     *
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'uuid' => $this->uuid,
            'course' => [
                'uuid' => $this->course?->uuid,
                'title' => $this->course?->title,
            ],
            'round_number' => $this->round_number,
            'title' => $this->title,
            'type' => $this->type,
            'status' => $this->status,
            'capacity' => $this->capacity,
            'enrolled_count' => $this->enrolled_count,
            'remaining_capacity' => $this->remainingCapacity(),
            'start_date' => $this->start_date?->toIso8601String(),
            'end_date' => $this->end_date?->toIso8601String(),
            'is_project_required' => $this->is_project_required,
            'project_requirements' => $this->when($this->is_project_required && $this->projectRequirement, function () {
                $req = $this->projectRequirement;
                return [
                    'title' => $req->title,
                    'description' => $req->description,
                    'required_images_count' => $req->required_images_count,
                    'max_optional_images_count' => $req->max_optional_images_count,
                    'max_resubmissions' => $req->max_resubmissions,
                    'grace_period_days' => $req->grace_period_days,
                    'grace_period_ends_at' => $req->grace_period_ends_at?->toIso8601String(),
                    'submissions_open_at' => $req->submissions_open_at?->toIso8601String(),
                    'submissions_close_at' => $req->submissions_close_at?->toIso8601String(),
                ];
            }),
            'closed_at' => $this->closed_at?->toIso8601String(),
            'created_at' => $this->created_at?->toIso8601String(),
        ];
    }
}
