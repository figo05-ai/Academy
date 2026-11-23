@extends('layouts.app')
@section('title', 'لوحة المتابعة الأكاديمية — المكتب الفني لأعمال اللاندسكيب')
@section('page_title', 'لوحة المتابعة الأكاديمية')

@section('sidebar')
    @include('Admin.users.partials.sidebar')
@endsection

@section('content')
    <!-- Toast & Alerts -->
    @if (session('success'))
        <div class="mb-6 p-4 rounded-xl bg-[#eff4f1] border border-[#d0ecde] text-[#154a30] font-bold flex items-center gap-3 shadow-sm">
            <i class="fa-solid fa-circle-check text-xl"></i>
            <span>{{ session('success') }}</span>
        </div>
    @endif
    @if (session('error'))
        <div class="mb-6 p-4 rounded-xl bg-red-50 border border-red-200 text-red-700 font-bold flex items-center gap-3 shadow-sm">
            <i class="fa-solid fa-triangle-exclamation text-xl"></i>
            <span>{{ session('error') }}</span>
        </div>
    @endif

@if ($totalEnrolledCourses > 0 || (isset($roundEnrollments) && $roundEnrollments->isNotEmpty()))
    <div class="space-y-8">
        
        <!-- Header Banner -->
        <div class="bg-white border border-[#e2e8e5] rounded-2xl p-6 md:p-8 shadow-sm flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <div>
                <div class="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-bold bg-[#eff4f1] text-[#183830] border border-[#e2e8e5] mb-2">
                    <span class="w-2 h-2 rounded-full bg-[#154a30]"></span>
                    المكتب الفني لأعمال اللاندسكيب • لوحة الطالب
                </div>
                <h1 class="text-2xl md:text-3xl font-black text-[#183830]">لوحة المتابعة الأكاديمية</h1>
                <p class="text-sm text-[#52525b] mt-1">متابعة الدفعات التدريبية، مواعيد المحاضرات، وحالة الوصول للمحتوى.</p>
            </div>
            <div class="shrink-0 flex items-center gap-2">
                <a href="{{ route('user.explore_courses') }}" class="px-4 py-2.5 rounded-xl border border-[#154a30] text-[#154a30] hover:bg-[#154a30] hover:text-white transition font-bold text-xs inline-flex items-center gap-1.5">
                    <i class="fa-solid fa-compass"></i>
                    استكشف المزيد
                </a>
            </div>
        </div>

        <!-- Progress Summary Cards -->
        <div class="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div class="bg-white border border-[#e2e8e5] rounded-2xl p-6 flex items-center gap-5 shadow-sm">
                <div class="w-14 h-14 shrink-0 rounded-2xl bg-[#eff4f1] text-[#154a30] flex items-center justify-center text-2xl border border-[#d0ecde]">
                    <i class="fa-solid fa-book-open"></i>
                </div>
                <div>
                    <div class="text-3xl font-black text-[#183830] mb-0.5">{{ $totalEnrolledCourses }}</div>
                    <div class="text-[#52525b] font-semibold text-xs">كورس مفعّل بالحساب</div>
                </div>
            </div>

            <div class="bg-white border border-[#e2e8e5] rounded-2xl p-6 flex items-center gap-5 shadow-sm">
                <div class="w-14 h-14 shrink-0 rounded-2xl bg-[#eff4f1] text-[#154a30] flex items-center justify-center text-2xl border border-[#d0ecde]">
                    <i class="fa-solid fa-graduation-cap"></i>
                </div>
                <div>
                    <div class="text-3xl font-black text-[#183830] mb-0.5">{{ isset($roundEnrollments) ? $roundEnrollments->count() : 0 }}</div>
                    <div class="text-[#52525b] font-semibold text-xs">دفعة مسجل بها</div>
                </div>
            </div>

            <div class="bg-white border border-[#e2e8e5] rounded-2xl p-6 flex items-center gap-5 shadow-sm">
                <div class="w-14 h-14 shrink-0 rounded-2xl bg-[#eff4f1] text-[#154a30] flex items-center justify-center text-2xl border border-[#d0ecde]">
                    <i class="fa-solid fa-chart-line"></i>
                </div>
                <div>
                    <div class="text-3xl font-black text-[#183830] mb-0.5">{{ $overallProgressPercentage }}%</div>
                    <div class="text-[#52525b] font-semibold text-xs">مستوى الإنجاز العام</div>
                </div>
            </div>
        </div>

        <!-- Enrolled Rounds Section -->
        @if (isset($roundEnrollments) && $roundEnrollments->isNotEmpty())
            <div class="space-y-4">
                <div class="flex items-center justify-between pb-2 border-b border-[#e2e8e5]">
                    <h2 class="text-xl font-black text-[#183830] flex items-center gap-2">
                        <i class="fa-solid fa-layer-group text-[#154a30]"></i>
                        الدفعات التدريبية الملتحق بها
                    </h2>
                    <span class="text-xs font-bold text-[#52525b] bg-[#eff4f1] px-3 py-1 rounded-full border border-[#e2e8e5]">
                        {{ $roundEnrollments->count() }} دفعة
                    </span>
                </div>

                <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
                    @foreach ($roundEnrollments as $enrollment)
                        @php
                            $round = $enrollment->round;
                            $course = $round?->course;
                            $isCancelled = ($enrollment->status === 'cancelled');
                            $canAccessContent = (! $isCancelled && ! $round->isDraft() && ! $round->isArchived());
                        @endphp
                        <div class="bg-white border border-[#e2e8e5] rounded-2xl p-6 shadow-sm hover:shadow-md transition flex flex-col justify-between">
                            <div class="space-y-4">
                                <div class="flex items-start justify-between gap-3">
                                    <div>
                                        <span class="inline-block text-[11px] font-bold px-2.5 py-1 rounded-lg bg-[#eff4f1] text-[#183830] border border-[#e2e8e5]">
                                            الدفعة #{{ $round->round_number }}
                                        </span>
                                        <h3 class="text-lg font-black text-[#183830] mt-1.5">{{ $course?->title ?? 'كورس تدريبي' }}</h3>
                                        <p class="text-xs text-[#52525b]">{{ $round->title }}</p>
                                    </div>

                                    <!-- Status Badge -->
                                    <div class="shrink-0 whitespace-nowrap">
                                        @if ($isCancelled)
                                            <span class="px-3 py-1 rounded-full text-[11px] font-bold bg-red-50 text-red-700 border border-red-200">
                                                ملغي القيد
                                            </span>
                                        @elseif ($round->isDraft())
                                            <span class="px-3 py-1 rounded-full text-[11px] font-bold bg-amber-50 text-amber-800 border border-amber-200 flex items-center gap-1.5">
                                                <i class="fa-solid fa-clock text-[10px]"></i> قيد التجهيز (مسودة)
                                            </span>
                                        @elseif ($round->isActive())
                                            <span class="px-3 py-1 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-800 border border-emerald-200 flex items-center gap-1.5">
                                                <span class="w-2 h-2 rounded-full bg-emerald-600 animate-pulse"></span> جارية الآن
                                            </span>
                                        @elseif ($round->isClosed())
                                            <span class="px-3 py-1 rounded-full text-[11px] font-bold bg-slate-100 text-slate-700 border border-slate-200 flex items-center gap-1.5">
                                                <i class="fa-solid fa-flag-checkered text-[10px]"></i> مغلقة ومكتملة
                                            </span>
                                        @elseif ($round->isArchived())
                                            <span class="px-3 py-1 rounded-full text-[11px] font-bold bg-purple-50 text-purple-700 border border-purple-200">
                                                مؤرشفة
                                            </span>
                                        @endif
                                    </div>
                                </div>

                                <!-- Draft Round Notice (Corrected Wording) -->
                                @if ($round->isDraft())
                                    <div class="p-3.5 rounded-xl bg-amber-50 text-amber-900 border border-amber-200 text-xs leading-relaxed">
                                        <div class="font-bold flex items-center gap-1.5 mb-1 text-amber-800">
                                            <i class="fa-solid fa-circle-info text-amber-600"></i>
                                            تسجيلك مؤكد بالدفعة (قيد التجهيز)
                                        </div>
                                        <div>
                                            يتاح محتوى الدورة والدروس حصرياً فور التفعيل الإداري المعتمد للدفعة من قبل إدارة الأكاديمية (وليس تلقائياً بمجرد حلول تاريخ البدء).
                                        </div>
                                    </div>
                                @elseif ($round->isClosed())
                                    <div class="p-3.5 rounded-xl bg-slate-50 text-slate-700 border border-slate-200 text-xs leading-relaxed">
                                        <div class="font-bold flex items-center gap-1.5 mb-1 text-slate-800">
                                            <i class="fa-solid fa-flag-checkered text-slate-500"></i>
                                            هذه الدفعة مكتملة
                                        </div>
                                        @if($round->projectRequirement && $round->projectRequirement->grace_period_ends_at && now()->lt($round->projectRequirement->grace_period_ends_at))
                                            <div class="text-emerald-700 font-semibold">
                                                فترة تسليم المشاريع لا تزال متاحة حتى نهاية فترة السماح: {{ $round->projectRequirement->grace_period_ends_at->format('Y-m-d H:i') }}
                                            </div>
                                        @else
                                            <div>انتهت أنشطة ومحاضرات هذه الدفعة.</div>
                                        @endif
                                    </div>
                                @elseif ($round->isArchived())
                                    <div class="p-3.5 rounded-xl bg-purple-50 text-purple-900 border border-purple-200 text-xs leading-relaxed">
                                        <i class="fa-solid fa-box-archive ml-1 text-purple-600"></i>
                                        تمت أرشفة هذه الدفعة والانتهاء من كافة الأنشطة التابعة لها.
                                    </div>
                                @endif

                                <!-- Datetimes & Meta -->
                                <div class="grid grid-cols-2 gap-3 text-xs py-3 border-y border-[#e2e8e5] text-[#52525b] bg-[#fcfdfc] px-3 rounded-xl">
                                    <div>
                                        <i class="fa-regular fa-calendar-check text-[#154a30] ml-1"></i>
                                        البداية: <strong class="text-[#183830]">{{ $round->start_date?->format('Y-m-d') }}</strong>
                                    </div>
                                    <div>
                                        <i class="fa-regular fa-calendar-xmark text-red-500 ml-1"></i>
                                        النهاية: <strong class="text-[#183830]">{{ $round->end_date?->format('Y-m-d') }}</strong>
                                    </div>
                                </div>
                            </div>

                            <!-- Action button -->
                            <div class="pt-5">
                                @if ($canAccessContent && $course)
                                    <a href="{{ route('user.course_details', $course->uuid) }}" class="w-full py-2.5 px-4 rounded-xl bg-[#154a30] text-white hover:bg-[#122a24] font-bold text-xs flex items-center justify-center gap-2 shadow-sm transition">
                                        <i class="fa-solid fa-play"></i>
                                        دخول محتوى الكورس والمحاضرات
                                    </a>
                                @elseif ($round->isDraft())
                                    <button disabled class="w-full py-2.5 px-4 rounded-xl bg-slate-100 text-slate-400 font-bold text-xs flex items-center justify-center gap-2 cursor-not-allowed border border-slate-200">
                                        <i class="fa-solid fa-lock"></i>
                                        المحتوى يفتح فور تفعيل الدفعة
                                    </button>
                                @else
                                    <button disabled class="w-full py-2.5 px-4 rounded-xl bg-slate-100 text-slate-400 font-bold text-xs flex items-center justify-center gap-2 cursor-not-allowed border border-slate-200">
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
        <div class="bg-white border border-[#e2e8e5] rounded-3xl p-8 md:p-12 shadow-sm">
            <div class="w-20 h-20 rounded-full bg-[#eff4f1] text-[#154a30] mx-auto flex items-center justify-center text-3xl mb-6 border border-[#d0ecde]">
                <i class="fa-solid fa-graduation-cap"></i>
            </div>
            <h2 class="text-2xl md:text-3xl font-black text-[#183830] mb-3 leading-tight">مرحباً بك في أكاديمية المكتب الفني</h2>
            <p class="text-sm text-[#52525b] mb-8 leading-relaxed max-w-lg mx-auto">حسابك مفعل وجاهز. يمكنك الالتحاق بإحدى الدفعات التدريبية عبر رابط الدعوة الرسمي المرسل إليك، أو استكشاف الكورسات والبرامج المتاحة.</p>
            
            <a href="{{ route('user.explore_courses') }}" class="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#154a30] text-white hover:bg-[#122a24] font-bold text-sm shadow-sm transition">
                <i class="fa-solid fa-compass"></i>
                استكشف الكورسات المتاحة
            </a>
        </div>
    </div>
@endif
@endsection
