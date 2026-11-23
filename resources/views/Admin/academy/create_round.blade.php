@extends('layouts.app')
@section('title', 'إنشاء دفعة جديدة — ' . $course->title)
@section('page_title', 'إنشاء دفعة تدريبية جديدة')

@section('sidebar')
    @include('Admin.academy.partials.sidebar')
@endsection

@section('content')
    <div class="space-y-6 max-w-4xl mx-auto" x-data="{ projectRequired: {{ old('is_project_required', 0) ? 'true' : 'false' }} }">
        <!-- Breadcrumb -->
        <a href="{{ route('admin.academy.courses.rounds', $course->uuid) }}" class="text-xs font-bold text-[#52525b] hover:text-[#183830] transition inline-flex items-center gap-1.5">
            <i class="fa-solid fa-arrow-right"></i>
            العودة لدفعات كورس: {{ $course->title }}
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
            <div class="border-b border-[#e2e8e5] pb-5 mb-6">
                <div class="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-bold bg-[#eff4f1] text-[#183830] border border-[#e2e8e5] mb-2">
                    <span class="w-2 h-2 rounded-full bg-[#154a30]"></span>
                    إعداد فوج تدريبي جديد
                </div>
                <h1 class="text-2xl font-black text-[#183830] flex items-center gap-3">
                    <i class="fa-solid fa-plus-circle text-[#154a30]"></i>
                    إعداد دفعة جديدة لكورس: {{ $course->title }}
                </h1>
                <p class="text-xs text-[#52525b] mt-1">
                    يتم إنشاء الدفعة مبدئياً بحالة "مسودة (Draft)"، ويمكنك فتح التسجيل عبر روابط الدعوة قبل بدء الفوج.
                </p>
            </div>

            <form action="{{ route('admin.academy.rounds.store', $course->uuid) }}" method="POST" class="space-y-6">
                @csrf

                <!-- Basic Round Info -->
                <div class="grid grid-cols-1 md:grid-cols-3 gap-6">
                    <div>
                        <label class="block text-xs font-bold text-[#183830] mb-2">
                            رقم الفوج / الدفعة <span class="text-red-500">*</span>
                        </label>
                        <input type="number" name="round_number" value="{{ old('round_number', $nextRoundNumber) }}" min="1" required class="w-full px-4 py-2.5 bg-white border border-[#e2e8e5] rounded-xl text-[#183830] focus:border-[#154a30] focus:ring-1 focus:ring-[#154a30] font-bold text-sm">
                        <span class="text-[11px] text-[#52525b]">تسلسل رقم الدفعة داخل الكورس</span>
                    </div>

                    <div class="md:col-span-2">
                        <label class="block text-xs font-bold text-[#183830] mb-2">
                            عنوان / مسمى الدفعة <span class="text-red-500">*</span>
                        </label>
                        <input type="text" name="title" value="{{ old('title', 'الدفعة ' . $nextRoundNumber . ' - ' . now()->format('Y')) }}" required class="w-full px-4 py-2.5 bg-white border border-[#e2e8e5] rounded-xl text-[#183830] focus:border-[#154a30] focus:ring-1 focus:ring-[#154a30] font-bold text-sm" placeholder="مثال: الدفعة المكثفة لربيع 2026">
                    </div>
                </div>

                <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div>
                        <label class="block text-xs font-bold text-[#183830] mb-2">
                            نوع التدريب <span class="text-red-500">*</span>
                        </label>
                        <select name="type" required class="w-full px-4 py-2.5 bg-white border border-[#e2e8e5] rounded-xl text-[#183830] focus:border-[#154a30] font-bold text-xs">
                            <option value="online" {{ old('type') === 'online' ? 'selected' : '' }}>أونلاين تفاعلي مباشر (Online Live)</option>
                            <option value="recorded" {{ old('type') === 'recorded' ? 'selected' : '' }}>مسجل بالكامل ذاتي التقدّم (Recorded)</option>
                        </select>
                    </div>

                    <div>
                        <label class="block text-xs font-bold text-[#183830] mb-2">
                            السعة القصوى للطلاب (مقاعد) <span class="text-red-500">*</span>
                        </label>
                        <input type="number" name="capacity" value="{{ old('capacity', 30) }}" min="1" max="500" required class="w-full px-4 py-2.5 bg-white border border-[#e2e8e5] rounded-xl text-[#183830] focus:border-[#154a30] focus:ring-1 focus:ring-[#154a30] font-bold text-sm">
                    </div>
                </div>

                <!-- Mandatory Datetimes Section -->
                <div class="p-5 rounded-2xl bg-[#fcfdfc] border border-[#e2e8e5] space-y-4">
                    <h3 class="text-xs font-bold text-[#183830] flex items-center gap-2">
                        <i class="fa-regular fa-clock text-[#154a30]"></i>
                        المواعيد الزمنية الإلزامية للدفعة
                    </h3>

                    <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <div>
                            <label class="block text-xs font-bold text-[#52525b] mb-1">
                                تاريخ ووقت البداية <span class="text-red-500">*</span>
                            </label>
                            <input type="datetime-local" name="start_date" value="{{ old('start_date', now()->addDays(7)->setTime(18, 0)->format('Y-m-d\TH:i')) }}" required class="w-full px-3 py-2 bg-white border border-[#e2e8e5] rounded-xl text-xs font-bold text-[#183830] focus:border-[#154a30]">
                            <span class="text-[10px] text-[#52525b]">موعد انطلاق الدفعة</span>
                        </div>

                        <div>
                            <label class="block text-xs font-bold text-[#52525b] mb-1">
                                تاريخ ووقت النهاية <span class="text-red-500">*</span>
                            </label>
                            <input type="datetime-local" name="end_date" value="{{ old('end_date', now()->addDays(37)->setTime(23, 59)->format('Y-m-d\TH:i')) }}" required class="w-full px-3 py-2 bg-white border border-[#e2e8e5] rounded-xl text-xs font-bold text-[#183830] focus:border-[#154a30]">
                            <span class="text-[10px] text-[#52525b]">موعد إغلاق الدفعة الافتراضي</span>
                        </div>

                        <div>
                            <label class="block text-xs font-bold text-[#52525b] mb-1">
                                نهاية فترة السماح لتسليم المشاريع (اختياري)
                            </label>
                            <input type="datetime-local" name="grace_period_ends_at" value="{{ old('grace_period_ends_at', now()->addDays(44)->setTime(23, 59)->format('Y-m-d\TH:i')) }}" class="w-full px-3 py-2 bg-white border border-[#e2e8e5] rounded-xl text-xs font-bold text-[#183830] focus:border-[#154a30]">
                            <span class="text-[10px] text-[#52525b]">مهلة تسليم إضافية بعد إغلاق الدفعة</span>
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
                                عند التفعيل، لن يتم إصدار شهادة التخرج إلا بعد اعتماد مشروع التخرج من المشرف.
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
                            <input type="text" name="project_title" value="{{ old('project_title', 'مشروع التخرج النهائي') }}" class="w-full px-3 py-2 bg-white border border-[#e2e8e5] rounded-xl text-xs font-bold text-[#183830] focus:border-[#154a30]" placeholder="مثال: التصميم المتكامل لحديقة سكنية">
                        </div>

                        <div>
                            <label class="block text-xs font-bold text-[#183830] mb-1">
                                تفاصيل وتوجيهات المشروع <span class="text-red-500">*</span>
                            </label>
                            <textarea name="project_description" rows="3" class="w-full px-3 py-2 bg-white border border-[#e2e8e5] rounded-xl text-xs text-[#183830] focus:border-[#154a30]" placeholder="اكتب متطلبات ومواصفات المشروع للطلاب...">{{ old('project_description', 'تسليم المخططات التنفيذية واللقطات المنظورية النهائية ثلاثية الأبعاد بدقة عالية وفق المعايير المشروحة بالدورة.') }}</textarea>
                        </div>

                        <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
                            <div>
                                <label class="block text-xs font-bold text-[#183830] mb-1">
                                    عدد الصور الإلزامية <span class="text-red-500">*</span>
                                </label>
                                <input type="number" name="required_images_count" value="{{ old('required_images_count', 3) }}" min="1" max="20" class="w-full px-3 py-2 bg-white border border-[#e2e8e5] rounded-xl text-xs font-bold text-[#183830] focus:border-[#154a30]">
                                <span class="text-[10px] text-[#52525b]">الحد الأدنى للصور الإلزامية</span>
                            </div>

                            <div>
                                <label class="block text-xs font-bold text-[#183830] mb-1">
                                    أقصى صور إضافية اختيارية <span class="text-red-500">*</span>
                                </label>
                                <input type="number" name="max_optional_images_count" value="{{ old('max_optional_images_count', 5) }}" min="0" max="20" class="w-full px-3 py-2 bg-white border border-[#e2e8e5] rounded-xl text-xs font-bold text-[#183830] focus:border-[#154a30]">
                                <span class="text-[10px] text-[#52525b]">الحد الأقصى للصور الإضافية</span>
                            </div>

                            <div>
                                <label class="block text-xs font-bold text-[#183830] mb-1">
                                    أقصى مرات لإعادة التسليم <span class="text-red-500">*</span>
                                </label>
                                <input type="number" name="max_resubmissions" value="{{ old('max_resubmissions', 2) }}" min="0" max="10" class="w-full px-3 py-2 bg-white border border-[#e2e8e5] rounded-xl text-xs font-bold text-[#183830] focus:border-[#154a30]">
                                <span class="text-[10px] text-[#52525b]">بخلاف التسليم الأولي</span>
                            </div>
                        </div>
                    </div>
                </div>

                <!-- Submit Button -->
                <div class="flex items-center justify-end gap-3 pt-4 border-t border-[#e2e8e5]">
                    <a href="{{ route('admin.academy.courses.rounds', $course->uuid) }}" class="px-5 py-2.5 rounded-xl border border-[#e2e8e5] text-[#52525b] hover:bg-[#eff4f1] transition text-xs font-bold">
                        إلغاء
                    </a>
                    <button type="submit" class="px-6 py-2.5 rounded-xl bg-[#154a30] text-white hover:bg-[#122a24] font-black text-xs shadow-sm transition flex items-center gap-2">
                        <i class="fa-solid fa-check"></i>
                        إنشاء الدفعة وحفظ البيانات
                    </button>
                </div>
            </form>
        </div>
    </div>
@endsection
