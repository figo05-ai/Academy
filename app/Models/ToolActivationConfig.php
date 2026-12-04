<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class ToolActivationConfig extends Model
{
    protected $fillable = [
        'tool_id', 'activation_enabled', 'provider', 'max_devices', 'requires_admin_approval',
        'supports_expiration', 'supports_renewal', 'supports_device_revocation',
        'activation_requirements_ar', 'activation_requirements_en',
        'license_requirements_ar', 'license_requirements_en',
        'device_limitations_ar', 'device_limitations_en',
        'activation_instructions_ar', 'activation_instructions_en',
        'renewal_information_ar', 'renewal_information_en',
        'troubleshooting_ar', 'troubleshooting_en',
        'support_information_ar', 'support_information_en',
    ];

    protected function casts(): array
    {
        return [
            'activation_enabled' => 'boolean',
            'requires_admin_approval' => 'boolean',
            'supports_expiration' => 'boolean',
            'supports_renewal' => 'boolean',
            'supports_device_revocation' => 'boolean',
            'max_devices' => 'integer',
        ];
    }

    public function tool(): BelongsTo
    {
        return $this->belongsTo(Tool::class);
    }
}
