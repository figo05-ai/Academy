<?php

namespace App\Http\Requests\V1;

use Illuminate\Foundation\Http\FormRequest;

class StoreCertificateTemplateRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'name' => 'required|string|max:128',
            'version' => 'nullable|string|max:32',
            'template_pdf' => 'required|file|mimes:pdf|max:10240',
            'layout_config' => 'nullable|array',
            'is_active' => 'nullable|boolean',
        ];
    }
}
