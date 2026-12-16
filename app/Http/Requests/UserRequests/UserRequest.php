<?php

namespace App\Http\Requests\UserRequests;

use App\Models\User;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;

class UserRequest extends FormRequest
{
    /**
     * Determine if the user is authorized to make this request.
     */
    public function authorize(): bool
    {
        $user = auth()->user();

        return (bool) ($user && $user->is_active && $user->is_admin && $user->isSupervisor());
    }

    /**
     * Get the validation rules that apply to the request.
     *
     * @return array<string, ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        return [
            'course_ids' => 'nullable|array',
            'course_ids.*' => 'integer|exists:courses,id',
        ];
    }

    public function messages(): array
    {
        return [
            'course_ids.array' => 'The courses format is invalid.',
            'course_ids.*.exists' => 'One or more selected courses are invalid.',
        ];
    }
}
