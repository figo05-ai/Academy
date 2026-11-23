@extends('layouts.app')
@section('title', 'التحقق من صحة الشهادة — المكتب الفني لأعمال اللاندسكيب')
@section('page_title', 'نظام التحقق الرسمي من الشهادات')

@section('content')
    <div class="max-w-2xl mx-auto py-8 px-4">
        @if ($isValid && $certificate)
            <!-- Valid Verified Certificate -->
            <div class="bg-white border border-[#e2e8e5] rounded-3xl p-8 md:p-10 shadow-sm space-y-8 relative overflow-hidden text-center">
                <div class="absolute top-0 right-0 left-0 h-2 bg-[#154a30]"></div>

                <!-- Verified Badge Header -->
                <div class="space-y-4">
                    <img src="{{ asset('images/logo.webp') }}" alt="المكتب الفني لأعمال اللاندسكيب" class="h-16 w-auto mx-auto object-contain">
                    
                    <div>
                        <div class="inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-xs font-bold bg-[#eff4f1] text-[#154a30] border border-[#d0ecde]">
                            <i class="fa-solid fa-circle-check text-emerald-600"></i>
                            شهادة رسمية معتمدة وموثقة
                        </div>
                    </div>

                    <h1 class="text-2xl md:text-3xl font-black text-[#183830]">
                        المكتب الفني لأعمال اللاندسكيب
                    </h1>
                    <p class="text-xs text-[#52525b]">Landscape Technical Office — Engineering Academy</p>
                </div>

                <!-- Certificate Metadata Details -->
                <div class="p-6 rounded-2xl bg-[#fcfdfc] border border-[#e2e8e5] space-y-4 text-right">
                    <div class="flex justify-between items-center border-b border-[#e2e8e5] pb-3">
                        <span class="text-xs text-[#52525b] font-bold">الرقم التسلسلي الموحد (Serial No.)</span>
                        <span class="font-mono text-sm font-black text-[#183830]">{{ $certificate->certificate_number }}</span>
                    </div>

                    <div class="flex justify-between items-center border-b border-[#e2e8e5] pb-3">
                        <span class="text-xs text-[#52525b] font-bold">اسم المتدرب (عربي)</span>
                        <span class="text-sm font-black text-[#183830]">{{ $certificate->student_name_arabic }}</span>
                    </div>

                    <div class="flex justify-between items-center border-b border-[#e2e8e5] pb-3">
                        <span class="text-xs text-[#52525b] font-bold">اسم المتدرب (English)</span>
                        <span class="text-sm font-bold text-[#183830] font-mono">{{ $certificate->student_name_english }}</span>
                    </div>

                    <div class="flex justify-between items-center border-b border-[#e2e8e5] pb-3">
                        <span class="text-xs text-[#52525b] font-bold">الكورس التدريبي</span>
                        <span class="text-sm font-black text-[#154a30]">{{ $certificate->course?->title ?? 'دورة تدريبية متخصصة' }}</span>
                    </div>

                    @if ($certificate->round)
                        <div class="flex justify-between items-center border-b border-[#e2e8e5] pb-3">
                            <span class="text-xs text-[#52525b] font-bold">الدفعة التدريبية</span>
                            <span class="text-xs font-bold text-[#183830]">الدفعة #{{ $certificate->round->round_number }} ({{ $certificate->round->title }})</span>
                        </div>
                    @endif

                    <div class="flex justify-between items-center">
                        <span class="text-xs text-[#52525b] font-bold">تاريخ التوثيق والإصدار</span>
                        <span class="text-xs font-bold text-[#52525b]">{{ $certificate->issue_date?->format('Y-m-d') }}</span>
                    </div>
                </div>

                <!-- Footer Note -->
                <p class="text-center text-[11px] text-[#52525b]">
                    هذه الشهادة مسجلة وموثقة إلكترونياً بقواعد بيانات المكتب الفني لأعمال اللاندسكيب، ومحمية برمز استجابة سريعة مشفر فريد.
                </p>
            </div>
        @else
            <!-- Invalid / Revoked Certificate -->
            <div class="bg-white border border-[#e2e8e5] rounded-3xl p-8 md:p-10 shadow-sm text-center space-y-6">
                <div class="w-20 h-20 mx-auto rounded-2xl bg-red-50 text-red-600 flex items-center justify-center text-3xl border border-red-200">
                    <i class="fa-solid fa-triangle-exclamation"></i>
                </div>

                <div>
                    <h1 class="text-2xl font-black text-red-700 mb-2">شهادة غير معتمدة أو ملغاة</h1>
                    <p class="text-xs text-[#52525b] leading-relaxed">
                        لم يتم التحقق من صحة الشهادة برمز المعرف المرفق. قد تكون الشهادة ملغاة أو غير مسجلة في سجلات الأكاديمية.
                    </p>
                </div>

                <div class="p-3 bg-[#fcfdfc] rounded-xl border border-[#e2e8e5] font-mono text-xs text-[#52525b] break-all">
                    UUID: {{ $uuid }}
                </div>

                <div class="pt-4 border-t border-[#e2e8e5]">
                    <a href="/" class="px-6 py-2.5 rounded-xl border border-[#e2e8e5] hover:bg-[#eff4f1] text-[#52525b] font-bold text-xs transition">
                        العودة للرئيسية
                    </a>
                </div>
            </div>
        @endif
    </div>
@endsection
