<?php

namespace App\Http\Requests\V1;

use Illuminate\Foundation\Http\FormRequest;

class ReopenCertificateDownloadRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'duration_hours' => 'nullable|integer|in:1,3,24',
            'expires_at' => 'required_without:duration_hours|nullable|date|after:now',
            'reason' => 'nullable|string|max:500',
        ];
    }
}
