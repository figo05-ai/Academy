<?php

namespace App\Http\Resources\V1;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class RoundInvitationLinkResource extends JsonResource
{
    /**
     * Transform the resource into an array.
     * Enforces the V1 identifier policy: exposes UUIDs and NEVER exposes stored token hashes.
     *
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'uuid' => $this->uuid,
            'round_uuid' => $this->round?->uuid,
            'name' => $this->name,
            'max_uses' => $this->max_uses,
            'used_count' => $this->used_count,
            'remaining_uses' => $this->remainingUses(),
            'is_valid' => $this->isValid(),
            'is_revoked' => $this->is_revoked,
            'is_suspended' => $this->is_suspended,
            'is_expired' => $this->isExpired(),
            'expires_at' => $this->expires_at?->toIso8601String(),
            'revoked_at' => $this->revoked_at?->toIso8601String(),
            'raw_token' => $this->when(isset($this->raw_token), $this->raw_token),
            'invitation_url' => $this->when(isset($this->raw_token), function () {
                return url('/invitations/' . $this->raw_token);
            }),
            'created_at' => $this->created_at?->toIso8601String(),
        ];
    }
}
