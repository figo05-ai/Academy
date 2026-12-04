<?php

namespace App\Services\Tools\Providers;

use App\Models\Tool;
use App\Models\ToolActivationEvent;
use App\Models\User;
use Illuminate\Support\Collection;

interface ActivationProvider
{
    public function key(): string;

    public function label(): string;

    /** @return array<int, string> */
    public function capabilities(): array;

    public function licenseFor(User $user): ?object;

    public function updateLicense(User $user, array $attributes): object;

    public function devicesFor(?string $search = null, ?string $status = null): Collection;

    public function requestsFor(?string $search = null, ?string $status = null): Collection;

    public function revokeDevice(int $requestId): bool;

    public function approveRequest(int $requestId): bool;

    public function pendingRequestByCode(string $code): ?object;

    public function rejectRequest(int $requestId): bool;

    public function activationHistory(Tool $tool, ?string $search = null): Collection;

    public function record(Tool $tool, ?User $actor, string $action, ?User $subject = null, array $metadata = []): ToolActivationEvent;
}
