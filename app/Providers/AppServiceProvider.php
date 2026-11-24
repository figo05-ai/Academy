<?php

namespace App\Providers;

use Illuminate\Support\ServiceProvider;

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
     * Bootstrap any application services.
     */
    public function boot(): void
    {
        \Illuminate\Support\Facades\Gate::policy(\App\Models\Round::class, \App\Policies\RoundPolicy::class);
        \Illuminate\Support\Facades\Gate::policy(\App\Models\Course::class, \App\Policies\CoursePolicy::class);
        \Illuminate\Support\Facades\Gate::policy(\App\Models\RoundInvitationLink::class, \App\Policies\RoundInvitationLinkPolicy::class);
        \Illuminate\Support\Facades\Gate::policy(\App\Models\RoundEnrollment::class, \App\Policies\RoundEnrollmentPolicy::class);
        \Illuminate\Support\Facades\Gate::policy(\App\Models\StudentProjectSubmission::class, \App\Policies\StudentProjectSubmissionPolicy::class);
        \Illuminate\Support\Facades\Gate::policy(\App\Models\Certificate::class, \App\Policies\CertificatePolicy::class);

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
