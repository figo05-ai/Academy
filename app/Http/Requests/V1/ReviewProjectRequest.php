<?php

namespace App\Http\Requests\V1;

use Illuminate\Foundation\Http\FormRequest;

class ReviewProjectRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'decision' => 'required|in:approve_and_publish,approve_only,reject',
            'admin_feedback' => 'nullable|string|max:2000',
            'cover_file_uuid' => 'required_if:decision,approve_and_publish|nullable|uuid',
        ];
    }
}
