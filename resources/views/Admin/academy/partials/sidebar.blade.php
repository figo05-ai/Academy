<a href="{{ route('admin.academy.index') }}" class="flex items-center gap-3 px-3.5 py-2.5 rounded-xl transition text-xs font-bold {{ request()->routeIs('admin.academy.*') ? 'bg-[#eff4f1] text-[#154a30] border border-[#d0ecde]' : 'text-[#52525b] hover:bg-[#eff4f1]/50 hover:text-[#183830]' }}">
    <i class="fa-solid fa-graduation-cap w-5 text-center text-[#154a30]"></i>
    إدارة الأكاديمية والدفعات
</a>
<a href="{{ url('/admin') }}" class="flex items-center gap-3 px-3.5 py-2.5 rounded-xl transition text-xs font-bold {{ request()->is('admin') ? 'bg-[#eff4f1] text-[#154a30] border border-[#d0ecde]' : 'text-[#52525b] hover:bg-[#eff4f1]/50 hover:text-[#183830]' }}">
    <i class="fa-solid fa-book-open w-5 text-center"></i>
    لوحة الكورسات الأساسية
</a>
<a href="{{ route('admin.users.index') }}" class="flex items-center gap-3 px-3.5 py-2.5 rounded-xl transition text-xs font-bold {{ request()->routeIs('admin.users.*') ? 'bg-[#eff4f1] text-[#154a30] border border-[#d0ecde]' : 'text-[#52525b] hover:bg-[#eff4f1]/50 hover:text-[#183830]' }}">
    <i class="fa-solid fa-users w-5 text-center"></i>
    إدارة المستخدمين
</a>
