<?php

namespace App\Services\Tools\Providers;

class AutocadActivationProvider extends AbstractActivationProvider
{
    public function key(): string { return 'autocad'; }
    public function label(): string { return 'AutoCAD / Maktabat'; }
    public function capabilities(): array { return config('tools.providers.autocad.capabilities', []); }
    protected function deviceTable(): ?string { return 'autocad_device_requests'; }
    protected function licenseRelation(): string { return 'autocadLicense'; }
    protected function tokenPrefix(): ?string { return 'autocad-plugin-token'; }
}
