<?php

namespace App\Http\Requests\V1;

use Illuminate\Foundation\Http\FormRequest;

class CertificateExceptionRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'enrollment_uuid' => 'required|uuid',
            'exception_reason' => 'required|string|min:5|max:1000',
            'notes' => 'nullable|string|max:1000',
        ];
    }
}
