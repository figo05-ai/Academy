<?php

namespace App\Http\Resources\V1;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class CertificateTemplateResource extends JsonResource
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
            'course' => [
                'uuid' => $this->course?->uuid,
                'title' => $this->course?->title,
            ],
            'name' => $this->name,
            'version' => $this->version,
            'layout_config' => $this->layout_config,
            'is_active' => $this->is_active,
            'is_default' => (bool) ($this->course?->default_certificate_template_id === $this->id),
            'has_uploaded_template' => ! empty($this->uploaded_template_path),
            'created_at' => $this->created_at?->toIso8601String(),
        ];
    }
}
