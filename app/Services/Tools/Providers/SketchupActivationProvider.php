<?php

namespace App\Services\Tools\Providers;

class SketchupActivationProvider extends AbstractActivationProvider
{
    public function key(): string { return 'sketchup'; }
    public function label(): string { return 'SketchUp'; }
    public function capabilities(): array { return config('tools.providers.sketchup.capabilities', []); }
    protected function deviceTable(): ?string { return 'sketchup_device_requests'; }
    protected function licenseRelation(): string { return 'sketchupLicense'; }
    protected function tokenPrefix(): ?string { return 'sketchup-plugin-token'; }
}
