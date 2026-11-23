@extends('layouts.app')
@section('title', 'دعوة انضمام لدورة تدريبية - أكاديمية مكتب فني')
@section('page_title', 'دعوة انضمام للدفعة التدريبية')

@section('content')
    <div class="max-w-2xl mx-auto py-8 px-4">
        @if ($error || (! $info || ! $info['valid']))
            <!-- Error / Invalid Link State -->
            <div class="bg-bg-card border border-glass-border rounded-3xl p-8 md:p-10 shadow-2xl text-center space-y-6">
                <div class="w-20 h-20 mx-auto rounded-full bg-red-100 text-red-600 flex items-center justify-center text-4xl shadow-inner">
                    <i class="fa-solid fa-link-slash"></i>
                </div>

                <div>
                    <h2 class="text-2xl font-black text-text-primary mb-2">رابط الدعوة غير متاح</h2>
                    <p class="text-sm text-text-secondary leading-relaxed">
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

                <div class="pt-4 border-t border-glass-border flex flex-col sm:flex-row items-center justify-center gap-3">
                    <a href="/" class="w-full sm:w-auto px-6 py-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-text-secondary font-bold text-xs transition">
                        العودة للرئيسية
                    </a>
                    <a href="https://wa.me/201229004186" target="_blank" class="w-full sm:w-auto px-6 py-3 rounded-xl bg-[#25D366] text-white font-bold text-xs shadow hover:bg-[#128C7E] transition flex items-center justify-center gap-2">
                        <i class="fab fa-whatsapp text-sm"></i>
                        تواصل مع فريق الدعم
                    </a>
                </div>
            </div>

        @elseif ($info['student']['is_enrolled'])
            <!-- Already Enrolled State -->
            <div class="bg-bg-card border border-glass-border rounded-3xl p-8 md:p-10 shadow-2xl text-center space-y-6">
                <div class="w-20 h-20 mx-auto rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center text-4xl shadow-inner">
                    <i class="fa-solid fa-circle-check"></i>
                </div>

                <div>
                    <h2 class="text-2xl font-black text-text-primary mb-2">أنت مسجل بالفعل في هذه الدفعة!</h2>
                    <p class="text-sm text-text-secondary leading-relaxed">
                        لقد تم تسجيلك مسبقاً في: <strong class="text-text-primary">{{ $info['course']['title'] }}</strong> - {{ $info['round']['title'] }}.
                    </p>
                </div>

                <div class="pt-4 border-t border-glass-border flex items-center justify-center">
                    <a href="{{ route('user.dashboard') }}" class="px-8 py-3.5 rounded-xl bg-gradient-to-r from-gold-light to-gold text-text-primary font-black text-sm shadow-md hover:shadow-lg hover:-translate-y-0.5 transition flex items-center gap-2">
                        <i class="fa-solid fa-chart-line"></i>
                        الانتقال إلى لوحة التحكم الخاصة بك
                    </a>
                </div>
            </div>

        @else
            <!-- Valid Invitation & Enrollment Form -->
            <div class="bg-bg-card border border-glass-border rounded-3xl p-6 md:p-10 shadow-2xl space-y-8">
                <!-- Course & Round Header -->
                <div class="text-center space-y-3 pb-6 border-b border-glass-border">
                    <div class="inline-flex items-center gap-2 px-3.5 py-1 rounded-full text-xs font-black bg-gold-pale text-[#4a662e] border border-gold/30">
                        <i class="fa-solid fa-graduation-cap"></i>
                        دعوة تدريب رسمية معتمدة
                    </div>
                    <h2 class="text-2xl md:text-3xl font-black text-text-primary">
                        {{ $info['course']['title'] }}
                    </h2>
                    <p class="text-xs text-text-muted">
                        {{ $info['round']['title'] }} (الدفعة #{{ $info['round']['round_number'] }})
                    </p>
                    @if (!empty($info['link_name']))
                        <div class="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-800 border border-emerald-200">
                            <i class="fa-solid fa-tag text-[10px]"></i>
                            <span>{{ $info['link_name'] }}</span>
                        </div>
                    @endif
                </div>

                <!-- Draft / Closed Notice -->
                @if ($info['round']['status_notice'])
                    <div class="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-amber-900 text-xs leading-relaxed flex items-start gap-3">
                        <i class="fa-solid fa-circle-info text-amber-600 text-base mt-0.5 shrink-0"></i>
                        <div>
                            <strong class="block font-bold mb-0.5">تنبيه هام حول موعد التفعيل:</strong>
                            {{ $info['round']['status_notice'] }}
                        </div>
                    </div>
                @endif

                <!-- Round Highlights Grid -->
                <div class="grid grid-cols-2 gap-3 text-xs">
                    <div class="p-3.5 rounded-xl bg-white/70 border border-glass-border">
                        <span class="text-text-muted block text-[11px] mb-1">نوع التدريب</span>
                        <span class="font-black text-text-primary flex items-center gap-1.5">
                            <i class="fa-solid fa-video text-blue-600"></i>
                            {{ $info['round']['type'] === 'online' ? 'أونلاين تفاعلي' : 'مسجل بالكامل' }}
                        </span>
                    </div>

                    <div class="p-3.5 rounded-xl bg-white/70 border border-glass-border">
                        <span class="text-text-muted block text-[11px] mb-1">المقاعد الشاغرة</span>
                        <span class="font-black text-emerald-700 flex items-center gap-1.5">
                            <i class="fa-solid fa-chair text-emerald-600"></i>
                            {{ $info['round']['remaining_seats'] }} مقعد متاح
                        </span>
                    </div>

                    <div class="p-3.5 rounded-xl bg-white/70 border border-glass-border">
                        <span class="text-text-muted block text-[11px] mb-1">تاريخ البدء</span>
                        <span class="font-black text-text-primary">
                            {{ \Carbon\Carbon::parse($info['round']['start_date'])->format('Y-m-d H:i') }}
                        </span>
                    </div>

                    <div class="p-3.5 rounded-xl bg-white/70 border border-glass-border">
                        <span class="text-text-muted block text-[11px] mb-1">تاريخ الختام</span>
                        <span class="font-black text-text-primary">
                            {{ \Carbon\Carbon::parse($info['round']['end_date'])->format('Y-m-d H:i') }}
                        </span>
                    </div>
                </div>

                <!-- Registration / Enrollment CTA -->
                @if (auth()->check())
                    <form action="{{ route('invitations.web.enroll', $token) }}" method="POST" class="pt-4 border-t border-glass-border">
                        @csrf
                        <div class="mb-4 p-3 rounded-xl bg-white/50 border border-glass-border flex items-center gap-3">
                            <div class="w-9 h-9 rounded-full bg-gold-pale flex items-center justify-center text-[#4a662e] font-black text-xs">
                                <i class="fa-solid fa-user"></i>
                            </div>
                            <div class="text-xs">
                                <span class="text-text-muted block">التسجيل باسم:</span>
                                <strong class="text-text-primary">{{ auth()->user()->name }} ({{ auth()->user()->email }})</strong>
                            </div>
                        </div>

                        <button type="submit" class="w-full py-4 px-6 rounded-2xl bg-gradient-to-r from-gold-light to-gold text-text-primary font-black text-base shadow-lg hover:shadow-xl hover:-translate-y-0.5 transition flex items-center justify-center gap-3">
                            <i class="fa-solid fa-circle-check text-lg"></i>
                            تأكيد الانضمام وحجز مقعدك بالدفعة
                        </button>
                    </form>
                @else
                    <div class="pt-4 border-t border-glass-border space-y-4 text-center">
                        <p class="text-xs text-text-secondary font-bold">
                            يرجى تسجيل الدخول أو إنشاء حساب جديد لتأكيد اشتراكك في هذه الدورة:
                        </p>
                        <div class="flex flex-col sm:flex-row items-center gap-3">
                            <a href="{{ route('login') }}" class="w-full py-3.5 px-6 rounded-xl bg-gradient-to-r from-gold-light to-gold text-text-primary font-black text-sm shadow hover:shadow-md transition text-center">
                                تسجيل الدخول لحسابك
                            </a>
                            <a href="{{ route('register') }}" class="w-full py-3.5 px-6 rounded-xl bg-white border border-glass-border text-text-primary font-black text-sm hover:bg-slate-50 transition text-center">
                                إنشاء حساب متدرب جديد
                            </a>
                        </div>
                    </div>
                @endif
            </div>
        @endif
    </div>
@endsection
