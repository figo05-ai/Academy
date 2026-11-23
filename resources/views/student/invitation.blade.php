@extends('layouts.app')
@section('title', 'دعوة انضمام للدفعة التدريبية — المكتب الفني لأعمال اللاندسكيب')
@section('page_title', 'دعوة انضمام للدفعة التدريبية')

@section('content')
    <div class="max-w-2xl mx-auto py-8 px-4">
        @if ($error || (! $info || ! $info['valid']))
            <!-- Error / Invalid Link State -->
            <div class="bg-white border border-[#e2e8e5] rounded-3xl p-8 md:p-10 shadow-sm text-center space-y-6">
                <div class="w-20 h-20 mx-auto rounded-2xl bg-red-50 text-red-600 flex items-center justify-center text-3xl border border-red-200">
                    <i class="fa-solid fa-link-slash"></i>
                </div>

                <div>
                    <h2 class="text-2xl font-black text-[#183830] mb-2">رابط الدعوة غير متاح</h2>
                    <p class="text-sm text-[#52525b] leading-relaxed">
                        @if ($info && $info['is_expired'])
                            انتهت صلاحية رابط الدعوة هذا ولم يعد صالحاً للتسجيل.
                        @elseif ($info && $info['is_revoked'])
                            تم إلغاء رابط الدعوة هذا نهائياً من قِبل إدارة الأكاديمية.
                        @elseif ($info && $info['is_suspended'])
                            رابط الدعوة هذا معلق مؤقتاً من قِبل إدارة الأكاديمية.
                        @elseif ($info && $info['is_round_full'])
                            عذراً، اكتملت السعة القصوى للمقاعد المتاحة في هذه الدفعة التدريبية.
                        @else
                            {{ $error ?? 'رابط الدعوة غير صحيح أو لم يعد متوفراً في النظام.' }}
                        @endif
                    </p>
                </div>

                <div class="pt-4 border-t border-[#e2e8e5] flex flex-col sm:flex-row items-center justify-center gap-3">
                    <a href="/" class="w-full sm:w-auto px-6 py-2.5 rounded-xl border border-[#e2e8e5] text-[#52525b] hover:text-[#183830] hover:bg-[#eff4f1] font-bold text-xs transition">
                        العودة للرئيسية
                    </a>
                    <a href="https://wa.me/201229004186" target="_blank" class="w-full sm:w-auto px-6 py-2.5 rounded-xl bg-emerald-600 text-white font-bold text-xs shadow-sm hover:bg-emerald-700 transition flex items-center justify-center gap-2">
                        <i class="fab fa-whatsapp text-sm"></i>
                        تواصل مع فريق الدعم
                    </a>
                </div>
            </div>

        @elseif ($info['student']['is_enrolled'])
            <!-- Already Enrolled State -->
            <div class="bg-white border border-[#e2e8e5] rounded-3xl p-8 md:p-10 shadow-sm text-center space-y-6">
                <div class="w-20 h-20 mx-auto rounded-2xl bg-[#eff4f1] text-[#154a30] flex items-center justify-center text-3xl border border-[#d0ecde]">
                    <i class="fa-solid fa-circle-check"></i>
                </div>

                <div>
                    <h2 class="text-2xl font-black text-[#183830] mb-2">أنت مسجل بالفعل في هذه الدفعة!</h2>
                    <p class="text-sm text-[#52525b] leading-relaxed">
                        لقد تم تسجيلك مسبقاً في: <strong class="text-[#183830]">{{ $info['course']['title'] }}</strong> - {{ $info['round']['title'] }}.
                    </p>
                </div>

                <div class="pt-4 border-t border-[#e2e8e5] flex items-center justify-center">
                    <a href="{{ route('user.dashboard') }}" class="px-8 py-3.5 rounded-xl bg-[#154a30] text-white hover:bg-[#122a24] font-black text-sm shadow-sm transition flex items-center gap-2">
                        <i class="fa-solid fa-chart-line"></i>
                        الانتقال إلى لوحة المتابعة الأكاديمية
                    </a>
                </div>
            </div>

        @else
            <!-- Valid Invitation & Enrollment Form -->
            <div class="bg-white border border-[#e2e8e5] rounded-3xl p-6 md:p-10 shadow-sm space-y-8">
                <!-- Course & Round Header -->
                <div class="text-center space-y-3 pb-6 border-b border-[#e2e8e5]">
                    <div class="inline-flex items-center gap-2 px-3.5 py-1 rounded-full text-xs font-bold bg-[#eff4f1] text-[#183830] border border-[#e2e8e5]">
                        <span class="w-2 h-2 rounded-full bg-[#154a30]"></span>
                        المكتب الفني لأعمال اللاندسكيب • دعوة رسمية معتمدة
                    </div>
                    <h1 class="text-2xl md:text-3xl font-black text-[#183830]">
                        {{ $info['course']['title'] }}
                    </h1>
                    <p class="text-xs text-[#52525b]">
                        {{ $info['round']['title'] }} (الدفعة #{{ $info['round']['round_number'] }})
                    </p>
                    @if (!empty($info['link_name']))
                        <div class="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-[#eff4f1] text-[#183830] border border-[#d0ecde]">
                            <i class="fa-solid fa-tag text-[10px] text-[#154a30]"></i>
                            <span>{{ $info['link_name'] }}</span>
                        </div>
                    @endif
                </div>

                <!-- Draft / Closed Notice (Corrected Wording) -->
                @if ($info['round']['status_notice'])
                    <div class="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-amber-900 text-xs leading-relaxed flex items-start gap-3">
                        <i class="fa-solid fa-circle-info text-amber-600 text-base mt-0.5 shrink-0"></i>
                        <div>
                            <strong class="block font-bold mb-0.5 text-amber-800">تنبيه هام حول موعد التفعيل:</strong>
                            {{ $info['round']['status_notice'] }}
                            <div class="mt-1 text-amber-700">
                                يمكنك تأكيد مقعدك الآن، وسيتاح محتوى الدروس فور اعتماد التفعيل الإداري من قبل الأكاديمية.
                            </div>
                        </div>
                    </div>
                @endif

                <!-- Round Highlights Grid -->
                <div class="grid grid-cols-2 gap-3 text-xs">
                    <div class="p-4 rounded-2xl bg-[#fcfdfc] border border-[#e2e8e5]">
                        <span class="text-[#52525b] block text-[11px] mb-1">نوع التدريب</span>
                        <span class="font-black text-[#183830] flex items-center gap-1.5">
                            <i class="fa-solid fa-video text-[#154a30]"></i>
                            {{ $info['round']['type'] === 'online' ? 'أونلاين تفاعلي' : 'مسجل بالكامل' }}
                        </span>
                    </div>

                    <div class="p-4 rounded-2xl bg-[#fcfdfc] border border-[#e2e8e5]">
                        <span class="text-[#52525b] block text-[11px] mb-1">المقاعد الشاغرة</span>
                        <span class="font-black text-emerald-700 flex items-center gap-1.5">
                            <i class="fa-solid fa-chair text-emerald-600"></i>
                            {{ $info['round']['remaining_seats'] }} مقعد متاح
                        </span>
                    </div>

                    <div class="p-4 rounded-2xl bg-[#fcfdfc] border border-[#e2e8e5]">
                        <span class="text-[#52525b] block text-[11px] mb-1">تاريخ البدء</span>
                        <span class="font-black text-[#183830]">
                            {{ \Carbon\Carbon::parse($info['round']['start_date'])->format('Y-m-d H:i') }}
                        </span>
                    </div>

                    <div class="p-4 rounded-2xl bg-[#fcfdfc] border border-[#e2e8e5]">
                        <span class="text-[#52525b] block text-[11px] mb-1">تاريخ الختام</span>
                        <span class="font-black text-[#183830]">
                            {{ \Carbon\Carbon::parse($info['round']['end_date'])->format('Y-m-d H:i') }}
                        </span>
                    </div>
                </div>

                <!-- Registration / Enrollment CTA -->
                @if (auth()->check())
                    <form action="{{ route('invitations.web.enroll', $token) }}" method="POST" class="pt-4 border-t border-[#e2e8e5]">
                        @csrf
                        <div class="mb-4 p-3.5 rounded-xl bg-[#eff4f1] border border-[#d0ecde] flex items-center gap-3">
                            <div class="w-9 h-9 rounded-full bg-white text-[#154a30] flex items-center justify-center font-bold text-xs border border-[#e2e8e5]">
                                <i class="fa-solid fa-user"></i>
                            </div>
                            <div class="text-xs">
                                <span class="text-[#52525b] block">التسجيل بالحساب الحالي:</span>
                                <strong class="text-[#183830]">{{ auth()->user()->name }} ({{ auth()->user()->email }})</strong>
                            </div>
                        </div>

                        <button type="submit" class="w-full py-3.5 px-6 rounded-xl bg-[#154a30] text-white hover:bg-[#122a24] font-black text-sm shadow-sm transition flex items-center justify-center gap-2">
                            <i class="fa-solid fa-circle-check"></i>
                            تأكيد الانضمام وحجز مقعدك بالدفعة
                        </button>
                    </form>
                @else
                    <div class="pt-4 border-t border-[#e2e8e5] space-y-4 text-center">
                        <p class="text-xs text-[#52525b] font-bold">
                            يرجى تسجيل الدخول أو إنشاء حساب جديد لتأكيد اشتراكك في هذه الدورة:
                        </p>
                        <div class="flex flex-col sm:flex-row items-center gap-3">
                            <a href="{{ route('login') }}" class="w-full py-3 px-6 rounded-xl bg-[#154a30] text-white hover:bg-[#122a24] font-bold text-xs shadow-sm transition text-center">
                                تسجيل الدخول لحسابك
                            </a>
                            <a href="{{ route('register') }}" class="w-full py-3 px-6 rounded-xl bg-white border border-[#e2e8e5] text-[#183830] font-bold text-xs hover:bg-[#eff4f1] transition text-center">
                                إنشاء حساب متدرب جديد
                            </a>
                        </div>
                    </div>
                @endif
            </div>
        @endif
    </div>
@endsection
