<?php

namespace App\Providers;

use Illuminate\Http\Middleware\TrustProxies;
use Illuminate\Http\Request;
use Illuminate\Support\ServiceProvider;
use Illuminate\Database\Events\ConnectionEstablished;
use Illuminate\Support\Facades\Event;

class AppServiceProvider extends ServiceProvider
{
    /**
     * Register any application services.
     */
    public function register(): void
    {
        //
    }

    /**
     * Trust only the reverse proxies named in TRUSTED_PROXIES.
     *
     * This has to run after the environment is loaded: bootstrap/app.php is
     * evaluated before .env, so reading TRUSTED_PROXIES there always yielded an
     * empty list and forwarded X-Forwarded-* headers were never trusted.
     */
    private function configureTrustedProxies(): void
    {
        $proxies = array_values(array_filter(array_map(
            'trim',
            explode(',', (string) config('app.trusted_proxies', ''))
        )));

        if ($proxies === []) {
            return;
        }

        TrustProxies::at($proxies);
        TrustProxies::withHeaders(
            Request::HEADER_X_FORWARDED_FOR
                | Request::HEADER_X_FORWARDED_HOST
                | Request::HEADER_X_FORWARDED_PORT
                | Request::HEADER_X_FORWARDED_PROTO
                | Request::HEADER_X_FORWARDED_PREFIX,
        );
    }

    /**
     * Bootstrap any application services.
     */
    public function boot(): void
    {
        $this->configureTrustedProxies();

        Event::listen(ConnectionEstablished::class, function (ConnectionEstablished $event): void {
            try {
                if ($event->connection->getDriverName() === 'mysql') {
                    $event->connection->statement("SET time_zone = '+00:00'");
                }
            } catch (\Throwable $e) {
                // Do not let an optional timezone alignment break migrations/tests.
            }
        });

        \Illuminate\Support\Facades\Gate::policy(\App\Models\Round::class, \App\Policies\RoundPolicy::class);
        \Illuminate\Support\Facades\Gate::policy(\App\Models\Course::class, \App\Policies\CoursePolicy::class);
        \Illuminate\Support\Facades\Gate::policy(\App\Models\RoundInvitationLink::class, \App\Policies\RoundInvitationLinkPolicy::class);
        \Illuminate\Support\Facades\Gate::policy(\App\Models\RoundEnrollment::class, \App\Policies\RoundEnrollmentPolicy::class);
        \Illuminate\Support\Facades\Gate::policy(\App\Models\StudentProjectSubmission::class, \App\Policies\StudentProjectSubmissionPolicy::class);
        \Illuminate\Support\Facades\Gate::policy(\App\Models\Certificate::class, \App\Policies\CertificatePolicy::class);
        \Illuminate\Support\Facades\Gate::policy(\App\Models\Tool::class, \App\Policies\ToolPolicy::class);
        \Illuminate\Support\Facades\Gate::policy(\App\Models\ToolVersion::class, \App\Policies\ToolVersionPolicy::class);

        // Production S3 must fail clearly when required credentials are missing
        if ($this->app->environment('production')) {
            $driver = config('filesystems.disks.contabo_s3.driver');
            if ($driver === 'local') {
                throw new \RuntimeException('Production environment does not allow local storage fallback for contabo_s3. Set CONTABO_STORAGE_DRIVER=s3.');
            }
            if ($driver === 's3') {
                $key = config('filesystems.disks.contabo_s3.key');
                $secret = config('filesystems.disks.contabo_s3.secret');
                $endpoint = config('filesystems.disks.contabo_s3.endpoint');
                if (empty($key) || empty($secret) || empty($endpoint)) {
                    throw new \RuntimeException('Production S3 configuration requires CONTABO_ACCESS_KEY_ID, CONTABO_SECRET_ACCESS_KEY, and CONTABO_ENDPOINT to be set.');
                }
            }
        }
    }
}
