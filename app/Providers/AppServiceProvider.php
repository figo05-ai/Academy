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
        \Illuminate\Support\Facades\Gate::policy(\App\Models\RoundInvitationLink::class, \App\Policies\RoundInvitationLinkPolicy::class);
        \Illuminate\Support\Facades\Gate::policy(\App\Models\RoundEnrollment::class, \App\Policies\RoundEnrollmentPolicy::class);
        \Illuminate\Support\Facades\Gate::policy(\App\Models\StudentProjectSubmission::class, \App\Policies\StudentProjectSubmissionPolicy::class);
        \Illuminate\Support\Facades\Gate::policy(\App\Models\Certificate::class, \App\Policies\CertificatePolicy::class);
    }
}
