<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <link rel="preconnect" href="https://fonts.googleapis.com">
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
    <link href="https://fonts.googleapis.com/css2?family=Cairo:wght@300;400;500;600;700;800;900&display=swap" rel="stylesheet">
    <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.1/css/all.min.css">
    <title>@yield('title', 'لوحة التحكم — المكتب الفني لأعمال اللاندسكيب')</title>
    @vite(['resources/css/app.css', 'resources/js/app.js'])
</head>
<body class="bg-[#fcfdfc] text-[#18181b] min-h-screen font-sans antialiased flex flex-col selection:bg-[#d0ecde] selection:text-[#183830]" x-data="{ mobileMenuOpen: false }">

    <!-- Official Brand Top Header (Sticky) -->
    <header class="sticky top-0 z-50 bg-white/95 backdrop-blur-md border-b border-[#e2e8e5] transition-all">
        <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between">
            
            <!-- Logo Column (Right in RTL) -->
            <div class="flex items-center gap-3">
                <a href="/" class="flex items-center">
                    <img src="{{ asset('images/logo.webp') }}" alt="المكتب الفني لأعمال اللاندسكيب" class="h-12 w-auto object-contain">
                </a>
            </div>

            <!-- Navigation Links (Center) -->
            <nav class="hidden md:flex items-center gap-1">
                @if(Auth::user()?->is_admin)
                    <a href="{{ route('admin.academy.index') }}" class="px-3.5 py-2 rounded-xl text-xs font-bold transition {{ request()->routeIs('admin.academy.*') ? 'bg-[#eff4f1] text-[#154a30] border border-[#d0ecde]' : 'text-[#52525b] hover:text-[#183830] hover:bg-[#eff4f1]/50' }}">
                        <i class="fa-solid fa-graduation-cap me-1.5"></i>
                        إدارة الأكاديمية والدفعات
                    </a>
                    <a href="{{ url('/admin') }}" class="px-3.5 py-2 rounded-xl text-xs font-bold transition {{ request()->is('admin') ? 'bg-[#eff4f1] text-[#154a30] border border-[#d0ecde]' : 'text-[#52525b] hover:text-[#183830] hover:bg-[#eff4f1]/50' }}">
                        <i class="fa-solid fa-book-open me-1.5"></i>
                        لوحة الكورسات
                    </a>
                    <a href="{{ route('admin.users.index') }}" class="px-3.5 py-2 rounded-xl text-xs font-bold transition {{ request()->routeIs('admin.users.*') ? 'bg-[#eff4f1] text-[#154a30] border border-[#d0ecde]' : 'text-[#52525b] hover:text-[#183830] hover:bg-[#eff4f1]/50' }}">
                        <i class="fa-solid fa-users me-1.5"></i>
                        إدارة المستخدمين
                    </a>
                @else
                    <a href="{{ route('user.dashboard') }}" class="px-3.5 py-2 rounded-xl text-xs font-bold transition {{ request()->routeIs('user.dashboard') ? 'bg-[#eff4f1] text-[#154a30] border border-[#d0ecde]' : 'text-[#52525b] hover:text-[#183830] hover:bg-[#eff4f1]/50' }}">
                        <i class="fa-solid fa-chart-line me-1.5"></i>
                        لوحة المتابعة
                    </a>
                    <a href="{{ route('user.my_courses') }}" class="px-3.5 py-2 rounded-xl text-xs font-bold transition {{ request()->routeIs('user.my_courses') ? 'bg-[#eff4f1] text-[#154a30] border border-[#d0ecde]' : 'text-[#52525b] hover:text-[#183830] hover:bg-[#eff4f1]/50' }}">
                        <i class="fa-solid fa-book-open me-1.5"></i>
                        دوراتي
                    </a>
                    <a href="{{ route('user.explore_courses') }}" class="px-3.5 py-2 rounded-xl text-xs font-bold transition {{ request()->routeIs('user.explore_courses') ? 'bg-[#eff4f1] text-[#154a30] border border-[#d0ecde]' : 'text-[#52525b] hover:text-[#183830] hover:bg-[#eff4f1]/50' }}">
                        <i class="fa-solid fa-compass me-1.5"></i>
                        استكشف الكورسات
                    </a>
                @endif
                <a href="/" class="px-3.5 py-2 rounded-xl text-xs font-bold text-[#52525b] hover:text-[#183830] hover:bg-[#eff4f1]/50 transition">
                    <i class="fa-solid fa-home me-1.5"></i>
                    الرئيسية
                </a>
            </nav>

            <!-- User Menu & Action (Left in RTL) -->
            <div class="flex items-center gap-3">
                @auth
                    <div class="hidden sm:flex items-center gap-2">
                        <div class="inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-bold bg-[#eff4f1] text-[#183830] border border-[#e2e8e5]">
                            <span class="w-2 h-2 rounded-full bg-[#154a30]"></span>
                            <span class="truncate max-w-[150px]">{{ Auth::user()->name }}</span>
                            @if(Auth::user()->isSupervisor())
                                <span class="bg-purple-100 text-purple-800 text-[10px] px-1.5 py-0.5 rounded font-black">مشرف عام</span>
                            @elseif(Auth::user()->is_admin)
                                <span class="bg-blue-100 text-blue-800 text-[10px] px-1.5 py-0.5 rounded font-black">مدير دورة</span>
                            @else
                                <span class="bg-[#d0ecde] text-[#183830] text-[10px] px-1.5 py-0.5 rounded font-black">طالب متدرب</span>
                            @endif
                        </div>
                    </div>
                    <form action="{{ route('logout') }}" method="POST" class="inline">
                        @csrf
                        <button type="submit" class="inline-flex items-center gap-1 text-xs text-red-600 hover:text-red-700 font-bold px-3 py-1.5 rounded-lg border border-red-200 hover:bg-red-50 transition" title="تسجيل الخروج">
                            <i class="fa-solid fa-right-from-bracket"></i>
                            <span class="hidden sm:inline">تسجيل الخروج</span>
                        </button>
                    </form>
                @else
                    <a href="{{ route('login') }}" class="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#154a30] text-white hover:bg-[#122a24] font-bold text-xs shadow-sm transition">
                        تسجيل الدخول <i class="fa-solid fa-arrow-left"></i>
                    </a>
                @endauth

                <!-- Mobile Hamburger Toggle -->
                <button type="button" @click="mobileMenuOpen = !mobileMenuOpen" class="md:hidden text-[#52525b] hover:text-[#183830] p-2 rounded-lg border border-[#e2e8e5]" aria-label="القائمة">
                    <i class="fa-solid fa-bars text-lg"></i>
                </button>
            </div>
        </div>

        <!-- Mobile Drawer / Menu -->
        <div x-show="mobileMenuOpen" x-transition class="md:hidden border-t border-[#e2e8e5] bg-white px-4 py-4 space-y-2">
            @if(Auth::user()?->is_admin)
                <a href="{{ route('admin.academy.index') }}" class="block px-3 py-2 rounded-xl text-sm font-bold {{ request()->routeIs('admin.academy.*') ? 'bg-[#eff4f1] text-[#154a30]' : 'text-[#52525b]' }}">
                    <i class="fa-solid fa-graduation-cap me-2"></i> إدارة الأكاديمية والدفعات
                </a>
                <a href="{{ url('/admin') }}" class="block px-3 py-2 rounded-xl text-sm font-bold {{ request()->is('admin') ? 'bg-[#eff4f1] text-[#154a30]' : 'text-[#52525b]' }}">
                    <i class="fa-solid fa-book-open me-2"></i> لوحة الكورسات
                </a>
                <a href="{{ route('admin.users.index') }}" class="block px-3 py-2 rounded-xl text-sm font-bold {{ request()->routeIs('admin.users.*') ? 'bg-[#eff4f1] text-[#154a30]' : 'text-[#52525b]' }}">
                    <i class="fa-solid fa-users me-2"></i> إدارة المستخدمين
                </a>
            @else
                <a href="{{ route('user.dashboard') }}" class="block px-3 py-2 rounded-xl text-sm font-bold {{ request()->routeIs('user.dashboard') ? 'bg-[#eff4f1] text-[#154a30]' : 'text-[#52525b]' }}">
                    <i class="fa-solid fa-chart-line me-2"></i> لوحة المتابعة
                </a>
                <a href="{{ route('user.my_courses') }}" class="block px-3 py-2 rounded-xl text-sm font-bold {{ request()->routeIs('user.my_courses') ? 'bg-[#eff4f1] text-[#154a30]' : 'text-[#52525b]' }}">
                    <i class="fa-solid fa-book-open me-2"></i> دوراتي
                </a>
                <a href="{{ route('user.explore_courses') }}" class="block px-3 py-2 rounded-xl text-sm font-bold {{ request()->routeIs('user.explore_courses') ? 'bg-[#eff4f1] text-[#154a30]' : 'text-[#52525b]' }}">
                    <i class="fa-solid fa-compass me-2"></i> استكشف الكورسات
                </a>
            @endif
            <a href="/" class="block px-3 py-2 rounded-xl text-sm font-bold text-[#52525b]">
                <i class="fa-solid fa-home me-2"></i> الرئيسية
            </a>
        </div>
    </header>

    <!-- Main Content Body -->
    <main class="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        @hasSection('sidebar')
            <div class="flex flex-col lg:flex-row gap-8 items-start">
                <aside class="w-full lg:w-64 bg-white border border-[#e2e8e5] rounded-2xl p-4 shadow-sm shrink-0 space-y-1">
                    @yield('sidebar')
                </aside>
                <div class="flex-1 w-full min-w-0">
                    @yield('content')
                </div>
            </div>
        @else
            @yield('content')
        @endif
    </main>

    <!-- Official Brand Footer -->
    <footer class="mt-auto bg-[#183830] text-white border-t border-[#122a24] pt-12 pb-8">
        <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div class="flex flex-col md:flex-row justify-between items-center gap-6 pb-8 border-b border-[#235347]">
                <div class="flex items-center gap-4">
                    <img src="{{ asset('images/logo.webp') }}" alt="المكتب الفني لأعمال اللاندسكيب" class="h-12 w-auto object-contain bg-white/10 p-1.5 rounded-xl">
                    <div>
                        <h3 class="font-bold text-white text-base">المكتب الفني لأعمال اللاندسكيب</h3>
                        <p class="text-xs text-white/70">أكاديمية التدريب الهندسي وتطوير مهارات مهندسي اللاندسكيب</p>
                    </div>
                </div>
                <div class="flex flex-wrap items-center gap-4 text-xs font-semibold text-white/80">
                    <a href="tel:+201229004186" class="hover:text-white transition flex items-center gap-1.5" dir="ltr">
                        <i class="fa-solid fa-phone"></i> +20 122 900 4186
                    </a>
                    <a href="https://wa.me/201229004186" target="_blank" class="hover:text-white transition flex items-center gap-1.5" dir="ltr">
                        <i class="fa-brands fa-whatsapp text-emerald-400"></i> WhatsApp
                    </a>
                    <a href="mailto:info@landscape-technical-office.com" class="hover:text-white transition flex items-center gap-1.5">
                        <i class="fa-solid fa-envelope"></i> info@landscape-technical-office.com
                    </a>
                </div>
            </div>
            <div class="pt-6 text-center text-xs text-white/60">
                &copy; {{ date('Y') }} المكتب الفني لأعمال اللاندسكيب (Landscape Technical Office). جميع الحقوق محفوظة.
            </div>
        </div>
    </footer>

    @yield('scripts')
</body>
</html>
