<?php

return [

    /*
    |--------------------------------------------------------------------------
    | Default Filesystem Disk
    |--------------------------------------------------------------------------
    |
    | Here you may specify the default filesystem disk that should be used
    | by the framework. The "local" disk, as well as a variety of cloud
    | based disks are available to your application for file storage.
    |
    */

    'default' => env('FILESYSTEM_DISK', 'local'),

    /*
    |--------------------------------------------------------------------------
    | Filesystem Disks
    |--------------------------------------------------------------------------
    |
    | Below you may configure as many filesystem disks as necessary, and you
    | may even configure multiple disks for the same driver. Examples for
    | most supported storage drivers are configured here for reference.
    |
    | Supported drivers: "local", "ftp", "sftp", "s3"
    |
    */

    'disks' => [

        'local' => [
            'driver' => 'local',
            'root' => storage_path('app/private'),
            'serve' => true,
            'throw' => false,
            'report' => false,
        ],

        'public' => [
            'driver' => 'local',
            'root' => storage_path('app/public'),
            'url' => rtrim(env('APP_URL', 'http://localhost'), '/').'/storage',
            'visibility' => 'public',
            'throw' => false,
            'report' => false,
        ],

        's3' => [
            'driver' => 's3',
            'key' => env('AWS_ACCESS_KEY_ID'),
            'secret' => env('AWS_SECRET_ACCESS_KEY'),
            'region' => env('AWS_DEFAULT_REGION'),
            'bucket' => env('AWS_BUCKET'),
            'url' => env('AWS_URL'),
            'endpoint' => env('AWS_ENDPOINT'),
            'use_path_style_endpoint' => env('AWS_USE_PATH_STYLE_ENDPOINT', false),
            'throw' => false,
            'report' => false,
        ],

        'contabo_s3' => [
            'driver' => env('CONTABO_STORAGE_DRIVER', 'local'),
            'root' => storage_path('app/private/contabo_s3'),
            'key' => env('CONTABO_ACCESS_KEY_ID', env('CONTABO_ACCESS_KEY', env('AWS_ACCESS_KEY_ID'))),
            'secret' => env('CONTABO_SECRET_ACCESS_KEY', env('CONTABO_SECRET_KEY', env('AWS_SECRET_ACCESS_KEY'))),
            'region' => env('CONTABO_DEFAULT_REGION', 'default'),
            'bucket' => env('CONTABO_BUCKET', 'academy-projects'),
            'endpoint' => env('CONTABO_ENDPOINT'),
            'use_path_style_endpoint' => true,
            'throw' => false,
            'report' => false,
        ],

        'contabo' => [
            'driver' => 's3',
            'key' => env('CONTABO_ACCESS_KEY', env('CONTABO_ACCESS_KEY_ID', env('AWS_ACCESS_KEY_ID'))),
            'secret' => env('CONTABO_SECRET_KEY', env('CONTABO_SECRET_ACCESS_KEY', env('AWS_SECRET_ACCESS_KEY'))),
            'region' => env('CONTABO_REGION', 'default'),
            'bucket' => env('CONTABO_BUCKET'),
            'endpoint' => env('CONTABO_ENDPOINT'),
            'url' => env('CONTABO_URL'),
            'use_path_style_endpoint' => env('CONTABO_USE_PATH_STYLE_ENDPOINT', true),
            'visibility' => env('CONTABO_VISIBILITY', 'private'),
            'throw' => true,
            'report' => true,
        ],

    ],

    /*
    |--------------------------------------------------------------------------
    | Symbolic Links
    |--------------------------------------------------------------------------
    |
    | Here you may configure the symbolic links that will be created when the
    | `storage:link` Artisan command is executed. The array keys should be
    | the locations of the links and the values should be their targets.
    |
    */

    'links' => [
        public_path('storage') => storage_path('app/public'),
    ],

];
