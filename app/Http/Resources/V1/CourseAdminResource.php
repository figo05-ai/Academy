<?php

namespace App\Http\Resources\V1;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class CourseAdminResource extends JsonResource
{
    /**
     * Transform the course resource into an array.
     * Enforces the V1 identifier policy: exposes UUIDs and hides internal numeric IDs.
     *
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        $imageUrl = null;
        if ($this->image_path) {
            $imageUrl = str_starts_with($this->image_path, 'http')
                ? $this->image_path
                : (str_starts_with($this->image_path, '/')
                    ? $this->image_path
                    : '/storage/' . ltrim($this->image_path, '/'));
        }

        return [
            'uuid' => $this->uuid,
            'title' => $this->title,
            'description' => $this->description,
            'price' => (float) $this->price,
            'image_url' => $imageUrl,
            'certificate_template' => $this->certificate_template,
            'default_certificate_template_id' => $this->default_certificate_template_id ? true : false,
            'rounds_count' => (int) ($this->rounds_count ?? 0),
            'active_rounds_count' => (int) ($this->active_rounds_count ?? 0),
            'draft_rounds_count' => (int) ($this->draft_rounds_count ?? 0),
            'closed_rounds_count' => (int) ($this->closed_rounds_count ?? 0),
            'archived_rounds_count' => (int) ($this->archived_rounds_count ?? 0),
            'legacy_students_count' => (int) ($this->legacy_students_count ?? 0),
            'round_students_count' => (int) ($this->round_students_count ?? 0),
            'total_students_count' => (int) ($this->total_students_count ?? 0),
            'sessions_count' => (int) ($this->sessions_count ?? 0),
            'assigned_admins' => $this->assignedAdmins ? $this->assignedAdmins->map(fn ($admin) => [
                'uuid' => $admin->uuid,
                'name' => $admin->name,
                'email' => $admin->email,
            ]) : [],
            'can_delete' => (bool) ($this->can_delete ?? false),
            'delete_block_reasons' => $this->delete_block_reasons ?? [],
            'created_at' => $this->created_at?->toIso8601String(),
            'updated_at' => $this->updated_at?->toIso8601String(),
            'sessions' => $this->whenLoaded('sessions', function () {
                return $this->sessions->sortBy('order_number')->values()->map(fn ($session) => [
                    'id' => $session->id,
                    'order_number' => $session->order_number,
                    'category_name' => $session->category_name ?? 'المحاضرات',
                    'title' => $session->title,
                    'description' => $session->description,
                    'drive_link' => $session->drive_link,
                    'facebook_group_link' => $session->facebook_group_link,
                ]);
            }),
            'rounds' => $this->whenLoaded('rounds', function () {
                return RoundResource::collection($this->rounds);
            }),
        ];
    }
}
