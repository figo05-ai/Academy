<?php

// Production trusts only the configured public frontend. Development and test
// environments additionally allow the local Next.js origins.
$frontendUrl = env('FRONTEND_URL');
$allowedOrigins = $frontendUrl ? [$frontendUrl] : [];

if (env('APP_ENV', 'production') !== 'production') {
    $allowedOrigins[] = 'http://localhost:3000';
    $allowedOrigins[] = 'http://127.0.0.1:3000';
}

return [

    /*
    |--------------------------------------------------------------------------
    | Cross-Origin Resource Sharing (CORS) Configuration
    |--------------------------------------------------------------------------
    |
    | Here you may configure your settings for cross-origin resource sharing
    | or "CORS". This determines what cross-origin operations may execute
    | in web browsers. You are free to adjust these settings as needed.
    |
    | To learn more: https://developer.mozilla.org/en-US/docs/Web/HTTP/CORS
    |
    */

    'paths' => ['api/*', 'sanctum/csrf-cookie'],

    'allowed_methods' => ['*'],

    'allowed_origins' => array_values(array_unique($allowedOrigins)),

    'allowed_origins_patterns' => [],

    'allowed_headers' => ['*'],

    'exposed_headers' => [],

    'max_age' => 0,

    'supports_credentials' => true,

];
