@extends('layouts.app')
@section('title', 'إدارة دفعات ' . $course->title . ' — المكتب الفني لأعمال اللاندسكيب')
@section('page_title', 'دفعات: ' . $course->title)

@section('sidebar')
    @include('Admin.academy.partials.sidebar')
@endsection

@section('content')
    <!-- Alerts -->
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

    <div class="space-y-8" x-data="{ assignAdminModalOpen: false }">
        <!-- Navigation & Header -->
        <div class="bg-white border border-[#e2e8e5] rounded-2xl p-6 md:p-8 shadow-sm flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
            <div>
                <a href="{{ route('admin.academy.index') }}" class="text-xs font-bold text-[#52525b] hover:text-[#183830] transition inline-flex items-center gap-1.5 mb-2">
                    <i class="fa-solid fa-arrow-right"></i>
                    العودة لجميع الكورسات
                </a>
                <h1 class="text-2xl md:text-3xl font-black text-[#183830] flex items-center gap-3">
                    <i class="fa-solid fa-layer-group text-[#154a30]"></i>
                    {{ $course->title }}
                </h1>
            </div>
            <div class="flex items-center gap-3 flex-wrap">
                @if (auth()->user()->isSupervisor())
                    <button @click="assignAdminModalOpen = true" class="px-4 py-2.5 rounded-xl border border-[#e2e8e5] bg-[#fcfdfc] text-[#183830] hover:bg-[#eff4f1] transition text-xs font-bold flex items-center gap-2 shadow-sm">
                        <i class="fa-solid fa-user-shield text-purple-600"></i>
                        مديرو الكورس ({{ $assignedAdmins->count() }})
                    </button>
                @endif
                <a href="{{ route('admin.academy.rounds.create', $course->uuid) }}" class="px-5 py-2.5 rounded-xl bg-[#154a30] text-white hover:bg-[#122a24] font-black text-xs flex items-center gap-2 shadow-sm transition">
                    <i class="fa-solid fa-plus"></i>
                    إنشاء دفعة جديدة
                </a>
            </div>
        </div>

        <!-- Filter Tabs -->
        <div class="flex items-center gap-2 border-b border-[#e2e8e5] pb-3 overflow-x-auto">
            @php
                $tabs = [
                    'all' => 'جميع الدفعات',
                    'active' => 'النشطة',
                    'draft' => 'المسودة (قيد الإعداد)',
                    'closed' => 'المغلقة',
                    'archived' => 'المؤرشفة',
                ];
            @endphp
            @foreach ($tabs as $key => $label)
                <a href="{{ route('admin.academy.courses.rounds', ['course' => $course->uuid, 'status' => $key]) }}"
                   class="px-4 py-2 rounded-xl text-xs font-bold transition whitespace-nowrap {{ $statusFilter === $key ? 'bg-[#154a30] text-white' : 'bg-[#eff4f1] text-[#52525b] hover:text-[#183830]' }}">
                    {{ $label }}
                </a>
            @endforeach
        </div>

        <!-- Rounds List -->
        <div class="space-y-4">
            @forelse ($rounds as $round)
                <div class="bg-white border border-[#e2e8e5] rounded-2xl p-6 shadow-sm hover:shadow-md transition">
                    <div class="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-6">
                        <!-- Round Info -->
                        <div class="space-y-2 flex-1">
                            <div class="flex items-center gap-3 flex-wrap">
                                <span class="px-2.5 py-1 rounded-lg bg-[#eff4f1] text-[#183830] font-black text-xs border border-[#e2e8e5]">
                                    الدفعة #{{ $round->round_number }}
                                </span>
                                <h3 class="text-xl font-bold text-[#183830]">{{ $round->title }}</h3>
                                
                                <!-- Status Badge -->
                                @if ($round->status === 'active')
                                    <span class="px-3 py-1 rounded-full text-xs font-bold bg-emerald-50 text-emerald-800 border border-emerald-200 flex items-center gap-1.5">
                                        <span class="w-2 h-2 rounded-full bg-emerald-600 animate-pulse"></span> نشطة
                                    </span>
                                @elseif ($round->status === 'draft')
                                    <span class="px-3 py-1 rounded-full text-xs font-bold bg-amber-50 text-amber-800 border border-amber-200">
                                        مسودة (قيد الإعداد)
                                    </span>
                                @elseif ($round->status === 'closed')
                                    <span class="px-3 py-1 rounded-full text-xs font-bold bg-slate-100 text-slate-700 border border-slate-200">
                                        مغلقة
                                    </span>
                                @elseif ($round->status === 'archived')
                                    <span class="px-3 py-1 rounded-full text-xs font-bold bg-purple-50 text-purple-700 border border-purple-200">
                                        مؤرشفة
                                    </span>
                                @endif

                                <span class="px-2.5 py-0.5 rounded text-xs font-semibold bg-[#eff4f1] text-[#154a30] border border-[#d0ecde]">
                                    {{ $round->type === 'online' ? 'مباشر (أونلاين)' : 'مسجل بالكامل' }}
                                </span>
                            </div>

                            <!-- Dates & Capacity Metadata -->
                            <div class="flex flex-wrap items-center gap-y-2 gap-x-6 text-xs text-[#52525b] pt-1">
                                <div>
                                    <i class="fa-regular fa-calendar-check text-[#154a30] ml-1"></i>
                                    البداية: <strong class="text-[#183830]">{{ $round->start_date?->format('Y-m-d H:i') }}</strong>
                                </div>
                                <div>
                                    <i class="fa-regular fa-calendar-xmark text-red-500 ml-1"></i>
                                    النهاية: <strong class="text-[#183830]">{{ $round->end_date?->format('Y-m-d H:i') }}</strong>
                                </div>
                                @if ($round->grace_period_ends_at)
                                    <div class="text-amber-800">
                                        <i class="fa-solid fa-hourglass-half ml-1"></i>
                                        فترة السماح: <strong>{{ $round->grace_period_ends_at->format('Y-m-d H:i') }}</strong>
                                    </div>
                                @endif
                                <div>
                                    <i class="fa-solid fa-diagram-project text-[#154a30] ml-1"></i>
                                    مشروع التخرج: <strong class="text-[#183830]">{{ $round->is_project_required ? 'إلزامي للشهادة' : 'غير مطلوب' }}</strong>
                                </div>
                            </div>
                        </div>

                        <!-- Capacity & Actions -->
                        <div class="flex flex-col sm:flex-row items-stretch sm:items-center gap-4 w-full lg:w-auto">
                            <!-- Capacity Indicator -->
                            <div class="bg-[#fcfdfc] border border-[#e2e8e5] rounded-xl p-3 min-w-[180px] text-center">
                                <div class="text-xs text-[#52525b] mb-1 font-semibold">المقاعد المسجلة</div>
                                <div class="text-lg font-black text-[#183830]">
                                    {{ $round->active_enrollments_count }} / {{ $round->capacity }}
                                </div>
                                <div class="w-full bg-[#e2e8e5] h-1.5 rounded-full mt-2 overflow-hidden">
                                    @php
                                        $percent = $round->capacity > 0 ? min(100, round(($round->active_enrollments_count / $round->capacity) * 100)) : 0;
                                    @endphp
                                    <div class="bg-[#154a30] h-full rounded-full" style="width: {{ $percent }}%"></div>
                                </div>
                            </div>

                            <!-- Manage Button -->
                            <a href="{{ route('admin.academy.rounds.show', $round->uuid) }}" class="px-5 py-2.5 rounded-xl bg-[#154a30] text-white hover:bg-[#122a24] font-bold text-xs flex items-center justify-center gap-2 shadow-sm transition">
                                <i class="fa-solid fa-sliders"></i>
                                مركز إدارة الدفعة
                            </a>
                        </div>
                    </div>
                </div>
            @empty
                <div class="bg-white border border-[#e2e8e5] rounded-2xl p-12 text-center text-[#52525b] shadow-sm">
                    <i class="fa-solid fa-layer-group text-4xl mb-3 text-slate-300"></i>
                    <p class="font-bold text-lg mb-2 text-[#183830]">لا توجد دفعات مطابقة لهذا التصنيف.</p>
                    <p class="text-sm mb-6 text-[#52525b]">يمكنك إنشاء أول دفعة تدريبية لهذا الكورس الآن.</p>
                    <a href="{{ route('admin.academy.rounds.create', $course->uuid) }}" class="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-[#154a30] text-white hover:bg-[#122a24] font-bold text-xs shadow-sm transition">
                        <i class="fa-solid fa-plus"></i> إنشاء دفعة جديدة
                    </a>
                </div>
            @endforelse
        </div>

        <!-- Course Admins Modal (Supervisor Only) -->
        @if (auth()->user()->isSupervisor())
            <div x-show="assignAdminModalOpen" x-transition.opacity class="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4" style="display: none;">
                <div @click.away="assignAdminModalOpen = false" class="bg-white border border-[#e2e8e5] rounded-2xl p-6 md:p-8 max-w-lg w-full shadow-2xl space-y-6">
                    <div class="flex justify-between items-center border-b border-[#e2e8e5] pb-4">
                        <h3 class="text-lg font-bold text-[#183830] flex items-center gap-2">
                            <i class="fa-solid fa-user-shield text-[#154a30]"></i>
                            مديرو الكورس المسندون
                        </h3>
                        <button @click="assignAdminModalOpen = false" class="text-[#52525b] hover:text-[#183830]">
                            <i class="fa-solid fa-times text-lg"></i>
                        </button>
                    </div>

                    <!-- Assigned Admins List -->
                    <div class="space-y-3">
                        <h4 class="text-xs font-bold text-[#52525b] uppercase">المديرون الحاليون:</h4>
                        @forelse ($assignedAdmins as $admin)
                            <div class="flex items-center justify-between p-3 rounded-xl bg-[#fcfdfc] border border-[#e2e8e5]">
                                <div>
                                    <p class="text-sm font-bold text-[#183830]">{{ $admin->name }}</p>
                                    <p class="text-xs text-[#52525b]">{{ $admin->email }}</p>
                                </div>
                                <form action="{{ route('admin.academy.courses.admins.remove', ['course' => $course->uuid, 'admin' => $admin->uuid]) }}" method="POST" onsubmit="return confirm('هل أنت متأكد من إلغاء إسناد هذا المدير؟')">
                                    @csrf
                                    @method('DELETE')
                                    <button type="submit" class="text-red-600 hover:text-red-800 text-xs font-bold px-2.5 py-1 rounded-lg bg-red-50 hover:bg-red-100 transition">
                                        إزالة
                                    </button>
                                </form>
                            </div>
                        @empty
                            <p class="text-xs text-[#52525b] py-2">لا يوجد مديرون مسندون حالياً (يشرف عليه المشرف العام تلقائياً).</p>
                        @endforelse
                    </div>

                    <!-- Assign New Admin Form -->
                    @if ($availableAdmins->isNotEmpty())
                        <form action="{{ route('admin.academy.courses.admins.assign', $course->uuid) }}" method="POST" class="border-t border-[#e2e8e5] pt-4 space-y-3">
                            @csrf
                            <label class="block text-xs font-bold text-[#183830]">إسناد مشرف جديد للكورس:</label>
                            <div class="flex gap-2">
                                <select name="admin_uuid" required class="flex-1 px-3 py-2 bg-white border border-[#e2e8e5] rounded-xl text-xs text-[#183830] focus:border-[#154a30]">
                                    <option value="">-- اختر مشرفاً من القائمة --</option>
                                    @foreach ($availableAdmins as $availableAdmin)
                                        <option value="{{ $availableAdmin->uuid }}">{{ $availableAdmin->name }} ({{ $availableAdmin->email }})</option>
                                    @endforeach
                                </select>
                                <button type="submit" class="px-4 py-2 bg-[#154a30] text-white hover:bg-[#122a24] font-bold text-xs rounded-xl shadow-sm transition">
                                    إسناد
                                </button>
                            </div>
                        </form>
                    @endif
                </div>
            </div>
        @endif
    </div>
@endsection
