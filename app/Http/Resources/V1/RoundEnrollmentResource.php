<?php

namespace App\Http\Resources\V1;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class RoundEnrollmentResource extends JsonResource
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
            'round' => [
                'uuid' => $this->round?->uuid,
                'round_number' => $this->round?->round_number,
                'title' => $this->round?->title,
                'status' => $this->round?->status,
            ],
            'user' => [
                'uuid' => $this->user?->uuid,
                'name' => $this->user?->name,
                'email' => $this->user?->email,
            ],
            'invitation_link_uuid' => $this->invitationLink?->uuid,
            'enrollment_type' => $this->enrollment_type,
            'enrolled_by_admin' => $this->when($this->enrolledByAdmin !== null, function () {
                return [
                    'uuid' => $this->enrolledByAdmin?->uuid,
                    'name' => $this->enrolledByAdmin?->name,
                ];
            }),
            'status' => $this->status,
            'cancellation_reason' => $this->cancellation_reason,
            'enrolled_at' => $this->enrolled_at?->toIso8601String(),
            'cancelled_at' => $this->cancelled_at?->toIso8601String(),
            'cancelled_by_admin' => $this->when($this->cancelledByAdmin !== null, function () {
                return [
                    'uuid' => $this->cancelledByAdmin?->uuid,
                    'name' => $this->cancelledByAdmin?->name,
                ];
            }),
            'created_at' => $this->created_at?->toIso8601String(),
        ];
    }
}
