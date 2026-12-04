<?php

namespace App\Services\Tools\Providers;

use App\Models\User;
use Illuminate\Support\Collection;

class MaxtreeActivationProvider extends AbstractActivationProvider
{
    public function key(): string { return 'maxtree'; }
    public function label(): string { return 'Maxtree'; }
    public function capabilities(): array { return config('tools.providers.maxtree.capabilities', []); }
    protected function deviceTable(): ?string { return null; }
    protected function licenseRelation(): string { return 'maxtreeLicense'; }
    protected function tokenPrefix(): ?string { return 'maxtree-plugin-token'; }

    public function devicesFor(?string $search = null, ?string $status = null): Collection
    {
        return collect();
    }

    public function requestsFor(?string $search = null, ?string $status = null): Collection
    {
        return collect();
    }

    public function approveRequest(int $requestId): bool { return false; }
    public function pendingRequestByCode(string $code): ?object { return null; }
    public function rejectRequest(int $requestId): bool { return false; }
    public function revokeDevice(int $requestId): bool { return false; }

    public function revokeTokens(User $user): int
    {
        return $user->tokens()->where('name', 'like', 'maxtree-plugin-token%')->delete();
    }
}
