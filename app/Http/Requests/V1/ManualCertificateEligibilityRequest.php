<?php

namespace App\Http\Requests\V1;

use Illuminate\Foundation\Http\FormRequest;

class ManualCertificateEligibilityRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'enrollment_uuid' => 'required|uuid',
            'notes' => 'nullable|string|max:1000',
        ];
    }
}
