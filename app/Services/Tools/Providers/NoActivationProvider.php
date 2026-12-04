<?php

namespace App\Services\Tools\Providers;

use App\Models\User;
use Illuminate\Support\Collection;

class NoActivationProvider extends AbstractActivationProvider
{
    public function key(): string { return 'none'; }
    public function label(): string { return 'بدون تفعيل'; }
    public function capabilities(): array { return []; }
    protected function deviceTable(): ?string { return null; }
    protected function licenseRelation(): string { return 'maxtreeLicense'; }
    protected function tokenPrefix(): ?string { return null; }
    public function licenseFor(User $user): ?object { return null; }
    public function updateLicense(User $user, array $attributes): object
    {
        throw new \LogicException('This tool has no activation provider.');
    }
    public function devicesFor(?string $search = null, ?string $status = null): Collection { return collect(); }
    public function requestsFor(?string $search = null, ?string $status = null): Collection { return collect(); }
    public function approveRequest(int $requestId): bool { return false; }
    public function pendingRequestByCode(string $code): ?object { return null; }
    public function rejectRequest(int $requestId): bool { return false; }
    public function revokeDevice(int $requestId): bool { return false; }
}
