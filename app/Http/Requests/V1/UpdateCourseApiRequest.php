<?php

namespace App\Http\Requests\V1;

use Illuminate\Foundation\Http\FormRequest;

class UpdateCourseApiRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true; // Authorized via CoursePolicy at controller
    }

    public function rules(): array
    {
        return [
            'title' => 'sometimes|required|string|max:255',
            'description' => 'sometimes|required|string',
            'price' => 'sometimes|required|numeric|min:0',
            'image' => 'nullable|image|mimes:jpg,jpeg,webp,png|max:4096',
            'certificate_template' => 'nullable|string|max:255',
        ];
    }

    public function messages(): array
    {
        return [
            'title.required' => 'عنوان الدورة التدريبية مطلوب.',
            'title.max' => 'يجب ألا يتجاوز عنوان الدورة 255 حرفاً.',
            'description.required' => 'الوصف التفصيلي للدورة مطلوب.',
            'price.required' => 'تحديد سعر الدورة مطلوب.',
            'price.numeric' => 'يجب أن يكون السعر قيمة رقمية صحيحة.',
            'price.min' => 'لا يمكن أن يكون السعر أقل من صفر.',
            'image.image' => 'يجب أن يكون الملف المرفوع صورة صحيحة.',
            'image.mimes' => 'صيغ الصور المدعومة هي: jpg, jpeg, webp, png.',
            'image.max' => 'الحد الأقصى لحجم الصورة هو 4 ميجابايت.',
        ];
    }
}
