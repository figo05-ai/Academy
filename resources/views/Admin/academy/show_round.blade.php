@extends('layouts.app')
@section('title', 'مركز إدارة الدفعة #' . $round->round_number . ' — ' . $round->course->title)
@section('page_title', 'مركز إدارة الدفعة التدريبية')

@section('sidebar')
    @include('Admin.academy.partials.sidebar')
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

    <!-- Newly Created Link Banner -->
    @if (session('new_link_url'))
        <div class="mb-6 p-6 rounded-2xl bg-[#eff4f1] border border-[#d0ecde] shadow-sm" x-data="{ copied: false }">
            <div class="flex items-start justify-between gap-4">
                <div>
                    <h2 class="text-base font-bold text-[#154a30] flex items-center gap-2">
                        <i class="fa-solid fa-link"></i>
                        تم إنشاء رابط الدعوة بنجاح!
                    </h2>
                    <p class="text-xs text-[#52525b] mt-1">
                        شارك هذا الرابط مع الطلاب المسجلين بالدفعة.
                    </p>
                </div>
                <button @click="navigator.clipboard.writeText('{{ session('new_link_url') }}'); copied = true; setTimeout(() => copied = false, 3000)"
                        class="px-4 py-2 bg-[#154a30] text-white rounded-xl text-xs font-bold shadow-sm hover:bg-[#122a24] transition flex items-center gap-2">
                    <i class="fa-regular fa-copy"></i>
                    <span x-text="copied ? 'تم النسخ!' : 'نسخ الرابط'">نسخ الرابط</span>
                </button>
            </div>
            <div class="mt-3 p-3 bg-white rounded-xl border border-[#e2e8e5] font-mono text-xs text-[#183830] break-all select-all">
                {{ session('new_link_url') }}
            </div>
        </div>
    @endif

    <div class="space-y-8" x-data="{
        createLinkModalOpen: false,
        enrollStudentModalOpen: false,
        reopenModalOpen: false,
        cancelModalOpen: false,
        cancelTargetEnrollmentUuid: '',
        cancelStudentName: '',
        copiedIdx: null
    }">
        <!-- Breadcrumb & Top Bar -->
        <div class="bg-white border border-[#e2e8e5] rounded-2xl p-6 shadow-sm flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
            <div>
                <a href="{{ route('admin.academy.courses.rounds', $round->course->uuid) }}" class="text-xs font-bold text-[#52525b] hover:text-[#183830] transition inline-flex items-center gap-1.5 mb-2">
                    <i class="fa-solid fa-arrow-right"></i>
                    العودة لدفعات كورس: {{ $round->course->title }}
                </a>
                <h1 class="text-2xl md:text-3xl font-black text-[#183830] flex items-center gap-3">
                    <i class="fa-solid fa-chalkboard-user text-[#154a30]"></i>
                    الدفعة #{{ $round->round_number }}: {{ $round->title }}
                </h1>
            </div>
            <div class="flex items-center gap-3">
                <a href="{{ route('admin.academy.rounds.edit', $round->uuid) }}" class="px-4 py-2.5 rounded-xl border border-[#e2e8e5] bg-[#fcfdfc] text-[#183830] hover:bg-[#eff4f1] transition text-xs font-bold flex items-center gap-2 shadow-sm">
                    <i class="fa-solid fa-pen"></i>
                    تعديل بيانات الدفعة
                </a>
            </div>
        </div>

        <!-- Round Overview & Lifecycle Header Card -->
        <div class="bg-white border border-[#e2e8e5] rounded-2xl p-6 md:p-8 shadow-sm space-y-6">
            <div class="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-6 border-b border-[#e2e8e5] pb-6">
                <!-- Status & Capacity Meta -->
                <div class="space-y-3">
                    <div class="flex items-center gap-3 flex-wrap">
                        <!-- Status Badge -->
                        @if ($round->status === 'active')
                            <span class="px-3.5 py-1.5 rounded-full text-xs font-bold bg-emerald-50 text-emerald-800 border border-emerald-200 flex items-center gap-2">
                                <span class="w-2.5 h-2.5 rounded-full bg-emerald-600 animate-pulse"></span> نشطة ومتاحة للطلاب
                            </span>
                        @elseif ($round->status === 'draft')
                            <span class="px-3.5 py-1.5 rounded-full text-xs font-bold bg-amber-50 text-amber-800 border border-amber-200 flex items-center gap-2">
                                <i class="fa-solid fa-pen-ruler"></i> مسودة (قيد التجهيز)
                            </span>
                        @elseif ($round->status === 'closed')
                            <span class="px-3.5 py-1.5 rounded-full text-xs font-bold bg-slate-100 text-slate-700 border border-slate-200 flex items-center gap-2">
                                <i class="fa-solid fa-lock"></i> مغلقة ومكتملة المحاضرات
                            </span>
                        @elseif ($round->status === 'archived')
                            <span class="px-3.5 py-1.5 rounded-full text-xs font-bold bg-purple-50 text-purple-700 border border-purple-200 flex items-center gap-2">
                                <i class="fa-solid fa-box-archive"></i> مؤرشفة (موقوفة بالكامل)
                            </span>
                        @endif

                        <span class="text-xs text-[#52525b] font-bold">
                            نوع الدفعة: {{ $round->type === 'online' ? 'أونلاين تفاعلي مباشر' : 'مسجل ذاتي' }}
                        </span>
                    </div>

                    <!-- Datetimes row -->
                    <div class="flex flex-wrap items-center gap-y-2 gap-x-6 text-xs text-[#52525b]">
                        <div><i class="fa-regular fa-calendar-check text-[#154a30] ml-1"></i> تاريخ البداية: <strong class="text-[#183830]">{{ $round->start_date?->format('Y-m-d H:i') }}</strong></div>
                        <div><i class="fa-regular fa-calendar-xmark text-red-500 ml-1"></i> تاريخ النهاية: <strong class="text-[#183830]">{{ $round->end_date?->format('Y-m-d H:i') }}</strong></div>
                        @if ($round->grace_period_ends_at)
                            <div class="text-amber-800"><i class="fa-solid fa-hourglass-half ml-1"></i> نهاية فترة السماح: <strong class="text-[#183830]">{{ $round->grace_period_ends_at->format('Y-m-d H:i') }}</strong></div>
                        @endif
                    </div>
                </div>

                <!-- Lifecycle Action Toolbar -->
                <div class="flex items-center gap-3 flex-wrap">
                    @if ($round->isDraft())
                        <form action="{{ route('admin.academy.rounds.activate', $round->uuid) }}" method="POST" onsubmit="return confirm('هل تريد تفعيل الدفعة رسمياً؟ سيتمكن الطلاب المسجلون من الوصول للمحتوى فور تفعيلها.')">
                            @csrf
                            <button type="submit" class="px-5 py-2.5 rounded-xl bg-emerald-600 text-white font-bold text-xs shadow-sm hover:bg-emerald-700 transition flex items-center gap-2">
                                <i class="fa-solid fa-play"></i>
                                تفعيل الدفعة الآن
                            </button>
                        </form>
                    @elseif ($round->isActive())
                        <form action="{{ route('admin.academy.rounds.close', $round->uuid) }}" method="POST" onsubmit="return confirm('هل أنت متأكد من إغلاق الدفعة؟ سيتوقف انضمام الطلاب الجدد ويظل تسليم المشاريع متاحاً حتى نهاية فترة السماح.')">
                            @csrf
                            <button type="submit" class="px-5 py-2.5 rounded-xl bg-amber-600 text-white font-bold text-xs shadow-sm hover:bg-amber-700 transition flex items-center gap-2">
                                <i class="fa-solid fa-lock"></i>
                                إغلاق الدفعة
                            </button>
                        </form>
                    @elseif ($round->isClosed())
                        <button @click="reopenModalOpen = true" class="px-4 py-2.5 rounded-xl bg-[#154a30] text-white hover:bg-[#122a24] font-bold text-xs shadow-sm transition flex items-center gap-2">
                            <i class="fa-solid fa-door-open"></i>
                            إعادة فتح الدفعة وتمديدها
                        </button>

                        <form action="{{ route('admin.academy.rounds.archive', $round->uuid) }}" method="POST" onsubmit="return confirm('تنبيه: أرشفة الدفعة ستجعلها للقراءة والأرشفة فقط ولن يتمكن الطلاب من تقديم مشاريع جديدة. هل أنت متأكد؟')">
                            @csrf
                            <button type="submit" class="px-4 py-2.5 rounded-xl bg-purple-700 text-white font-bold text-xs shadow-sm hover:bg-purple-800 transition flex items-center gap-2">
                                <i class="fa-solid fa-box-archive"></i>
                                أرشفة الدفعة
                            </button>
                        </form>
                    @elseif ($round->isArchived())
                        <form action="{{ route('admin.academy.rounds.restore', $round->uuid) }}" method="POST" onsubmit="return confirm('هل تريد استعادة هذه الدفعة من الأرشيف؟ ستعود لحالة الدفعة المغلقة.')">
                            @csrf
                            <button type="submit" class="px-5 py-2.5 rounded-xl bg-slate-700 text-white font-bold text-xs shadow-sm hover:bg-slate-800 transition flex items-center gap-2">
                                <i class="fa-solid fa-trash-arrow-up"></i>
                                استعادة من الأرشيف
                            </button>
                        </form>
                    @endif
                </div>
            </div>

            <!-- Stats & Capacity Bar -->
            <div class="grid grid-cols-1 md:grid-cols-4 gap-4">
                <div class="p-4 rounded-xl bg-[#fcfdfc] border border-[#e2e8e5]">
                    <span class="text-xs text-[#52525b] font-bold block mb-1">الطلاب المسجلون</span>
                    <span class="text-2xl font-black text-[#183830]">{{ $round->enrolled_count }}</span>
                    <span class="text-xs text-[#52525b] block mt-1">طالب نشط بالدفعة</span>
                </div>

                <div class="p-4 rounded-xl bg-[#fcfdfc] border border-[#e2e8e5]">
                    <span class="text-xs text-[#52525b] font-bold block mb-1">السعة الإجمالية</span>
                    <span class="text-2xl font-black text-[#183830]">{{ $round->capacity }}</span>
                    <span class="text-xs text-[#52525b] block mt-1">مقعد متاح</span>
                </div>

                <div class="p-4 rounded-xl bg-[#fcfdfc] border border-[#e2e8e5]">
                    <span class="text-xs text-[#52525b] font-bold block mb-1">المقاعد المتبقية</span>
                    <span class="text-2xl font-black {{ $round->remainingCapacity() > 0 ? 'text-emerald-700' : 'text-red-600' }}">
                        {{ $round->remainingCapacity() }}
                    </span>
                    <span class="text-xs text-[#52525b] block mt-1">{{ $round->remainingCapacity() > 0 ? 'مقعد شاغر للتسجيل' : 'الدفعة ممتلئة بالكامل' }}</span>
                </div>

                <div class="p-4 rounded-xl bg-[#fcfdfc] border border-[#e2e8e5]">
                    <span class="text-xs text-[#52525b] font-bold block mb-1">مشروع التخرج</span>
                    <span class="text-lg font-black {{ $round->is_project_required ? 'text-[#154a30]' : 'text-[#52525b]' }}">
                        {{ $round->is_project_required ? 'إلزامي للشهادة' : 'غير مطلوب' }}
                    </span>
                    @if ($round->projectRequirement)
                        <span class="text-[11px] text-[#52525b] block mt-1">
                            {{ $round->projectRequirement->required_images_count }} صور إجبارية | {{ $round->projectRequirement->max_resubmissions }} إعادات
                        </span>
                    @endif
                </div>
            </div>
        </div>

        <!-- Section 1: Invitation Links -->
        <div class="bg-white border border-[#e2e8e5] rounded-2xl p-6 md:p-8 shadow-sm space-y-6">
            <div class="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                <div>
                    <h2 class="text-xl font-black text-[#183830] flex items-center gap-3">
                        <i class="fa-solid fa-link text-[#154a30]"></i>
                        روابط الدعوة والتسجيل بالدفعة
                    </h2>
                    <p class="text-xs text-[#52525b] mt-1">
                        روابط آمنة ذات حد أقصى للاستخدام وتاريخ انتهاء لانضمام الطلاب للدفعة.
                    </p>
                </div>
                <button @click="createLinkModalOpen = true" class="px-4 py-2.5 rounded-xl bg-[#154a30] text-white hover:bg-[#122a24] font-bold text-xs flex items-center gap-2 shadow-sm transition">
                    <i class="fa-solid fa-plus"></i>
                    إنشاء رابط دعوة جديد
                </button>
            </div>

            <div class="overflow-x-auto rounded-xl border border-[#e2e8e5] bg-white">
                <table class="w-full text-right text-xs">
                    <thead class="bg-[#eff4f1] text-[#183830] uppercase text-[11px] border-b border-[#e2e8e5]">
                        <tr>
                            <th class="py-3 px-4 font-bold">اسم / وصف الرابط</th>
                            <th class="py-3 px-4 font-bold">المشرف المنشئ</th>
                            <th class="py-3 px-4 font-bold">الاستخدامات / الحد الأقصى</th>
                            <th class="py-3 px-4 font-bold">تاريخ الانتهاء</th>
                            <th class="py-3 px-4 font-bold">الحالة</th>
                            <th class="py-3 px-4 font-bold text-center">الإجراءات</th>
                        </tr>
                    </thead>
                    <tbody class="divide-y divide-[#e2e8e5]">
                        @forelse ($invitationLinks as $idx => $link)
                            <tr class="hover:bg-[#fcfdfc] transition">
                                <td class="py-3 px-4 font-bold text-[#183830]">
                                    {{ $link->name ?? 'رابط دعوة بدون اسم' }}
                                </td>
                                <td class="py-3 px-4 text-[#52525b]">
                                    {{ $link->createdByAdmin?->name ?? 'إدارة الأكاديمية' }}
                                </td>
                                <td class="py-3 px-4">
                                    <span class="font-bold text-[#183830]">{{ $link->used_count }}</span> / {{ $link->max_uses }}
                                    <span class="text-[10px] text-[#52525b]">({{ $link->remainingUses() }} متبقٍ)</span>
                                </td>
                                <td class="py-3 px-4 text-[#52525b]">
                                    {{ $link->expires_at?->format('Y-m-d H:i') }}
                                    @if ($link->isExpired())
                                        <span class="text-red-500 font-bold block text-[10px]">منتهي</span>
                                    @endif
                                </td>
                                <td class="py-3 px-4">
                                    @if ($link->is_revoked)
                                        <span class="px-2 py-0.5 rounded text-[10px] font-bold bg-red-50 text-red-700 border border-red-200">ملغي نهائياً</span>
                                    @elseif ($link->is_suspended)
                                        <span class="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-50 text-amber-800 border border-amber-200">معلق مؤقتاً</span>
                                    @elseif ($link->isExpired())
                                        <span class="px-2 py-0.5 rounded text-[10px] font-bold bg-slate-100 text-slate-700 border border-slate-200">منتهي الصلاحية</span>
                                    @elseif ($link->isExhausted())
                                        <span class="px-2 py-0.5 rounded text-[10px] font-bold bg-slate-100 text-slate-700 border border-slate-200">مكتمل الاستخدام</span>
                                    @else
                                        <span class="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-50 text-emerald-800 border border-emerald-200">صالح ونشط</span>
                                    @endif
                                </td>
                                <td class="py-3 px-4 text-center">
                                    <div class="flex items-center justify-center gap-2">
                                        @if (! $link->is_revoked && ! $link->isExpired())
                                            @if ($link->is_suspended)
                                                <form action="{{ route('admin.academy.links.reactivate', $link->uuid) }}" method="POST">
                                                    @csrf
                                                    <button type="submit" class="px-2 py-1 rounded bg-emerald-50 text-emerald-700 hover:bg-emerald-100 font-bold text-[11px] transition">
                                                        إعادة تفعيل
                                                    </button>
                                                </form>
                                            @else
                                                <form action="{{ route('admin.academy.links.suspend', $link->uuid) }}" method="POST">
                                                    @csrf
                                                    <button type="submit" class="px-2 py-1 rounded bg-amber-50 text-amber-700 hover:bg-amber-100 font-bold text-[11px] transition">
                                                        تعليق
                                                    </button>
                                                </form>
                                            @endif

                                            <form action="{{ route('admin.academy.links.revoke', $link->uuid) }}" method="POST" onsubmit="return confirm('هل أنت متأكد من إلغاء هذا الرابط نهائياً؟ لن يتمكن أي طالب من استخدامه بعد ذلك.')">
                                                @csrf
                                                <button type="submit" class="px-2 py-1 rounded bg-red-50 text-red-700 hover:bg-red-100 font-bold text-[11px] transition">
                                                    إلغاء نهائي
                                                </button>
                                            </form>
                                        @else
                                            <span class="text-[#52525b] text-[11px]">-</span>
                                        @endif
                                    </div>
                                </td>
                            </tr>
                        @empty
                            <tr>
                                <td colspan="6" class="py-6 text-center text-[#52525b] font-bold">
                                    لم يتم إنشاء روابط دعوة لهذه الدفعة حتى الآن.
                                </td>
                            </tr>
                        @endforelse
                    </tbody>
                </table>
            </div>
        </div>

        <!-- Section 2: Enrolled Students -->
        <div class="bg-white border border-[#e2e8e5] rounded-2xl p-6 md:p-8 shadow-sm space-y-6">
            <div class="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                <div>
                    <h2 class="text-xl font-black text-[#183830] flex items-center gap-3">
                        <i class="fa-solid fa-user-graduate text-[#154a30]"></i>
                        الطلاب المقيدون بالدفعة ({{ $enrollments->count() }})
                    </h2>
                    <p class="text-xs text-[#52525b] mt-1">
                        سجل المتدربين المنضمين عبر روابط الدعوة أو المسجلين يدوياً من الإدارة.
                    </p>
                </div>
                <button @click="enrollStudentModalOpen = true" class="px-4 py-2.5 rounded-xl border border-[#e2e8e5] bg-[#fcfdfc] text-[#183830] hover:bg-[#eff4f1] transition text-xs font-bold flex items-center gap-2 shadow-sm">
                    <i class="fa-solid fa-user-plus text-[#154a30]"></i>
                    تسجيل طالب يدوياً
                </button>
            </div>

            <div class="overflow-x-auto rounded-xl border border-[#e2e8e5] bg-white">
                <table class="w-full text-right text-xs">
                    <thead class="bg-[#eff4f1] text-[#183830] uppercase text-[11px] border-b border-[#e2e8e5]">
                        <tr>
                            <th class="py-3 px-4 font-bold">اسم الطالب</th>
                            <th class="py-3 px-4 font-bold">البريد الإلكتروني</th>
                            <th class="py-3 px-4 font-bold">تاريخ التسجيل</th>
                            <th class="py-3 px-4 font-bold">طريقة الانضمام</th>
                            <th class="py-3 px-4 font-bold">حالة القيد</th>
                            <th class="py-3 px-4 font-bold text-center">الإجراءات</th>
                        </tr>
                    </thead>
                    <tbody class="divide-y divide-[#e2e8e5]">
                        @forelse ($enrollments as $enrollment)
                            <tr class="hover:bg-[#fcfdfc] transition">
                                <td class="py-3 px-4 font-bold text-[#183830]">
                                    {{ $enrollment->user->name }}
                                </td>
                                <td class="py-3 px-4 text-[#52525b]">
                                    {{ $enrollment->user->email }}
                                </td>
                                <td class="py-3 px-4 text-[#52525b]">
                                    {{ $enrollment->enrolled_at?->format('Y-m-d H:i') }}
                                </td>
                                <td class="py-3 px-4">
                                    @if ($enrollment->enrollment_type === 'link' || $enrollment->enrollment_type === 'invitation_link')
                                        <span class="text-[#154a30] font-semibold flex items-center gap-1">
                                            <i class="fa-solid fa-link text-[10px]"></i>
                                            رابط دعوة: {{ $enrollment->invitationLink?->name ?? 'رابط' }}
                                        </span>
                                    @else
                                        <span class="text-purple-700 font-semibold flex items-center gap-1">
                                            <i class="fa-solid fa-user-shield text-[10px]"></i>
                                            إداري ({{ $enrollment->enrolledByAdmin?->name ?? 'مشرف' }})
                                        </span>
                                    @endif
                                </td>
                                <td class="py-3 px-4">
                                    @if ($enrollment->status === 'active')
                                        <span class="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-50 text-emerald-800 border border-emerald-200">
                                            نشط
                                        </span>
                                    @elseif ($enrollment->status === 'cancelled')
                                        <span class="px-2 py-0.5 rounded text-[10px] font-bold bg-red-50 text-red-700 border border-red-200" title="{{ $enrollment->cancellation_reason }}">
                                            ملغي
                                        </span>
                                    @endif
                                </td>
                                <td class="py-3 px-4 text-center">
                                    <div class="flex items-center justify-center gap-2">
                                        @if ($enrollment->status === 'active')
                                            <button @click="cancelTargetEnrollmentUuid = '{{ $enrollment->uuid }}'; cancelStudentName = '{{ $enrollment->user->name }}'; cancelModalOpen = true"
                                                    class="px-2.5 py-1 rounded-lg bg-red-50 text-red-700 hover:bg-red-100 font-bold text-[11px] transition">
                                                إلغاء الاشتراك
                                            </button>
                                        @elseif ($enrollment->status === 'cancelled')
                                            <form action="{{ route('admin.academy.enrollments.reactivate', $enrollment->uuid) }}" method="POST" onsubmit="return confirm('هل تريد إعادة تفعيل اشتراك هذا الطالب بالدفعة؟')">
                                                @csrf
                                                <button type="submit" class="px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-700 hover:bg-emerald-100 font-bold text-[11px] transition">
                                                    إعادة تفعيل
                                                </button>
                                            </form>
                                        @endif
                                    </div>
                                </td>
                            </tr>
                        @empty
                            <tr>
                                <td colspan="6" class="py-6 text-center text-[#52525b] font-bold">
                                    لا يوجد طلاب مسجلون في هذه الدفعة حتى الآن.
                                </td>
                            </tr>
                        @endforelse
                    </tbody>
                </table>
            </div>
        </div>

        <!-- Modal 1: Create Invitation Link -->
        <div x-show="createLinkModalOpen" x-transition.opacity class="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4" style="display: none;">
            <div @click.away="createLinkModalOpen = false" class="bg-white border border-[#e2e8e5] rounded-2xl p-6 md:p-8 max-w-lg w-full shadow-2xl space-y-6">
                <div class="flex justify-between items-center border-b border-[#e2e8e5] pb-4">
                    <h3 class="text-lg font-bold text-[#183830] flex items-center gap-2">
                        <i class="fa-solid fa-link text-[#154a30]"></i>
                        إنشاء رابط دعوة جديد للدفعة
                    </h3>
                    <button @click="createLinkModalOpen = false" class="text-[#52525b] hover:text-[#183830]">
                        <i class="fa-solid fa-times text-lg"></i>
                    </button>
                </div>

                <form action="{{ route('admin.academy.links.store', $round->uuid) }}" method="POST" class="space-y-4">
                    @csrf
                    <div>
                        <label class="block text-xs font-bold text-[#183830] mb-1">اسم / وصف الرابط (اختياري)</label>
                        <input type="text" name="name" value="{{ old('name') }}" placeholder="مثال: رابط طلاب الفيسبوك / عرض الدفعة الأولى" class="w-full px-3 py-2 bg-white border border-[#e2e8e5] rounded-xl text-xs text-[#183830] focus:border-[#154a30]">
                    </div>

                    <div>
                        <label class="block text-xs font-bold text-[#183830] mb-1">الحد الأقصى لمرات الاستخدام <span class="text-red-500">*</span></label>
                        <input type="number" name="max_uses" value="{{ old('max_uses', min(20, max(1, $round->remainingCapacity()))) }}" min="1" max="1000" required class="w-full px-3 py-2 bg-white border border-[#e2e8e5] rounded-xl text-xs text-[#183830] focus:border-[#154a30] font-bold">
                        <span class="text-[10px] text-[#52525b]">المقاعد المتبقية بالدفعة حالياً: {{ $round->remainingCapacity() }}</span>
                    </div>

                    <div>
                        <label class="block text-xs font-bold text-[#183830] mb-1">تاريخ ووقت انتهاء الرابط <span class="text-red-500">*</span></label>
                        <input type="datetime-local" name="expires_at" value="{{ old('expires_at', now()->addDays(7)->setTime(23, 59)->format('Y-m-d\TH:i')) }}" required class="w-full px-3 py-2 bg-white border border-[#e2e8e5] rounded-xl text-xs text-[#183830] focus:border-[#154a30] font-bold">
                    </div>

                    <div class="flex items-center justify-end gap-3 pt-4 border-t border-[#e2e8e5]">
                        <button type="button" @click="createLinkModalOpen = false" class="px-4 py-2 rounded-xl border border-[#e2e8e5] text-[#52525b] hover:bg-[#eff4f1] text-xs font-bold">
                            إلغاء
                        </button>
                        <button type="submit" class="px-5 py-2 rounded-xl bg-[#154a30] text-white hover:bg-[#122a24] text-xs font-bold shadow-sm">
                            توليد الرابط الآن
                        </button>
                    </div>
                </form>
            </div>
        </div>

        <!-- Modal 2: Reopen Round -->
        <div x-show="reopenModalOpen" x-transition.opacity class="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4" style="display: none;">
            <div @click.away="reopenModalOpen = false" class="bg-white border border-[#e2e8e5] rounded-2xl p-6 md:p-8 max-w-lg w-full shadow-2xl space-y-6">
                <div class="flex justify-between items-center border-b border-[#e2e8e5] pb-4">
                    <h3 class="text-lg font-bold text-[#183830] flex items-center gap-2">
                        <i class="fa-solid fa-door-open text-[#154a30]"></i>
                        إعادة فتح وتمديد الدفعة
                    </h3>
                    <button @click="reopenModalOpen = false" class="text-[#52525b] hover:text-[#183830]">
                        <i class="fa-solid fa-times text-lg"></i>
                    </button>
                </div>

                <form action="{{ route('admin.academy.rounds.reopen', $round->uuid) }}" method="POST" class="space-y-4">
                    @csrf
                    <div>
                        <label class="block text-xs font-bold text-[#183830] mb-1">تاريخ ووقت النهاية الجديد <span class="text-red-500">*</span></label>
                        <input type="datetime-local" name="new_end_date" value="{{ old('new_end_date', now()->addDays(14)->setTime(23, 59)->format('Y-m-d\TH:i')) }}" required class="w-full px-3 py-2 bg-white border border-[#e2e8e5] rounded-xl text-xs text-[#183830] focus:border-[#154a30] font-bold">
                    </div>

                    <div>
                        <label class="block text-xs font-bold text-[#183830] mb-1">نهاية فترة السماح لتسليم المشاريع (اختياري)</label>
                        <input type="datetime-local" name="new_grace_period_ends_at" value="{{ old('new_grace_period_ends_at', now()->addDays(21)->setTime(23, 59)->format('Y-m-d\TH:i')) }}" class="w-full px-3 py-2 bg-white border border-[#e2e8e5] rounded-xl text-xs text-[#183830] focus:border-[#154a30] font-bold">
                    </div>

                    <div class="flex items-center justify-end gap-3 pt-4 border-t border-[#e2e8e5]">
                        <button type="button" @click="reopenModalOpen = false" class="px-4 py-2 rounded-xl border border-[#e2e8e5] text-[#52525b] hover:bg-[#eff4f1] text-xs font-bold">
                            إلغاء
                        </button>
                        <button type="submit" class="px-5 py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold shadow-sm hover:bg-emerald-700">
                            تأكيد إعادة الفتح والتمديد
                        </button>
                    </div>
                </form>
            </div>
        </div>

        <!-- Modal 3: Manual Enroll Student -->
        <div x-show="enrollStudentModalOpen" x-transition.opacity class="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4" style="display: none;">
            <div @click.away="enrollStudentModalOpen = false" class="bg-white border border-[#e2e8e5] rounded-2xl p-6 md:p-8 max-w-lg w-full shadow-2xl space-y-6">
                <div class="flex justify-between items-center border-b border-[#e2e8e5] pb-4">
                    <h3 class="text-lg font-bold text-[#183830] flex items-center gap-2">
                        <i class="fa-solid fa-user-plus text-[#154a30]"></i>
                        تسجيل طالب يدوياً في الدفعة
                    </h3>
                    <button @click="enrollStudentModalOpen = false" class="text-[#52525b] hover:text-[#183830]">
                        <i class="fa-solid fa-times text-lg"></i>
                    </button>
                </div>

                @if ($availableStudents->isEmpty())
                    <p class="text-sm text-[#52525b] py-4 text-center">
                        لا يوجد طلاب مسجلون في المنصة غير مقيدين بالفعل في هذه الدفعة.
                    </p>
                @else
                    <form action="{{ route('admin.academy.enrollments.store', $round->uuid) }}" method="POST" class="space-y-4">
                        @csrf
                        <div>
                            <label class="block text-xs font-bold text-[#183830] mb-1">اختر الطالب المسجل <span class="text-red-500">*</span></label>
                            <select name="user_uuid" required class="w-full px-3 py-2 bg-white border border-[#e2e8e5] rounded-xl text-xs text-[#183830] focus:border-[#154a30]">
                                <option value="">-- اختر طالباً من القائمة --</option>
                                @foreach ($availableStudents as $student)
                                    <option value="{{ $student->uuid }}">{{ $student->name }} ({{ $student->email }})</option>
                                @endforeach
                            </select>
                        </div>

                        <div>
                            <label class="block text-xs font-bold text-[#183830] mb-1">ملاحظات الإدارة (اختياري)</label>
                            <textarea name="notes" rows="2" placeholder="مثال: تسجيل بتسوية مالية خاصة أو تحويل من فوج سابق..." class="w-full px-3 py-2 bg-white border border-[#e2e8e5] rounded-xl text-xs text-[#183830] focus:border-[#154a30]"></textarea>
                        </div>

                        <div class="flex items-center justify-end gap-3 pt-4 border-t border-[#e2e8e5]">
                            <button type="button" @click="enrollStudentModalOpen = false" class="px-4 py-2 rounded-xl border border-[#e2e8e5] text-[#52525b] hover:bg-[#eff4f1] text-xs font-bold">
                                إلغاء
                            </button>
                            <button type="submit" class="px-5 py-2 rounded-xl bg-[#154a30] text-white hover:bg-[#122a24] text-xs font-bold shadow-sm">
                                تسجيل الطالب الآن
                            </button>
                        </div>
                    </form>
                @endif
            </div>
        </div>

        <!-- Modal 4: Cancel Student Enrollment -->
        <div x-show="cancelModalOpen" x-transition.opacity class="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4" style="display: none;">
            <div @click.away="cancelModalOpen = false" class="bg-white border border-[#e2e8e5] rounded-2xl p-6 md:p-8 max-w-lg w-full shadow-2xl space-y-6">
                <div class="flex justify-between items-center border-b border-[#e2e8e5] pb-4">
                    <h3 class="text-lg font-bold text-red-700 flex items-center gap-2">
                        <i class="fa-solid fa-user-xmark"></i>
                        إلغاء اشتراك طالب في الدفعة
                    </h3>
                    <button @click="cancelModalOpen = false" class="text-[#52525b] hover:text-[#183830]">
                        <i class="fa-solid fa-times text-lg"></i>
                    </button>
                </div>

                <form :action="'{{ url('/admin/academy/enrollments') }}/' + cancelTargetEnrollmentUuid + '/cancel'" method="POST" class="space-y-4">
                    @csrf
                    <p class="text-xs text-[#52525b]">
                        أنت على وشك إلغاء اشتراك الطالب: <strong class="text-[#183830]" x-text="cancelStudentName"></strong>.
                        سيتم حجب الوصول إلى محتوى الدفعة وتحرير مقعد إضافي.
                    </p>

                    <div>
                        <label class="block text-xs font-bold text-[#183830] mb-1">سبب الإلغاء <span class="text-red-500">*</span></label>
                        <textarea name="reason" rows="3" required placeholder="يرجى توضيح سبب إلغاء القيد للتوثيق الإداري..." class="w-full px-3 py-2 bg-white border border-[#e2e8e5] rounded-xl text-xs text-[#183830] focus:border-red-400"></textarea>
                    </div>

                    <div class="flex items-center justify-end gap-3 pt-4 border-t border-[#e2e8e5]">
                        <button type="button" @click="cancelModalOpen = false" class="px-4 py-2 rounded-xl border border-[#e2e8e5] text-[#52525b] hover:bg-[#eff4f1] text-xs font-bold">
                            رجوع
                        </button>
                        <button type="submit" class="px-5 py-2 rounded-xl bg-red-600 text-white text-xs font-bold shadow-sm hover:bg-red-700">
                            تأكيد إلغاء القيد
                        </button>
                    </div>
                </form>
            </div>
        </div>
    </div>
@endsection
