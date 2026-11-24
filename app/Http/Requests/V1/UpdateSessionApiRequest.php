<?php

namespace App\Http\Requests\V1;

use Illuminate\Foundation\Http\FormRequest;

class UpdateSessionApiRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'title' => 'sometimes|required|string|max:255',
            'category_name' => 'nullable|string|max:255',
            'description' => 'nullable|string',
            'drive_link' => 'nullable|string|max:500',
            'facebook_group_link' => 'nullable|string|max:500',
        ];
    }

    public function messages(): array
    {
        return [
            'title.required' => 'عنوان المحاضرة مطلوب.',
            'title.max' => 'يجب ألا يتجاوز عنوان المحاضرة 255 حرفاً.',
        ];
    }
}
