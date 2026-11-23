@extends('layouts.app')
@section('title', 'إدارة الأكاديمية والدفعات — المكتب الفني لأعمال اللاندسكيب')
@section('page_title', 'نظام إدارة الأكاديمية والدفعات')

@section('sidebar')
    @include('Admin.academy.partials.sidebar')
@endsection

@section('content')
    <!-- Alerts & Toasts -->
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

    <div class="space-y-8">
        <!-- Header Banner -->
        <div class="bg-white border border-[#e2e8e5] rounded-2xl p-6 md:p-8 shadow-sm flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
            <div>
                <div class="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-bold bg-[#eff4f1] text-[#183830] border border-[#e2e8e5] mb-2">
                    <span class="w-2 h-2 rounded-full bg-[#154a30]"></span>
                    المكتب الفني لأعمال اللاندسكيب • إدارة الأكاديمية
                </div>
                <h1 class="text-2xl md:text-3xl font-black text-[#183830] mb-1 flex items-center gap-3">
                    <i class="fa-solid fa-graduation-cap text-[#154a30]"></i>
                    منظومة الدفعات التدريبية والاشتراكات
                </h1>
                <p class="text-sm text-[#52525b]">
                    إدارة الأفواج التدريبية لكل كورس، ومتابعة روابط الدعوة، وسعة المقاعد، وتراخيص المحتوى.
                </p>
            </div>
            <div class="flex items-center gap-3">
                <span class="px-4 py-2 rounded-xl text-xs font-bold uppercase tracking-wider {{ auth()->user()->isSupervisor() ? 'bg-purple-50 text-purple-800 border border-purple-200' : 'bg-blue-50 text-blue-800 border border-blue-200' }}">
                    <i class="fa-solid fa-shield-halved ml-1"></i>
                    {{ auth()->user()->isSupervisor() ? 'مشرف عام (Supervisor)' : 'مدير كورس معتمد' }}
                </span>
            </div>
        </div>

        <!-- Global Stats Cards -->
        <div class="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
            <!-- Total Rounds -->
            <div class="bg-white border border-[#e2e8e5] rounded-2xl p-5 shadow-sm hover:shadow-md transition">
                <div class="text-[#52525b] text-xs font-bold mb-1">إجمالي الدفعات</div>
                <div class="text-2xl md:text-3xl font-black text-[#183830]">{{ $totalRounds }}</div>
                <div class="text-xs text-[#52525b] mt-2 flex items-center gap-1">
                    <i class="fa-solid fa-layer-group text-[#154a30]"></i> كل الأفواج
                </div>
            </div>

            <!-- Active Rounds -->
            <div class="bg-white border border-[#e2e8e5] rounded-2xl p-5 shadow-sm hover:shadow-md transition">
                <div class="text-[#52525b] text-xs font-bold mb-1">دفعات نشطة</div>
                <div class="text-2xl md:text-3xl font-black text-emerald-700">{{ $activeRoundsCount }}</div>
                <div class="text-xs text-emerald-700 mt-2 flex items-center gap-1">
                    <span class="w-2 h-2 rounded-full bg-emerald-600 animate-pulse"></span> جارية الآن
                </div>
            </div>

            <!-- Draft Rounds -->
            <div class="bg-white border border-[#e2e8e5] rounded-2xl p-5 shadow-sm hover:shadow-md transition">
                <div class="text-[#52525b] text-xs font-bold mb-1">قيد الإعداد (مسودة)</div>
                <div class="text-2xl md:text-3xl font-black text-amber-700">{{ $draftRoundsCount }}</div>
                <div class="text-xs text-amber-700 mt-2 flex items-center gap-1">
                    <i class="fa-solid fa-pen-ruler"></i> حجز مسبق
                </div>
            </div>

            <!-- Closed Rounds -->
            <div class="bg-white border border-[#e2e8e5] rounded-2xl p-5 shadow-sm hover:shadow-md transition">
                <div class="text-[#52525b] text-xs font-bold mb-1">دفعات مكتملة</div>
                <div class="text-2xl md:text-3xl font-black text-slate-700">{{ $closedRoundsCount }}</div>
                <div class="text-xs text-slate-500 mt-2 flex items-center gap-1">
                    <i class="fa-solid fa-lock"></i> مغلقة
                </div>
            </div>

            <!-- Total Enrollments -->
            <div class="bg-white border border-[#e2e8e5] rounded-2xl p-5 shadow-sm hover:shadow-md transition">
                <div class="text-[#52525b] text-xs font-bold mb-1">الطلاب بالدفعات</div>
                <div class="text-2xl md:text-3xl font-black text-[#154a30]">{{ $totalEnrollmentsCount }}</div>
                <div class="text-xs text-[#154a30] mt-2 flex items-center gap-1">
                    <i class="fa-solid fa-user-check"></i> متدربون مسجلون
                </div>
            </div>

            <!-- Capacity Rate -->
            <div class="bg-white border border-[#e2e8e5] rounded-2xl p-5 shadow-sm hover:shadow-md transition">
                <div class="text-[#52525b] text-xs font-bold mb-1">نسبة الإشغال</div>
                <div class="text-2xl md:text-3xl font-black text-purple-700">{{ $capacityRate }}%</div>
                <div class="text-xs text-purple-600 mt-2 flex items-center gap-1">
                    من {{ $totalCapacity }} مقعد
                </div>
            </div>
        </div>

        <!-- Courses & Rounds Section -->
        <div class="bg-white border border-[#e2e8e5] rounded-2xl p-6 md:p-8 shadow-sm">
            <div class="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6 pb-4 border-b border-[#e2e8e5]">
                <div>
                    <h2 class="text-xl md:text-2xl font-black text-[#183830] flex items-center gap-3">
                        <i class="fa-solid fa-book-bookmark text-[#154a30]"></i>
                        الكورسات والأفواج التابعة
                    </h2>
                    <p class="text-sm text-[#52525b] mt-1">اختر الكورس لإدارة دفعاته، وإنشاء روابط الدعوة، وتحديد متطلبات المشاريع.</p>
                </div>
            </div>

            <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                @forelse ($courses as $course)
                    <div class="bg-white border border-[#e2e8e5] rounded-2xl overflow-hidden hover:border-[#154a30] hover:shadow-md transition-all duration-300 shadow-sm flex flex-col justify-between">
                        <div>
                            <div class="relative h-44 w-full bg-[#eff4f1] overflow-hidden">
                                <img src="{{ asset($course->image_path ? 'storage/' . $course->image_path : 'images/default-course.jpg') }}" alt="{{ $course->title }}" class="w-full h-full object-cover">
                                <div class="absolute top-3 left-3 bg-white/95 px-3 py-1 rounded-full text-xs font-bold text-[#183830] border border-[#e2e8e5] shadow-sm">
                                    {{ $course->rounds_count }} دفعة مسجلة
                                </div>
                            </div>
                            <div class="p-5">
                                <h3 class="text-lg font-black text-[#183830] mb-2 line-clamp-1">{{ $course->title }}</h3>
                                <p class="text-xs text-[#52525b] leading-relaxed line-clamp-2 mb-4">{{ $course->description ?? 'لا يوجد وصف مضاف للكورس.' }}</p>

                                <div class="grid grid-cols-2 gap-2 text-xs py-2.5 border-y border-[#e2e8e5] bg-[#fcfdfc] rounded-xl px-3 mb-4">
                                    <div class="flex items-center gap-2 text-[#52525b]">
                                        <i class="fa-solid fa-circle-play text-emerald-600"></i>
                                        <span>نشط: <strong class="text-[#183830]">{{ $course->active_rounds_count }}</strong></span>
                                    </div>
                                    <div class="flex items-center gap-2 text-[#52525b]">
                                        <i class="fa-solid fa-folder-closed text-slate-500"></i>
                                        <span>إجمالي: <strong class="text-[#183830]">{{ $course->rounds_count }}</strong></span>
                                    </div>
                                </div>
                            </div>
                        </div>

                        <div class="p-5 pt-0">
                            <a href="{{ route('admin.academy.courses.rounds', $course->uuid) }}" class="w-full py-2.5 px-4 rounded-xl bg-[#154a30] text-white hover:bg-[#122a24] font-bold text-xs flex items-center justify-center gap-2 shadow-sm transition">
                                <i class="fa-solid fa-gear"></i>
                                إدارة الدفعات والروابط
                            </a>
                        </div>
                    </div>
                @empty
                    <div class="col-span-full text-center py-12 text-[#52525b]">
                        <i class="fa-solid fa-folder-open text-4xl mb-3 text-slate-300"></i>
                        <p class="font-bold">لا توجد كورسات متاحة تحت إدارتك حالياً.</p>
                    </div>
                @endforelse
            </div>
        </div>
    </div>
@endsection
