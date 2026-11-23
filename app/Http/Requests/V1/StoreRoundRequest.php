<?php

namespace App\Http\Requests\V1;

use Illuminate\Foundation\Http\FormRequest;

class StoreRoundRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true; // Authorized via controller policy
    }

    public function rules(): array
    {
        return [
            'course_uuid' => 'sometimes|uuid|exists:courses,uuid',
            'title' => 'required|string|max:255',
            'type' => 'required|in:online,recorded',
            'capacity' => 'required|integer|min:1',
            'is_project_required' => 'required|boolean',
            'start_date' => 'required|date',
            'end_date' => 'required|date|after:start_date',
            'project_requirements' => 'required_if:is_project_required,true|array',
            'project_requirements.title' => 'required_if:is_project_required,true|string|max:255',
            'project_requirements.description' => 'nullable|string',
            'project_requirements.required_images_count' => 'required_if:is_project_required,true|integer|min:1',
            'project_requirements.max_optional_images_count' => 'required_if:is_project_required,true|integer|min:0',
            'project_requirements.max_resubmissions' => 'required_if:is_project_required,true|integer|min:0',
            'project_requirements.grace_period_days' => 'nullable|integer|min:0',
            'project_requirements.grace_period_ends_at' => 'nullable|date|after:end_date',
            'project_requirements.submissions_open_at' => 'nullable|date',
            'project_requirements.submissions_close_at' => 'nullable|date',
        ];
    }
}
