<?php

namespace App\Http\Requests\V1;

use Illuminate\Foundation\Http\FormRequest;

class UpdateQuestionnaireQuestionRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'question_text' => 'sometimes|required|string|max:1000',
            'question_type' => 'sometimes|required|in:star_rating,single_choice,text',
            'options' => 'nullable|array|max:20',
            'options.*' => 'required|string|max:255',
            'is_required' => 'sometimes|boolean',
            'sort_order' => 'sometimes|integer|min:0',
            'is_active' => 'sometimes|boolean',
            'version' => 'nullable|string|max:20',
        ];
    }
}
