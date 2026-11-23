<?php

namespace App\Http\Requests\V1;

use Illuminate\Foundation\Http\FormRequest;

class UpdateRoundRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'title' => 'sometimes|string|max:255',
            'capacity' => 'sometimes|integer|min:1',
            'start_date' => 'sometimes|date',
            'end_date' => 'sometimes|date',
            'is_project_required' => 'sometimes|boolean',
            'project_requirements' => 'sometimes|array',
            'project_requirements.title' => 'sometimes|string|max:255',
            'project_requirements.description' => 'nullable|string',
            'project_requirements.required_images_count' => 'sometimes|integer|min:1',
            'project_requirements.max_optional_images_count' => 'sometimes|integer|min:0',
            'project_requirements.max_resubmissions' => 'sometimes|integer|min:0',
            'project_requirements.grace_period_days' => 'nullable|integer|min:0',
            'project_requirements.grace_period_ends_at' => 'nullable|date',
            'project_requirements.submissions_open_at' => 'nullable|date',
            'project_requirements.submissions_close_at' => 'nullable|date',
        ];
    }
}
