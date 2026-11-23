<?php

return [
    'business_timezone' => 'Africa/Cairo',

    'projects' => [
        'max_upload_size_kb' => 20480, // 20 MB strict upload limit
        'optimization' => [
            'enabled' => env('PROJECT_IMAGE_OPTIMIZATION_ENABLED', true),
            'max_dimension' => (int) env('PROJECT_IMAGE_MAX_DIMENSION', 3840), // Default 4K UHD (3840px) to preserve high-detail architectural landscape renders
            'quality' => (int) env('PROJECT_IMAGE_QUALITY', 92), // 92% high visual fidelity
            'preserve_original_if_smaller' => true,
        ],
    ],

    'certificates' => [
        'min_digits' => 4,
        'default_storage_disk' => env('CERTIFICATE_STORAGE_DISK', 'contabo_s3'),
        'queue_name' => env('CERTIFICATE_QUEUE_NAME', 'default'),
        'public_verify_base_url' => env('PUBLIC_VERIFY_BASE_URL', null), // Configured public HTTPS frontend URL
    ],

    'downloads' => [
        'signed_url_ttl_minutes' => (int) env('CERTIFICATE_DOWNLOAD_TTL_MINUTES', 60), // Short-lived signed URL (60 mins)
    ],
];
