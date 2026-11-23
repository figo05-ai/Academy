<?php

namespace App\Http\Resources\V1;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class CertificateRequestResource extends JsonResource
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
            'round' => [
                'uuid' => $this->round?->uuid,
                'round_number' => $this->round?->round_number,
                'title' => $this->round?->title,
                'course' => [
                    'uuid' => $this->round?->course?->uuid,
                    'title' => $this->round?->course?->title,
                ],
            ],
            'student' => [
                'uuid' => $this->user?->uuid,
                'name' => $this->user?->name,
                'email' => $this->user?->email,
                'official_english_name' => $this->user?->official_english_name,
                'is_english_name_locked' => $this->user?->is_english_name_locked,
            ],
            'eligibility_source' => $this->eligibility_source,
            'status' => $this->status,
            'is_exception' => $this->is_exception,
            'exception_reason' => $this->exception_reason,
            'approved_at' => $this->approved_at?->toIso8601String(),
            'notes' => $this->notes,
            'created_at' => $this->created_at?->toIso8601String(),
        ];
    }
}
