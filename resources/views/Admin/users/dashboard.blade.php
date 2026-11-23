@extends('layouts.app')
@section('title', 'لوحة التحكم')
@section('page_title', 'لوحة التحكم')

@section('sidebar')
    @include('Admin.users.partials.sidebar')
@endsection

@section('content')
    <!-- Toast & Alerts -->
    @if (session('success'))
        <div class="mb-6 p-4 rounded-xl bg-gold/15 border border-gold/30 text-[#4a662e] font-bold flex items-center gap-3">
            <i class="fa-solid fa-circle-check text-xl"></i>
            <span>{{ session('success') }}</span>
        </div>
    @endif
    @if (session('error'))
        <div class="mb-6 p-4 rounded-xl bg-red-500/15 border border-red-500/30 text-red-700 font-bold flex items-center gap-3">
            <i class="fa-solid fa-triangle-exclamation text-xl"></i>
            <span>{{ session('error') }}</span>
        </div>
    @endif

@if ($totalEnrolledCourses > 0 || (isset($roundEnrollments) && $roundEnrollments->isNotEmpty()))
    <div class="space-y-8">
        <!-- Progress Summary Cards -->
        <div>
            <div class="flex items-center pb-4 border-b border-glass-border mb-6">
                <h2 class="text-2xl font-bold text-text-primary relative inline-block">
                    ملخص التقدم الأكاديمي
                    <span class="absolute -bottom-4 right-0 w-2/3 h-1 bg-gradient-to-r from-gold-light to-transparent rounded-full"></span>
                </h2>
            </div>

            <div class="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div class="bg-bg-card border border-glass-border rounded-2xl p-6 flex items-center gap-5 shadow-lg">
                    <div class="w-14 h-14 shrink-0 rounded-full bg-gold-pale text-[#4a662e] flex items-center justify-center text-2xl">
                        <i class="fa-solid fa-book"></i>
                    </div>
                    <div>
                        <div class="text-3xl font-black text-text-primary mb-1">{{ $totalEnrolledCourses }}</div>
                        <div class="text-text-secondary font-semibold text-xs">كورس مفعّل</div>
                    </div>
                </div>

                <div class="bg-bg-card border border-glass-border rounded-2xl p-6 flex items-center gap-5 shadow-lg">
                    <div class="w-14 h-14 shrink-0 rounded-full bg-blue-500/10 text-blue-700 flex items-center justify-center text-2xl">
                        <i class="fa-solid fa-graduation-cap"></i>
                    </div>
                    <div>
                        <div class="text-3xl font-black text-text-primary mb-1">{{ isset($roundEnrollments) ? $roundEnrollments->count() : 0 }}</div>
                        <div class="text-text-secondary font-semibold text-xs">دفعة مسجل بها</div>
                    </div>
                </div>

                <div class="bg-bg-card border border-glass-border rounded-2xl p-6 flex items-center gap-5 shadow-lg">
                    <div class="w-14 h-14 shrink-0 rounded-full bg-emerald-500/10 text-emerald-700 flex items-center justify-center text-2xl">
                        <i class="fa-solid fa-chart-line"></i>
                    </div>
                    <div>
                        <div class="text-3xl font-black text-text-primary mb-1">{{ $overallProgressPercentage }}%</div>
                        <div class="text-text-secondary font-semibold text-xs">مستوى التقدم العام</div>
                    </div>
                </div>
            </div>
        </div>

        <!-- Enrolled Rounds Section -->
        @if (isset($roundEnrollments) && $roundEnrollments->isNotEmpty())
            <div class="space-y-4">
                <div class="flex items-center pb-2 border-b border-glass-border">
                    <h3 class="text-xl font-bold text-text-primary flex items-center gap-2">
                        <i class="fa-solid fa-layer-group text-[#4a662e]"></i>
                        الدفعات التدريبية الملتحق بها
                    </h3>
                </div>

                <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
                    @foreach ($roundEnrollments as $enrollment)
                        @php
                            $round = $enrollment->round;
                            $course = $round?->course;
                            $isCancelled = ($enrollment->status === 'cancelled');
                            $canAccessContent = (! $isCancelled && ! $round->isDraft() && ! $round->isArchived());
                        @endphp
                        <div class="bg-bg-card border border-glass-border rounded-2xl p-6 shadow-md hover:shadow-lg transition flex flex-col justify-between">
                            <div class="space-y-3">
                                <div class="flex items-start justify-between gap-3">
                                    <div>
                                        <span class="text-xs font-black px-2.5 py-1 rounded-lg bg-black/5 text-text-secondary">
                                            الدفعة #{{ $round->round_number }}
                                        </span>
                                        <h4 class="text-lg font-black text-text-primary mt-1">{{ $course?->title ?? 'كورس تدريبي' }}</h4>
                                        <p class="text-xs text-text-muted">{{ $round->title }}</p>
                                    </div>

                                    <!-- Status Badge -->
                                    <div class="shrink-0 whitespace-nowrap">
                                        @if ($isCancelled)
                                            <span class="px-3 py-1 rounded-full text-[11px] font-black bg-red-100 text-red-800">
                                                ملغي القيد
                                            </span>
                                        @elseif ($round->isDraft())
                                            <span class="px-3 py-1 rounded-full text-[11px] font-black bg-amber-100 text-amber-800 border border-amber-300">
                                                قيد التجهيز (مسودة)
                                            </span>
                                        @elseif ($round->isActive())
                                            <span class="px-3 py-1 rounded-full text-[11px] font-black bg-emerald-100 text-emerald-800 border border-emerald-300 flex items-center gap-1">
                                                <span class="w-2 h-2 rounded-full bg-emerald-600 animate-pulse"></span> جارية الآن
                                            </span>
                                        @elseif ($round->isClosed())
                                            <span class="px-3 py-1 rounded-full text-[11px] font-black bg-slate-200 text-slate-800">
                                                مغلقة ومكتملة
                                            </span>
                                        @elseif ($round->isArchived())
                                            <span class="px-3 py-1 rounded-full text-[11px] font-black bg-purple-100 text-purple-800">
                                                مؤرشفة
                                            </span>
                                        @endif
                                    </div>
                                </div>

                                <!-- Draft Round Notice -->
                                @if ($round->isDraft())
                                    <div class="p-3 rounded-xl bg-amber-50 text-amber-900 border border-amber-200 text-xs leading-relaxed">
                                        <i class="fa-solid fa-clock-rotate-left ml-1 text-amber-600"></i>
                                        حجزك مؤكد بالدفعة. سيتم فتح الدروس والمحتوى تلقائياً عند انطلاق الفوج في:
                                        <strong>{{ $round->start_date?->format('Y-m-d H:i') }}</strong>.
                                    </div>
                                @elseif ($round->isArchived())
                                    <div class="p-3 rounded-xl bg-purple-50 text-purple-900 border border-purple-200 text-xs">
                                        <i class="fa-solid fa-box-archive ml-1 text-purple-600"></i>
                                        تمت أرشفة هذه الدفعة والانتهاء من كافة الأنشطة التابعة لها.
                                    </div>
                                @endif

                                <!-- Datetimes & Meta -->
                                <div class="grid grid-cols-2 gap-2 text-xs py-2 border-y border-glass-border text-text-secondary">
                                    <div>
                                        <i class="fa-regular fa-calendar-check text-[#4a662e] ml-1"></i>
                                        البداية: <strong>{{ $round->start_date?->format('Y-m-d') }}</strong>
                                    </div>
                                    <div>
                                        <i class="fa-regular fa-calendar-xmark text-red-500 ml-1"></i>
                                        النهاية: <strong>{{ $round->end_date?->format('Y-m-d') }}</strong>
                                    </div>
                                </div>
                            </div>

                            <!-- Action button -->
                            <div class="pt-4">
                                @if ($canAccessContent && $course)
                                    <a href="{{ route('user.course_details', $course->uuid) }}" class="w-full py-2.5 px-4 rounded-xl bg-gradient-to-r from-gold-light to-gold text-text-primary font-black text-xs flex items-center justify-center gap-2 shadow-sm hover:shadow transition">
                                        <i class="fa-solid fa-play"></i>
                                        دخول محتوى الكورس والمحاضرات
                                    </a>
                                @elseif ($round->isDraft())
                                    <button disabled class="w-full py-2.5 px-4 rounded-xl bg-slate-100 text-slate-400 font-bold text-xs flex items-center justify-center gap-2 cursor-not-allowed">
                                        <i class="fa-solid fa-lock"></i>
                                        المحتوى يفتح فور تفعيل الدفعة
                                    </button>
                                @else
                                    <button disabled class="w-full py-2.5 px-4 rounded-xl bg-slate-100 text-slate-400 font-bold text-xs flex items-center justify-center gap-2 cursor-not-allowed">
                                        <i class="fa-solid fa-lock"></i>
                                        غير متاح حالياً
                                    </button>
                                @endif
                            </div>
                        </div>
                    @endforeach
                </div>
            </div>
        @endif
    </div>
@else
    <div class="text-center max-w-2xl mx-auto py-12">
        <h2 class="text-3xl md:text-4xl font-black text-text-primary mb-4 leading-tight">مرحباً بك في <span class="bg-gradient-to-r from-gold-light to-gold bg-clip-text text-transparent">الأكاديمية</span></h2>
        <p class="text-lg text-text-secondary mb-8">حسابك في انتظار التفعيل أو الانضمام لدفعة تدريبية عبر رابط دعوة رسمي.</p>
        
        <div class="bg-bg-card border border-glass-border rounded-2xl p-8 shadow-xl relative overflow-hidden group">
            <div class="absolute -top-24 -right-24 w-48 h-48 bg-gold-light/10 rounded-full blur-3xl pointer-events-none group-hover:bg-gold-light/20 transition-all duration-700"></div>
            <div class="absolute -bottom-24 -left-24 w-48 h-48 bg-blue-500/10 rounded-full blur-3xl pointer-events-none group-hover:bg-blue-500/20 transition-all duration-700"></div>
            
            <h3 class="text-xl font-bold text-[#4a662e] mb-6 flex items-center justify-center gap-3 relative z-10"><i class="fa-solid fa-rocket"></i> مرحباً بك في أكاديمية مكتب فني</h3>
            <p class="text-text-secondary leading-relaxed mb-8 relative z-10">إذا كان لديك رابط دعوة، افتحه للانضمام إلى الدفعة التدريبية مباشرة، أو تواصل معنا للاشتراك.</p>
            <a href="https://wa.me/201229004186" target="_blank" class="inline-flex items-center justify-center gap-3 w-full sm:w-auto px-8 py-4 bg-[#25D366] text-white font-black rounded-xl hover:-translate-y-1 hover:bg-[#128C7E] hover:shadow-[0_6px_20px_rgba(37,211,102,0.4)] transition-all relative z-10">
                <i class="fab fa-whatsapp text-xl"></i>
                تواصل معنا للاشتراك
            </a>
        </div>
    </div>
@endif
@endsection
