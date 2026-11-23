<?php

namespace App\Http\Requests\V1;

use Illuminate\Foundation\Http\FormRequest;

class ExtendSubmissionDeadlineRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'extended_deadline_at' => 'required|date|after:now',
            'student_uuid' => 'nullable|uuid',
            'extension_reason' => 'nullable|string|max:500',
        ];
    }
}
