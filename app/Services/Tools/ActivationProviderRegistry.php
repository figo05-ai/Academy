<?php

namespace App\Services\Tools;

use App\Services\Tools\Providers\ActivationProvider;
use App\Services\Tools\Providers\AutocadActivationProvider;
use App\Services\Tools\Providers\MaxtreeActivationProvider;
use App\Services\Tools\Providers\NoActivationProvider;
use App\Services\Tools\Providers\SketchupActivationProvider;
use InvalidArgumentException;

class ActivationProviderRegistry
{
    /** @var array<string, ActivationProvider> */
    private array $providers;

    public function __construct(
        NoActivationProvider $none,
        AutocadActivationProvider $autocad,
        SketchupActivationProvider $sketchup,
        MaxtreeActivationProvider $maxtree,
    ) {
        $this->providers = collect([$none, $autocad, $sketchup, $maxtree])->keyBy->key()->all();
    }

    public function get(?string $key): ActivationProvider
    {
        $key = $key ?: 'none';
        if (! isset($this->providers[$key])) {
            throw new InvalidArgumentException("Unknown activation provider [{$key}].");
        }

        return $this->providers[$key];
    }

    /** @return array<int, array<string, mixed>> */
    public function catalog(): array
    {
        return collect($this->providers)->map(fn (ActivationProvider $provider) => [
            'key' => $provider->key(),
            'label' => $provider->label(),
            'capabilities' => $provider->capabilities(),
        ])->values()->all();
    }
}
