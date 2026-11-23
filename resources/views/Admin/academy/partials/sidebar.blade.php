<a href="{{ route('admin.academy.index') }}" class="flex items-center gap-3 px-4 py-3 rounded-xl transition font-semibold {{ request()->routeIs('admin.academy.*') ? 'bg-glass-bg text-[#4a662e]' : 'text-text-secondary hover:bg-glass-bg hover:text-[#4a662e]' }}">
    <i class="fa-solid fa-graduation-cap w-5 text-center"></i>
    إدارة الأكاديمية والدفعات
</a>
<a href="{{ url('/admin') }}" class="flex items-center gap-3 px-4 py-3 rounded-xl transition font-semibold {{ request()->is('admin') ? 'bg-glass-bg text-[#4a662e]' : 'text-text-secondary hover:bg-glass-bg hover:text-[#4a662e]' }}">
    <i class="fa-solid fa-book-open w-5 text-center"></i>
    لوحة الكورسات الأساسية
</a>
<a href="{{ route('admin.users.index') }}" class="flex items-center gap-3 px-4 py-3 rounded-xl transition font-semibold {{ request()->routeIs('admin.users.*') ? 'bg-glass-bg text-[#4a662e]' : 'text-text-secondary hover:bg-glass-bg hover:text-[#4a662e]' }}">
    <i class="fa-solid fa-users w-5 text-center"></i>
    إدارة المستخدمين
</a>
