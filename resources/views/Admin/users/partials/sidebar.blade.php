<a href="{{ route('user.dashboard') }}" class="flex items-center gap-3 px-3.5 py-2.5 rounded-xl transition text-xs font-bold {{ request()->routeIs('user.dashboard') ? 'bg-[#eff4f1] text-[#154a30] border border-[#d0ecde]' : 'text-[#52525b] hover:bg-[#eff4f1]/50 hover:text-[#183830]' }}">
    <i class="fa-solid fa-chart-line w-5 text-center text-[#154a30]"></i>
    لوحة المتابعة الأكاديمية
</a>
<a href="{{ route('user.my_courses') }}" class="flex items-center gap-3 px-3.5 py-2.5 rounded-xl transition text-xs font-bold {{ request()->routeIs('user.my_courses') ? 'bg-[#eff4f1] text-[#154a30] border border-[#d0ecde]' : 'text-[#52525b] hover:bg-[#eff4f1]/50 hover:text-[#183830]' }}">
    <i class="fa-solid fa-book-open w-5 text-center"></i>
    دوراتي التدريبية
</a>
<a href="{{ route('user.explore_courses') }}" class="flex items-center gap-3 px-3.5 py-2.5 rounded-xl transition text-xs font-bold {{ request()->routeIs('user.explore_courses') ? 'bg-[#eff4f1] text-[#154a30] border border-[#d0ecde]' : 'text-[#52525b] hover:bg-[#eff4f1]/50 hover:text-[#183830]' }}">
    <i class="fa-solid fa-compass w-5 text-center"></i>
    استكشف الكورسات
</a>
