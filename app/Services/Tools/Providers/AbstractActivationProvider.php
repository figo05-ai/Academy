<?php

namespace App\Services\Tools\Providers;

use App\Models\Tool;
use App\Models\ToolActivationEvent;
use App\Models\User;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;

abstract class AbstractActivationProvider implements ActivationProvider
{
    abstract protected function deviceTable(): ?string;

    abstract protected function licenseRelation(): string;

    abstract protected function tokenPrefix(): ?string;

    public function licenseFor(User $user): ?object
    {
        return $user->{$this->licenseRelation()}()->first();
    }

    public function updateLicense(User $user, array $attributes): object
    {
        $license = $user->{$this->licenseRelation()}()->updateOrCreate(
            ['user_id' => $user->id],
            [
                'is_active' => (bool) $attributes['is_active'],
                'expires_at' => ! empty($attributes['expires_at']) ? Carbon::parse($attributes['expires_at']) : null,
                'notes' => $attributes['notes'] ?? null,
            ]
        );

        if (! $license->is_active && $this->tokenPrefix()) {
            $user->tokens()->where('name', 'like', $this->tokenPrefix() . '%')->delete();
        }

        return $license;
    }

    public function devicesFor(?string $search = null, ?string $status = null): \Illuminate\Support\Collection
    {
        $table = $this->deviceTable();
        if (! $table) {
            return collect();
        }

        $query = DB::table($table . ' as d')
            ->leftJoin('users as u', 'u.id', '=', 'd.user_id')
            ->select([
                'd.id', 'd.device_hash', 'd.user_id', 'd.remember', 'd.expires_at',
                'd.consumed_at', 'd.created_at', 'u.name as user_name', 'u.email as user_email',
            ])->latest('d.id');

        if ($search) {
            $query->where(function ($q) use ($search) {
                $q->where('u.name', 'like', "%{$search}%")
                    ->orWhere('u.email', 'like', "%{$search}%")
                    ->orWhere('d.device_hash', 'like', "%{$search}%");
            });
        }

        if ($status === 'active') {
            $query->whereNotNull('d.user_id')->whereNull('d.consumed_at')->where('d.expires_at', '>', now());
        } elseif ($status === 'pending') {
            $query->whereNull('d.user_id')->whereNull('d.consumed_at');
        } elseif ($status === 'revoked') {
            $query->whereNotNull('d.consumed_at');
        }

        return $query->limit(250)->get();
    }

    public function requestsFor(?string $search = null, ?string $status = null): \Illuminate\Support\Collection
    {
        return $this->devicesFor($search, $status ?? 'pending');
    }

    public function approveRequest(int $requestId): bool
    {
        return false;
    }

    public function pendingRequestByCode(string $code): ?object
    {
        $table = $this->deviceTable();
        if (! $table) {
            return null;
        }

        return DB::table($table . ' as d')
            ->leftJoin('users as u', 'u.id', '=', 'd.user_id')
            ->select(['d.*', 'u.name as user_name', 'u.email as user_email'])
            ->where('d.code_hash', hash('sha256', strtoupper(trim($code))))
            ->whereNull('d.consumed_at')->where('d.expires_at', '>', now())->first();
    }

    public function rejectRequest(int $requestId): bool
    {
        $table = $this->deviceTable();
        if (! $table) {
            return false;
        }

        return DB::table($table)->where('id', $requestId)->whereNull('user_id')->whereNull('consumed_at')
            ->update(['consumed_at' => now(), 'updated_at' => now()]) === 1;
    }

    public function revokeDevice(int $requestId): bool
    {
        $table = $this->deviceTable();
        if (! $table) {
            return false;
        }

        $device = DB::table($table)->where('id', $requestId)->first();
        if (! $device) {
            return false;
        }

        // Revocation is idempotent: re-revoking an already-consumed device is a
        // success (MySQL reports 0 affected rows when the values are unchanged),
        // and the bound token must still be dropped.
        DB::table($table)->where('id', $requestId)->update([
            'consumed_at' => $device->consumed_at ?? now(),
            'updated_at' => now(),
        ]);

        if ($device->user_id && $this->tokenPrefix()) {
            User::find($device->user_id)?->tokens()
                ->where('name', $this->tokenPrefix() . ':' . $device->device_hash)->delete();
        }

        return true;
    }

    public function activationHistory(Tool $tool, ?string $search = null): \Illuminate\Support\Collection
    {
        $query = ToolActivationEvent::query()->with('user:id,uuid,name,email')
            ->where('tool_id', $tool->id)->latest('created_at')->limit(250);

        if ($search) {
            $query->where(function ($q) use ($search) {
                $q->where('action', 'like', "%{$search}%")
                    ->orWhere('device_label', 'like', "%{$search}%")
                    ->orWhereHas('user', fn ($u) => $u->where('name', 'like', "%{$search}%")->orWhere('email', 'like', "%{$search}%"));
            });
        }

        return $query->get();
    }

    public function record(Tool $tool, ?User $actor, string $action, ?User $subject = null, array $metadata = []): ToolActivationEvent
    {
        return ToolActivationEvent::create([
            'tool_id' => $tool->id,
            'user_id' => $subject?->id ?? $actor?->id,
            'provider' => $this->key(),
            'action' => $action,
            'status' => $metadata['status'] ?? null,
            'device_label' => $metadata['device_label'] ?? null,
            'device_hash' => isset($metadata['device_hash']) ? hash('sha256', $metadata['device_hash']) : null,
            'ip_address' => request()?->ip(),
            'user_agent' => request()?->userAgent(),
            'metadata' => $metadata ?: null,
            'created_at' => now(),
        ]);
    }
}
