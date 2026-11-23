@extends('layouts.app')
@section('title', 'إدارة الأكاديمية والدفعات - أكاديمية مكتب فني')
@section('page_title', 'نظام إدارة الأكاديمية والدفعات')

@section('sidebar')
    @include('Admin.academy.partials.sidebar')
@endsection

@section('content')
    <!-- Alerts & Toasts -->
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

    <div class="space-y-8">
        <!-- Header Banner -->
        <div class="bg-gradient-to-r from-gold-pale via-bg-card to-blue-pale border border-glass-border rounded-2xl p-6 md:p-8 shadow-lg flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
            <div>
                <h2 class="text-2xl md:text-3xl font-black text-text-primary mb-2 flex items-center gap-3">
                    <i class="fa-solid fa-graduation-cap text-[#4a662e]"></i>
                    منظومة الدفعات التدريبية والاشتراكات
                </h2>
                <p class="text-sm md:text-base text-text-secondary">
                    إدارة الأفواج التدريبية لكل كورس، ومتابعة روابط الدعوة، وسعة المقاعد، وتراخيص المحتوى.
                </p>
            </div>
            <div class="flex items-center gap-3">
                <span class="px-4 py-2 rounded-xl text-xs font-black uppercase tracking-wider {{ auth()->user()->isSupervisor() ? 'bg-purple-500/15 text-purple-700 border border-purple-500/30' : 'bg-blue-500/15 text-blue-700 border border-blue-500/30' }}">
                    <i class="fa-solid fa-shield-halved ml-1"></i>
                    {{ auth()->user()->isSupervisor() ? 'مشرف عام (Supervisor)' : 'مدير كورس معتمد' }}
                </span>
            </div>
        </div>

        <!-- Global Stats Cards -->
        <div class="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
            <!-- Total Rounds -->
            <div class="bg-bg-card border border-glass-border rounded-2xl p-5 shadow-sm hover:shadow-md transition">
                <div class="text-text-muted text-xs font-bold mb-1">إجمالي الدفعات</div>
                <div class="text-2xl md:text-3xl font-black text-text-primary">{{ $totalRounds }}</div>
                <div class="text-xs text-text-secondary mt-2 flex items-center gap-1">
                    <i class="fa-solid fa-layer-group text-[#4a662e]"></i> كل الأفواج
                </div>
            </div>

            <!-- Active Rounds -->
            <div class="bg-bg-card border border-glass-border rounded-2xl p-5 shadow-sm hover:shadow-md transition">
                <div class="text-text-muted text-xs font-bold mb-1">دفعات نشطة</div>
                <div class="text-2xl md:text-3xl font-black text-[#4a662e]">{{ $activeRoundsCount }}</div>
                <div class="text-xs text-emerald-700 mt-2 flex items-center gap-1">
                    <span class="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span> جارية الآن
                </div>
            </div>

            <!-- Draft Rounds -->
            <div class="bg-bg-card border border-glass-border rounded-2xl p-5 shadow-sm hover:shadow-md transition">
                <div class="text-text-muted text-xs font-bold mb-1">قيد الإعداد (مسودة)</div>
                <div class="text-2xl md:text-3xl font-black text-amber-600">{{ $draftRoundsCount }}</div>
                <div class="text-xs text-amber-600 mt-2 flex items-center gap-1">
                    <i class="fa-solid fa-pen-ruler"></i> حجز مسبق
                </div>
            </div>

            <!-- Closed Rounds -->
            <div class="bg-bg-card border border-glass-border rounded-2xl p-5 shadow-sm hover:shadow-md transition">
                <div class="text-text-muted text-xs font-bold mb-1">دفعات مكتملة</div>
                <div class="text-2xl md:text-3xl font-black text-slate-600">{{ $closedRoundsCount }}</div>
                <div class="text-xs text-slate-500 mt-2 flex items-center gap-1">
                    <i class="fa-solid fa-lock"></i> مغلقة
                </div>
            </div>

            <!-- Total Enrollments -->
            <div class="bg-bg-card border border-glass-border rounded-2xl p-5 shadow-sm hover:shadow-md transition">
                <div class="text-text-muted text-xs font-bold mb-1">الطلاب بالدفعات</div>
                <div class="text-2xl md:text-3xl font-black text-blue-700">{{ $totalEnrollmentsCount }}</div>
                <div class="text-xs text-blue-600 mt-2 flex items-center gap-1">
                    <i class="fa-solid fa-user-check"></i> متدربون مسجلون
                </div>
            </div>

            <!-- Capacity Rate -->
            <div class="bg-bg-card border border-glass-border rounded-2xl p-5 shadow-sm hover:shadow-md transition">
                <div class="text-text-muted text-xs font-bold mb-1">نسبة الإشغال</div>
                <div class="text-2xl md:text-3xl font-black text-purple-700">{{ $capacityRate }}%</div>
                <div class="text-xs text-purple-600 mt-2 flex items-center gap-1">
                    من {{ $totalCapacity }} مقعد
                </div>
            </div>
        </div>

        <!-- Courses & Rounds Section -->
        <div class="bg-bg-card border border-glass-border rounded-2xl p-6 md:p-8 shadow-lg">
            <div class="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
                <div>
                    <h3 class="text-xl md:text-2xl font-bold text-text-primary flex items-center gap-3">
                        <i class="fa-solid fa-book-bookmark text-[#4a662e]"></i>
                        الكورسات والأفواج التابعة
                    </h3>
                    <p class="text-sm text-text-secondary mt-1">اختر الكورس لإدارة دفعاته، وإنشاء روابط الدعوة، وتحديد متطلبات المشاريع.</p>
                </div>
            </div>

            <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                @forelse ($courses as $course)
                    <div class="bg-white/80 border border-glass-border rounded-2xl overflow-hidden hover:border-gold hover:-translate-y-1 transition-all duration-300 shadow-sm flex flex-col justify-between">
                        <div>
                            <div class="relative h-44 w-full bg-slate-100 overflow-hidden">
                                <img src="{{ asset($course->image_path ? 'storage/' . $course->image_path : 'images/default-course.jpg') }}" alt="{{ $course->title }}" class="w-full h-full object-cover">
                                <div class="absolute top-3 left-3 bg-bg-card/90 backdrop-blur-md px-3 py-1 rounded-full text-xs font-bold text-text-primary border border-glass-border">
                                    {{ $course->rounds_count }} دفعة مسجلة
                                </div>
                            </div>
                            <div class="p-5">
                                <h4 class="text-lg font-black text-text-primary mb-2 line-clamp-1">{{ $course->title }}</h4>
                                <p class="text-xs text-text-secondary leading-relaxed line-clamp-2 mb-4">{{ $course->description ?? 'لا يوجد وصف مضاف للكورس.' }}</p>

                                <div class="grid grid-cols-2 gap-2 text-xs py-3 border-y border-glass-border bg-slate-50/50 rounded-xl px-3 mb-4">
                                    <div class="flex items-center gap-2 text-text-secondary">
                                        <i class="fa-solid fa-circle-play text-[#4a662e]"></i>
                                        <span>نشط: <strong class="text-text-primary">{{ $course->active_rounds_count }}</strong></span>
                                    </div>
                                    <div class="flex items-center gap-2 text-text-secondary">
                                        <i class="fa-solid fa-folder-closed text-slate-500"></i>
                                        <span>إجمالي: <strong class="text-text-primary">{{ $course->rounds_count }}</strong></span>
                                    </div>
                                </div>
                            </div>
                        </div>

                        <div class="p-5 pt-0">
                            <a href="{{ route('admin.academy.courses.rounds', $course->uuid) }}" class="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-gold-light to-gold text-text-primary font-black text-sm flex items-center justify-center gap-2 hover:shadow-md transition">
                                <i class="fa-solid fa-gear"></i>
                                إدارة الدفعات والروابط
                            </a>
                        </div>
                    </div>
                @empty
                    <div class="col-span-full text-center py-12 text-text-secondary">
                        <i class="fa-solid fa-folder-open text-4xl mb-3 text-gold"></i>
                        <p class="font-bold">لا توجد كورسات متاحة تحت إدارتك حالياً.</p>
                    </div>
                @endforelse
            </div>
        </div>
    </div>
@endsection
