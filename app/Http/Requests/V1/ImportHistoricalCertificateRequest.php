<?php

namespace App\Http\Requests\V1;

use Illuminate\Foundation\Http\FormRequest;

class ImportHistoricalCertificateRequest extends FormRequest
{
    public function authorize(): bool
    {
        $user = $this->user();

        return (bool) ($user && $user->is_admin && $user->isSupervisor());
    }

    public function rules(): array
    {
        return [
            'certificate_number' => 'required|string|max:32',
            'issue_date' => 'required|date',
            'student_name_english' => 'required|string|max:255',
            'student_name_arabic' => 'nullable|string|max:255',
            'course_title' => 'required|string|max:255',
            'round_title' => 'nullable|string|max:255',
            'recipient_email' => 'nullable|email|max:255',
            'historical_reference' => 'nullable|string|max:100',
            'pdf_file' => 'nullable|file|mimes:pdf|max:10240',
        ];
    }
}
