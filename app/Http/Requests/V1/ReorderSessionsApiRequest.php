<?php

namespace App\Http\Requests\V1;

use Illuminate\Foundation\Http\FormRequest;

class ReorderSessionsApiRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'order' => 'required|array|min:1',
            'order.*' => 'required|integer|exists:course_sessions,id',
        ];
    }

    public function messages(): array
    {
        return [
            'order.required' => 'قائمة الترتيب مطلوبة.',
            'order.array' => 'يجب إرسال الترتيب كمصفوفة معرفات.',
        ];
    }
}
