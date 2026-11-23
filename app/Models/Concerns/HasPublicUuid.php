<?php

namespace App\Models\Concerns;

use Illuminate\Support\Str;

trait HasPublicUuid
{
    /**
     * Boot the HasPublicUuid trait for the model.
     * Automatically generates a UUID for the public 'uuid' column if not provided.
     */
    protected static function bootHasPublicUuid(): void
    {
        static::creating(function ($model) {
            if (empty($model->uuid)) {
                $model->uuid = (string) Str::uuid();
            }
        });

        static::saving(function ($model) {
            if (empty($model->uuid)) {
                $model->uuid = (string) Str::uuid();
            }
        });
    }

    /**
     * Accessor ensuring frontend-visible records can never be returned without a valid UUID.
     */
    public function getUuidAttribute($value): ?string
    {
        if (empty($value)) {
            $this->attributes['uuid'] = (string) Str::uuid();
            return $this->attributes['uuid'];
        }

        return $value;
    }

    /**
     * Get the route key for the model (resolves by uuid for public routing).
     */
    public function getRouteKeyName(): string
    {
        return 'uuid';
    }

    /**
     * Retrieve the model for a bound value.
     * New frontend APIs and public routes must resolve entities strictly by UUID.
     * Non-UUID values return null (causing route model binding to 404).
     */
    public function resolveRouteBinding($value, $field = null)
    {
        if ($field) {
            return parent::resolveRouteBinding($value, $field);
        }

        if (is_string($value) && Str::isUuid($value)) {
            return $this->where('uuid', $value)->first();
        }

        return null;
    }

    /**
     * Scope a query to find a model by its public UUID.
     */
    public function scopeFindByUuid($query, string $uuid)
    {
        return $query->where('uuid', $uuid);
    }
}
