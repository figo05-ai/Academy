<?php

namespace App\Http\Requests\V1;

use Illuminate\Foundation\Http\FormRequest;

class SubmitProjectRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true; // Checked via policy / service
    }

    public function rules(): array
    {
        return [
            'project_title' => 'required|string|max:255',
            'student_notes' => 'nullable|string|max:2000',
            'images' => 'required|array|min:1',
            'images.*' => 'required|file|image|mimes:jpeg,jpg,png,webp|max:20480',
        ];
    }

    public function messages(): array
    {
        return [
            'images.required' => 'You must upload project image files.',
            'images.*.max' => 'Each project image must not exceed 20 MB.',
            'images.*.image' => 'Uploaded files must be valid image formats (JPEG, PNG, WebP).',
        ];
    }
}
