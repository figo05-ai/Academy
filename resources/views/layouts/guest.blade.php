<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <link rel="preconnect" href="https://fonts.googleapis.com">
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
    <link href="https://fonts.googleapis.com/css2?family=Cairo:wght@300;400;500;600;700;800;900&display=swap" rel="stylesheet">
    <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.1/css/all.min.css">
    <title>@yield('title', 'أكاديمية المكتب الفني لأعمال اللاندسكيب')</title>
    @vite(['resources/css/app.css', 'resources/js/app.js'])
</head>
<body class="bg-[#fcfdfc] text-[#18181b] min-h-screen font-sans antialiased flex flex-col selection:bg-[#d0ecde] selection:text-[#183830]">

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
            <nav class="hidden md:flex items-center gap-2">
                <a href="/" class="px-3.5 py-2 rounded-xl text-xs font-bold text-[#52525b] hover:text-[#183830] hover:bg-[#eff4f1] transition">
                    الرئيسية
                </a>
                <a href="/#about" class="px-3.5 py-2 rounded-xl text-xs font-bold text-[#52525b] hover:text-[#183830] hover:bg-[#eff4f1] transition">
                    عن الشركة
                </a>
                <a href="/#courses" class="px-3.5 py-2 rounded-xl text-xs font-bold text-[#52525b] hover:text-[#183830] hover:bg-[#eff4f1] transition">
                    التدريب
                </a>
                <a href="/#tools" class="px-3.5 py-2 rounded-xl text-xs font-bold text-[#52525b] hover:text-[#183830] hover:bg-[#eff4f1] transition">
                    الأدوات الهندسية
                </a>
            </nav>

            <!-- User Menu & Action (Left in RTL) -->
            <div class="flex items-center gap-3">
                @auth
                    <a href="{{ route('user.dashboard') }}" class="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#154a30] text-white hover:bg-[#122a24] font-bold text-xs shadow-sm transition">
                        لوحة التحكم <i class="fa-solid fa-arrow-left"></i>
                    </a>
                    <form action="{{ route('logout') }}" method="POST" class="inline">
                        @csrf
                        <button type="submit" class="inline-flex items-center gap-1 text-xs text-red-600 hover:text-red-700 font-bold px-3 py-1.5 rounded-lg border border-red-200 hover:bg-red-50 transition">
                            تسجيل الخروج
                        </button>
                    </form>
                @else
                    <a href="{{ route('login') }}" class="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-[#154a30] text-white hover:bg-[#122a24] font-bold text-xs shadow-sm transition">
                        تسجيل الدخول <i class="fa-solid fa-arrow-left"></i>
                    </a>
                @endauth
            </div>
        </div>
    </header>

    <!-- Main Content -->
    <main class="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        @yield('content')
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
