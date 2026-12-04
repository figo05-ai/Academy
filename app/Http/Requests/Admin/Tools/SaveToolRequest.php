<?php

namespace App\Http\Requests\Admin\Tools;

use App\Services\Tools\ActivationProviderRegistry;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Validator;

class SaveToolRequest extends FormRequest
{
    public function authorize(): bool
    {
        $tool = $this->route('tool');

        return $tool ? $this->user()?->can('update', $tool) : $this->user()?->can('create', \App\Models\Tool::class);
    }

    public function rules(): array
    {
        $tool = $this->route('tool');
        $toolId = $tool?->id;

        return [
            'slug' => ['required', 'string', 'max:120', 'regex:/^[a-z0-9]+(?:-[a-z0-9]+)*$/', Rule::unique('tools', 'slug')->ignore($toolId)],
            'name_ar' => ['required', 'string', 'max:255'],
            'name_en' => ['required', 'string', 'max:255'],
            'category' => ['nullable', 'string', 'max:120'],
            'badge' => ['nullable', 'string', 'max:255'],
            'short_description_ar' => ['nullable', 'string', 'max:5000'],
            'short_description_en' => ['nullable', 'string', 'max:5000'],
            'description_ar' => ['nullable', 'string'],
            'description_en' => ['nullable', 'string'],
            'instructions_ar' => ['nullable', 'string', 'max:5000'],
            'instructions_en' => ['nullable', 'string', 'max:5000'],
            'icon_bg' => ['nullable', 'string', 'max:40'],
            'icon_color' => ['nullable', 'string', 'max:40'],
            'status' => ['required', Rule::in(['draft', 'published', 'archived'])],
            'display_order' => ['nullable', 'integer', 'min:0', 'max:100000'],
            'is_download_public' => ['sometimes', 'boolean'],
            'is_visible' => ['sometimes', 'boolean'],
            'seo_title' => ['nullable', 'string', 'max:255'],
            'seo_description' => ['nullable', 'string', 'max:1000'],
            'logo' => ['nullable', 'image', 'mimes:jpg,jpeg,png,webp', 'max:'.config('tools.max_image_kb')],
            'cover' => ['nullable', 'image', 'mimes:jpg,jpeg,png,webp', 'max:'.config('tools.max_image_kb')],
            'specifications' => ['nullable', 'array'],
            'specifications.*.label_ar' => ['nullable', 'string', 'max:255'],
            'specifications.*.value_ar' => ['nullable', 'string', 'max:5000'],
            'specifications.*.label_en' => ['nullable', 'string', 'max:255'],
            'specifications.*.value_en' => ['nullable', 'string', 'max:5000'],
            'specifications.*.direction' => ['nullable', Rule::in(['rtl', 'ltr'])],
            'specifications.*.display_order' => ['nullable', 'integer', 'min:0'],
            'specifications.*.is_visible' => ['sometimes', 'boolean'],
            'features' => ['nullable', 'array'],
            'features.*.title_ar' => ['nullable', 'string', 'max:255'],
            'features.*.title_en' => ['nullable', 'string', 'max:255'],
            'features.*.description_ar' => ['nullable', 'string', 'max:5000'],
            'features.*.description_en' => ['nullable', 'string', 'max:5000'],
            'features.*.icon' => ['nullable', 'string', 'max:80'],
            'features.*.display_order' => ['nullable', 'integer', 'min:0'],
            'features.*.is_visible' => ['sometimes', 'boolean'],
            'installation_steps' => ['nullable', 'array'],
            'installation_steps.*.title_ar' => ['nullable', 'string', 'max:255'],
            'installation_steps.*.title_en' => ['nullable', 'string', 'max:255'],
            'installation_steps.*.instructions_ar' => ['nullable', 'string', 'max:10000'],
            'installation_steps.*.instructions_en' => ['nullable', 'string', 'max:10000'],
            'installation_steps.*.video_url' => ['nullable', 'url', 'max:2048'],
            'installation_steps.*.display_order' => ['nullable', 'integer', 'min:0'],
            'installation_steps.*.is_visible' => ['sometimes', 'boolean'],
            'faqs' => ['nullable', 'array'],
            'faqs.*.question_ar' => ['nullable', 'string', 'max:1000'],
            'faqs.*.question_en' => ['nullable', 'string', 'max:1000'],
            'faqs.*.answer_ar' => ['nullable', 'string', 'max:10000'],
            'faqs.*.answer_en' => ['nullable', 'string', 'max:10000'],
            'faqs.*.display_order' => ['nullable', 'integer', 'min:0'],
            'faqs.*.is_visible' => ['sometimes', 'boolean'],
            'content_sections' => ['nullable', 'array'],
            'content_sections.*.section_key' => ['nullable', 'string', 'max:80', 'regex:/^[a-z0-9_]+$/'],
            'content_sections.*.title_ar' => ['nullable', 'string', 'max:255'],
            'content_sections.*.title_en' => ['nullable', 'string', 'max:255'],
            'content_sections.*.body_ar' => ['nullable', 'string', 'max:50000'],
            'content_sections.*.body_en' => ['nullable', 'string', 'max:50000'],
            'content_sections.*.icon' => ['nullable', 'string', 'max:80'],
            'content_sections.*.display_order' => ['nullable', 'integer', 'min:0'],
            'content_sections.*.is_visible' => ['sometimes', 'boolean'],
            'activation' => ['nullable', 'array'],
            'activation.activation_enabled' => ['sometimes', 'boolean'],
            'activation.provider' => ['required_with:activation', Rule::in(array_keys(config('tools.providers')))],
            'activation.max_devices' => ['nullable', 'integer', 'min:1', 'max:100'],
            'activation.requires_admin_approval' => ['sometimes', 'boolean'],
            'activation.supports_expiration' => ['sometimes', 'boolean'],
            'activation.supports_renewal' => ['sometimes', 'boolean'],
            'activation.supports_device_revocation' => ['sometimes', 'boolean'],
            'activation.activation_requirements_ar' => ['nullable', 'string', 'max:10000'],
            'activation.activation_requirements_en' => ['nullable', 'string', 'max:10000'],
            'activation.license_requirements_ar' => ['nullable', 'string', 'max:10000'],
            'activation.license_requirements_en' => ['nullable', 'string', 'max:10000'],
            'activation.device_limitations_ar' => ['nullable', 'string', 'max:10000'],
            'activation.device_limitations_en' => ['nullable', 'string', 'max:10000'],
            'activation.activation_instructions_ar' => ['nullable', 'string', 'max:10000'],
            'activation.activation_instructions_en' => ['nullable', 'string', 'max:10000'],
            'activation.renewal_information_ar' => ['nullable', 'string', 'max:10000'],
            'activation.renewal_information_en' => ['nullable', 'string', 'max:10000'],
            'activation.troubleshooting_ar' => ['nullable', 'string', 'max:10000'],
            'activation.troubleshooting_en' => ['nullable', 'string', 'max:10000'],
            'activation.support_information_ar' => ['nullable', 'string', 'max:10000'],
            'activation.support_information_en' => ['nullable', 'string', 'max:10000'],
        ];
    }

    public function after(): array
    {
        return [function (Validator $validator) {
            $providerKey = $this->input('activation.provider', 'none');
            if (! $this->input('activation.activation_enabled', false) || $providerKey === 'none') {
                return;
            }

            $provider = app(ActivationProviderRegistry::class)->get($providerKey);
            $capabilities = $provider->capabilities();
            if ($this->boolean('activation.supports_expiration') && ! in_array('license_expiration', $capabilities, true)) {
                $validator->errors()->add('activation.supports_expiration', 'مزوّد التفعيل المحدد لا يدعم تواريخ الانتهاء.');
            }
            if ($this->boolean('activation.supports_device_revocation') && ! in_array('device_revocation', $capabilities, true)) {
                $validator->errors()->add('activation.supports_device_revocation', 'مزوّد التفعيل المحدد لا يدعم إلغاء الأجهزة.');
            }
            if ($this->boolean('activation.requires_admin_approval') && ! in_array('admin_approval', $capabilities, true)) {
                // Maxtree is activated by admin directly, not by device approval.
                if (! in_array('admin_activation', $capabilities, true)) {
                    $validator->errors()->add('activation.requires_admin_approval', 'مزوّد التفعيل المحدد لا يدعم طلبات الموافقة.');
                }
            }
        }];
    }

    public function messages(): array
    {
        return [
            'slug.unique' => 'هذا الـ slug مستخدم بالفعل.',
            'slug.regex' => 'استخدم أحرفاً إنجليزية صغيرة وأرقاماً وشرطات فقط في الـ slug.',
            'name_ar.required' => 'اسم الأداة بالعربية مطلوب.',
            'name_en.required' => 'اسم الأداة بالإنجليزية مطلوب.',
            'status.in' => 'حالة النشر غير صالحة.',
            'logo.image' => 'شعار الأداة يجب أن يكون صورة صالحة.',
            'cover.image' => 'صورة الغلاف يجب أن تكون صورة صالحة.',
        ];
    }
}
