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
            'catalog_placement' => 'nullable|in:general,training_program',
            'training_program' => 'required_if:catalog_placement,training_program|nullable|in:landscape_design,technical_office_diploma,irrigation',
            'delivery_mode' => 'nullable|in:live,offline,recorded,hybrid',
            'has_digital_content' => 'nullable|boolean',
            'is_published' => 'nullable|boolean',
            'is_featured' => 'nullable|boolean',
            'instructor_ids' => 'nullable|array',
            'instructor_ids.*' => 'integer|exists:instructors,id',
            'topics' => 'nullable|array',
            'topics.*.title' => 'required|string|max:255',
            'topics.*.description' => 'nullable|string',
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
            'catalog_placement.in' => 'مكان ظهور الكورس المحدد غير صالح.',
            'training_program.required_if' => 'يجب اختيار برنامج التدريب عند تحديد الكورس ضمن برامج التدريب.',
            'training_program.in' => 'برنامج التدريب المختار غير صالح.',
            'delivery_mode.in' => 'نظام التقديم المختار غير صالح.',
            'instructor_ids.array' => 'تنسيق قائمة المدربين غير صالح.',
            'instructor_ids.*.exists' => 'أحد المدربين المحددين غير موجود.',
        ];
    }
}
