<?php

namespace App\Http\Resources\V1;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class CertificateResource extends JsonResource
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
            'certificate_number' => $this->certificate_number,
            'issue_date' => $this->issue_date?->toDateString(),
            'issuance_year' => $this->issuance_year,
            'student_name_english' => $this->student_name_english,
            'student_name_arabic' => $this->student_name_arabic,
            'course' => [
                'uuid' => $this->course?->uuid,
                'title' => $this->course_title,
            ],
            'round' => $this->when($this->round !== null || $this->round_title !== null, [
                'uuid' => $this->round?->uuid,
                'round_number' => $this->round?->round_number,
                'title' => $this->round_title,
            ]),
            'student' => $this->when($this->user !== null, [
                'uuid' => $this->user?->uuid,
                'name' => $this->user?->name,
                'official_english_name' => $this->user?->official_english_name,
            ]),
            'template_version' => $this->template_version,
            'is_active' => $this->is_active,
            'is_historical' => $this->is_historical,
            'claim_status' => $this->claim_status,
            'has_pdf' => ! empty($this->pdf_storage_path),
            'pdf_generated_at' => $this->pdf_generated_at?->toIso8601String(),
            'evaluation_completed' => $this->questionnaireSubmission()->exists(),
            'public_verification_url' => config('academy.certificates.public_verify_base_url')
                ? rtrim(config('academy.certificates.public_verify_base_url'), '/') . '/' . $this->uuid
                : (app()->environment('production')
                    ? rtrim(config('app.url', 'https://academy.landscape.eg'), '/') . '/certificates/verify/' . $this->uuid
                    : url("/api/v1/certificates/verify/{$this->uuid}")),
            'created_at' => $this->created_at?->toIso8601String(),
        ];
    }
}
