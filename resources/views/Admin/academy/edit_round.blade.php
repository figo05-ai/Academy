@extends('layouts.app')
@section('title', 'تعديل الدفعة #' . $round->round_number . ' — ' . $round->course->title)
@section('page_title', 'تعديل بيانات الدفعة التدريبية')

@section('sidebar')
    @include('Admin.academy.partials.sidebar')
@endsection

@section('content')
    <div class="space-y-6 max-w-4xl mx-auto" x-data="{ projectRequired: {{ old('is_project_required', $round->is_project_required) ? 'true' : 'false' }} }">
        <!-- Breadcrumb -->
        <a href="{{ route('admin.academy.rounds.show', $round->uuid) }}" class="text-xs font-bold text-[#52525b] hover:text-[#183830] transition inline-flex items-center gap-1.5">
            <i class="fa-solid fa-arrow-right"></i>
            العودة لمركز إدارة الدفعة #{{ $round->round_number }}
        </a>

        <!-- Errors -->
        @if ($errors->any())
            <div class="p-4 rounded-xl bg-red-50 border border-red-200 text-red-700">
                <div class="font-bold flex items-center gap-2 mb-2">
                    <i class="fa-solid fa-triangle-exclamation"></i>
                    يرجى تصحيح الأخطاء التالية:
                </div>
                <ul class="list-disc list-inside text-xs space-y-1">
                    @foreach ($errors->all() as $error)
                        <li>{{ $error }}</li>
                    @endforeach
                </ul>
            </div>
        @endif

        <!-- Form Card -->
        <div class="bg-white border border-[#e2e8e5] rounded-2xl p-6 md:p-8 shadow-sm">
            <div class="border-b border-[#e2e8e5] pb-5 mb-6 flex justify-between items-start">
                <div>
                    <div class="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-bold bg-[#eff4f1] text-[#183830] border border-[#e2e8e5] mb-2">
                        <span class="w-2 h-2 rounded-full bg-[#154a30]"></span>
                        تعديل إعدادات الفوج
                    </div>
                    <h1 class="text-2xl font-black text-[#183830] flex items-center gap-3">
                        <i class="fa-solid fa-pen-to-square text-[#154a30]"></i>
                        تعديل بيانات الدفعة #{{ $round->round_number }} ({{ $round->course->title }})
                    </h1>
                    <p class="text-xs text-[#52525b] mt-1">
                        يمكن تعديل السعة (بما لا يقل عن عدد المسجلين حالياً: {{ $round->enrolled_count }}) والتواريخ والمتطلبات.
                    </p>
                </div>
                <span class="px-3 py-1 rounded-full text-xs font-bold {{ $round->status === 'active' ? 'bg-emerald-50 text-emerald-800 border border-emerald-200' : ($round->status === 'draft' ? 'bg-amber-50 text-amber-800 border border-amber-200' : 'bg-slate-100 text-slate-700 border border-slate-200') }}">
                    الحالة: {{ $round->status }}
                </span>
            </div>

            <form action="{{ route('admin.academy.rounds.update', $round->uuid) }}" method="POST" class="space-y-6">
                @csrf
                @method('PUT')

                <!-- Title & Type -->
                <div class="grid grid-cols-1 md:grid-cols-3 gap-6">
                    <div class="md:col-span-2">
                        <label class="block text-xs font-bold text-[#183830] mb-2">
                            عنوان / مسمى الدفعة <span class="text-red-500">*</span>
                        </label>
                        <input type="text" name="title" value="{{ old('title', $round->title) }}" required class="w-full px-4 py-2.5 bg-white border border-[#e2e8e5] rounded-xl text-[#183830] focus:border-[#154a30] focus:ring-1 focus:ring-[#154a30] font-bold text-sm">
                    </div>

                    <div>
                        <label class="block text-xs font-bold text-[#183830] mb-2">
                            نوع التدريب <span class="text-red-500">*</span>
                        </label>
                        <select name="type" required class="w-full px-4 py-2.5 bg-white border border-[#e2e8e5] rounded-xl text-[#183830] focus:border-[#154a30] font-bold text-xs">
                            <option value="online" {{ old('type', $round->type) === 'online' ? 'selected' : '' }}>أونلاين تفاعلي مباشر (Online Live)</option>
                            <option value="recorded" {{ old('type', $round->type) === 'recorded' ? 'selected' : '' }}>مسجل بالكامل ذاتي التقدّم (Recorded)</option>
                        </select>
                    </div>
                </div>

                <!-- Capacity -->
                <div>
                    <label class="block text-xs font-bold text-[#183830] mb-2">
                        السعة القصوى للطلاب (مقاعد) <span class="text-red-500">*</span>
                    </label>
                    <input type="number" name="capacity" value="{{ old('capacity', $round->capacity) }}" min="{{ max(1, $round->enrolled_count) }}" max="500" required class="w-full px-4 py-2.5 bg-white border border-[#e2e8e5] rounded-xl text-[#183830] focus:border-[#154a30] focus:ring-1 focus:ring-[#154a30] font-bold text-sm">
                    <span class="text-[11px] text-[#52525b]">الحد الأدنى للسعة هو عدد الطلاب المسجلين حالياً: {{ $round->enrolled_count }} طالب</span>
                </div>

                <!-- Datetimes -->
                <div class="p-5 rounded-2xl bg-[#fcfdfc] border border-[#e2e8e5] space-y-4">
                    <h3 class="text-xs font-bold text-[#183830] flex items-center gap-2">
                        <i class="fa-regular fa-clock text-[#154a30]"></i>
                        المواعيد الزمنية للدفعة
                    </h3>

                    <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <div>
                            <label class="block text-xs font-bold text-[#52525b] mb-1">
                                تاريخ ووقت البداية <span class="text-red-500">*</span>
                            </label>
                            <input type="datetime-local" name="start_date" value="{{ old('start_date', $round->start_date?->format('Y-m-d\TH:i')) }}" required class="w-full px-3 py-2 bg-white border border-[#e2e8e5] rounded-xl text-xs font-bold text-[#183830] focus:border-[#154a30]">
                        </div>

                        <div>
                            <label class="block text-xs font-bold text-[#52525b] mb-1">
                                تاريخ ووقت النهاية <span class="text-red-500">*</span>
                            </label>
                            <input type="datetime-local" name="end_date" value="{{ old('end_date', $round->end_date?->format('Y-m-d\TH:i')) }}" required class="w-full px-3 py-2 bg-white border border-[#e2e8e5] rounded-xl text-xs font-bold text-[#183830] focus:border-[#154a30]">
                        </div>

                        <div>
                            <label class="block text-xs font-bold text-[#52525b] mb-1">
                                نهاية فترة السماح لتسليم المشاريع (اختياري)
                            </label>
                            <input type="datetime-local" name="grace_period_ends_at" value="{{ old('grace_period_ends_at', $round->grace_period_ends_at?->format('Y-m-d\TH:i')) }}" class="w-full px-3 py-2 bg-white border border-[#e2e8e5] rounded-xl text-xs font-bold text-[#183830] focus:border-[#154a30]">
                        </div>
                    </div>
                </div>

                <!-- Graduation Project Toggle & Configuration -->
                <div class="p-5 rounded-2xl bg-[#fcfdfc] border border-[#e2e8e5] space-y-4">
                    <div class="flex items-center justify-between">
                        <div>
                            <h3 class="text-xs font-bold text-[#183830] flex items-center gap-2">
                                <i class="fa-solid fa-award text-[#154a30]"></i>
                                اشتراط مشروع التخرج لإصدار الشهادة
                            </h3>
                            <p class="text-xs text-[#52525b] mt-0.5">
                                تفعيل أو تعديل متطلبات مشروع التخرج للدفعة.
                            </p>
                        </div>

                        <div class="flex items-center gap-2">
                            <input type="hidden" name="is_project_required" :value="projectRequired ? '1' : '0'">
                            <button type="button" @click="projectRequired = !projectRequired"
                                    :class="projectRequired ? 'bg-[#154a30]' : 'bg-slate-300'"
                                    class="relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none">
                                <span :class="projectRequired ? 'translate-x-0' : '-translate-x-5'" class="pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out"></span>
                            </button>
                        </div>
                    </div>

                    <!-- Project Fields Accordion -->
                    <div x-show="projectRequired" x-transition.opacity class="space-y-4 pt-4 border-t border-[#e2e8e5]">
                        <div>
                            <label class="block text-xs font-bold text-[#183830] mb-1">
                                عنوان المشروع <span class="text-red-500">*</span>
                            </label>
                            <input type="text" name="project_title" value="{{ old('project_title', $round->projectRequirement?->title ?? 'مشروع التخرج النهائي') }}" class="w-full px-3 py-2 bg-white border border-[#e2e8e5] rounded-xl text-xs font-bold text-[#183830] focus:border-[#154a30]">
                        </div>

                        <div>
                            <label class="block text-xs font-bold text-[#183830] mb-1">
                                تفاصيل وتوجيهات المشروع <span class="text-red-500">*</span>
                            </label>
                            <textarea name="project_description" rows="3" class="w-full px-3 py-2 bg-white border border-[#e2e8e5] rounded-xl text-xs text-[#183830] focus:border-[#154a30]">{{ old('project_description', $round->projectRequirement?->description ?? '') }}</textarea>
                        </div>

                        <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
                            <div>
                                <label class="block text-xs font-bold text-[#183830] mb-1">
                                    عدد الصور الإلزامية <span class="text-red-500">*</span>
                                </label>
                                <input type="number" name="required_images_count" value="{{ old('required_images_count', $round->projectRequirement?->required_images_count ?? 3) }}" min="1" max="20" class="w-full px-3 py-2 bg-white border border-[#e2e8e5] rounded-xl text-xs font-bold text-[#183830] focus:border-[#154a30]">
                            </div>

                            <div>
                                <label class="block text-xs font-bold text-[#183830] mb-1">
                                    أقصى صور إضافية اختيارية <span class="text-red-500">*</span>
                                </label>
                                <input type="number" name="max_optional_images_count" value="{{ old('max_optional_images_count', $round->projectRequirement?->max_optional_images_count ?? 5) }}" min="0" max="20" class="w-full px-3 py-2 bg-white border border-[#e2e8e5] rounded-xl text-xs font-bold text-[#183830] focus:border-[#154a30]">
                            </div>

                            <div>
                                <label class="block text-xs font-bold text-[#183830] mb-1">
                                    أقصى مرات لإعادة التسليم <span class="text-red-500">*</span>
                                </label>
                                <input type="number" name="max_resubmissions" value="{{ old('max_resubmissions', $round->projectRequirement?->max_resubmissions ?? 2) }}" min="0" max="10" class="w-full px-3 py-2 bg-white border border-[#e2e8e5] rounded-xl text-xs font-bold text-[#183830] focus:border-[#154a30]">
                            </div>
                        </div>
                    </div>
                </div>

                <!-- Submit Button -->
                <div class="flex items-center justify-end gap-3 pt-4 border-t border-[#e2e8e5]">
                    <a href="{{ route('admin.academy.rounds.show', $round->uuid) }}" class="px-5 py-2.5 rounded-xl border border-[#e2e8e5] text-[#52525b] hover:bg-[#eff4f1] transition text-xs font-bold">
                        إلغاء
                    </a>
                    <button type="submit" class="px-6 py-2.5 rounded-xl bg-[#154a30] text-white hover:bg-[#122a24] font-black text-xs shadow-sm transition flex items-center gap-2">
                        <i class="fa-solid fa-save"></i>
                        حفظ التعديلات
                    </button>
                </div>
            </form>
        </div>
    </div>
@endsection
