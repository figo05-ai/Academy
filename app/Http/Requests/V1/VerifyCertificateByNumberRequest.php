<?php

namespace App\Http\Requests\V1;

use Illuminate\Foundation\Http\FormRequest;

class VerifyCertificateByNumberRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            'certificate_number' => ['required', 'string', 'max:64'],
        ];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'certificate_number.required' => 'يرجى إدخال رقم الشهادة.',
            'certificate_number.string' => 'رقم الشهادة غير صالح.',
            'certificate_number.max' => 'رقم الشهادة أطول من الحد المسموح.',
        ];
    }
}
