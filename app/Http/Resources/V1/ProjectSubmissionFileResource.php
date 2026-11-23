<?php

namespace App\Http\Resources\V1;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class ProjectSubmissionFileResource extends JsonResource
{
    /**
     * Transform the resource into an array.
     * Enforces strict identifier policy: exposes UUIDs and hides internal numeric IDs and private storage paths.
     *
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'uuid' => $this->uuid,
            'file_type' => $this->file_type,
            'slot_type' => $this->slot_type,
            'original_filename' => $this->original_filename,
            'mime_type' => $this->mime_type,
            'file_size_bytes' => $this->file_size_bytes,
            'width' => $this->width,
            'height' => $this->height,
            'display_order' => $this->display_order,
            'is_cover' => $this->is_cover,
            'is_approved_for_public' => $this->is_approved_for_public,
            'view_url' => url('/api/v1/projects/files/' . $this->uuid),
            'created_at' => $this->created_at?->toIso8601String(),
        ];
    }
}
