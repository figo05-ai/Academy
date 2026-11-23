@extends('layouts.app')
@section('title', 'التحقق من صحة الشهادة - أكاديمية مكتب فني')
@section('page_title', 'نظام التحقق الرسمي من الشهادات')

@section('content')
    <div class="max-w-2xl mx-auto py-8 px-4">
        @if ($isValid && $certificate)
            <!-- Valid Verified Certificate -->
            <div class="bg-bg-card border border-glass-border rounded-3xl p-8 md:p-10 shadow-2xl space-y-8 relative overflow-hidden">
                <div class="absolute top-0 right-0 left-0 h-2 bg-gradient-to-r from-emerald-500 via-gold to-emerald-500"></div>

                <!-- Verified Badge Header -->
                <div class="text-center space-y-3">
                    <div class="w-20 h-20 mx-auto rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center text-4xl shadow-inner border border-emerald-300">
                        <i class="fa-solid fa-shield-check"></i>
                    </div>
                    <span class="inline-flex items-center gap-1.5 px-4 py-1 rounded-full text-xs font-black bg-emerald-100 text-emerald-800 border border-emerald-300">
                        <i class="fa-solid fa-circle-check"></i>
                        شهادة رسمية معتمدة وموثقة
                    </span>
                    <h2 class="text-2xl md:text-3xl font-black text-text-primary">
                        أكاديمية المكتب الفني لتنسيق المواقع
                    </h2>
                    <p class="text-xs text-text-muted">Landscape Technical Office Academy</p>
                </div>

                <!-- Certificate Metadata Details -->
                <div class="p-6 rounded-2xl bg-white/70 border border-glass-border space-y-4">
                    <div class="flex justify-between items-center border-b border-glass-border pb-3">
                        <span class="text-xs text-text-muted font-bold">الرقم التسلسلي الموحد (Serial No.)</span>
                        <span class="font-mono text-sm font-black text-text-primary">{{ $certificate->certificate_number }}</span>
                    </div>

                    <div class="flex justify-between items-center border-b border-glass-border pb-3">
                        <span class="text-xs text-text-muted font-bold">اسم المتدرب (عربي)</span>
                        <span class="text-sm font-black text-text-primary">{{ $certificate->student_name_arabic }}</span>
                    </div>

                    <div class="flex justify-between items-center border-b border-glass-border pb-3">
                        <span class="text-xs text-text-muted font-bold">اسم المتدرب (English)</span>
                        <span class="text-sm font-bold text-text-primary font-mono">{{ $certificate->student_name_english }}</span>
                    </div>

                    <div class="flex justify-between items-center border-b border-glass-border pb-3">
                        <span class="text-xs text-text-muted font-bold">الكورس التدريبي</span>
                        <span class="text-sm font-black text-[#4a662e]">{{ $certificate->course?->title ?? 'دورة تدريبية متخصصة' }}</span>
                    </div>

                    @if ($certificate->round)
                        <div class="flex justify-between items-center border-b border-glass-border pb-3">
                            <span class="text-xs text-text-muted font-bold">الدفعة التدريبية</span>
                            <span class="text-xs font-bold text-text-primary">الدفعة #{{ $certificate->round->round_number }} ({{ $certificate->round->title }})</span>
                        </div>
                    @endif

                    <div class="flex justify-between items-center">
                        <span class="text-xs text-text-muted font-bold">تاريخ التوثيق والإصدار</span>
                        <span class="text-xs font-bold text-text-secondary">{{ $certificate->issue_date?->format('Y-m-d') }}</span>
                    </div>
                </div>

                <!-- Footer Note -->
                <p class="text-center text-[11px] text-text-muted">
                    هذه الشهادة مسجلة وموثقة إلكترونياً بقواعد بيانات أكاديمية المكتب الفني، ومحمية برمز استجابة سريعة مشفر فريد.
                </p>
            </div>
        @else
            <!-- Invalid / Revoked Certificate -->
            <div class="bg-bg-card border border-glass-border rounded-3xl p-8 md:p-10 shadow-2xl text-center space-y-6">
                <div class="w-20 h-20 mx-auto rounded-full bg-red-100 text-red-600 flex items-center justify-center text-4xl shadow-inner border border-red-300">
                    <i class="fa-solid fa-triangle-exclamation"></i>
                </div>

                <div>
                    <h2 class="text-2xl font-black text-red-700 mb-2">شهادة غير معتمدة أو ملغاة</h2>
                    <p class="text-xs text-text-secondary leading-relaxed">
                        لم يتم التحقق من صحة الشهادة برمز المعرف المرفق. قد تكون الشهادة ملغاة أو غير مسجلة في سجلات الأكاديمية.
                    </p>
                </div>

                <div class="p-3 bg-white/70 rounded-xl border border-glass-border font-mono text-xs text-text-muted break-all">
                    UUID: {{ $uuid }}
                </div>

                <div class="pt-4 border-t border-glass-border">
                    <a href="/" class="px-6 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-text-secondary font-bold text-xs transition">
                        العودة للرئيسية
                    </a>
                </div>
            </div>
        @endif
    </div>
@endsection
