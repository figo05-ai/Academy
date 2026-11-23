<?php

namespace App\Http\Requests\V1;

use Illuminate\Foundation\Http\FormRequest;

class SubmitQuestionnaireRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'answers' => 'required|array|min:1',
            'answers.*.question_uuid' => 'required|uuid',
            'answers.*.rating_value' => 'nullable|integer|between:1,5',
            'answers.*.selected_option' => 'nullable|string|max:255',
            'answers.*.text_answer' => 'nullable|string|max:2000',
        ];
    }
}
