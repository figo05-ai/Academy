<?php

return [
    'public_disk' => env('TOOLS_PUBLIC_DISK', 'public'),
    'installer_disk' => env('TOOLS_INSTALLER_DISK', 'local'),
    'max_image_kb' => (int) env('TOOLS_MAX_IMAGE_KB', 10240),
    'max_installer_kb' => (int) env('TOOLS_MAX_INSTALLER_KB', 2097152),
    'max_media_kb' => (int) env('TOOLS_MAX_MEDIA_KB', 512000),
    'media_video_extensions' => ['mp4', 'webm', 'mov', 'm4v'],
    'installer_extensions' => ['exe', 'msi', 'zip', 'rbz', 'dmg', 'pkg', 'appx', 'msix', 'tar', 'gz'],
    'installer_mimes' => [
        'application/vnd.microsoft.portable-executable',
        'application/x-msdownload',
        'application/x-msi',
        'application/zip',
        'application/x-zip-compressed',
        'application/octet-stream',
        'application/x-apple-diskimage',
        'application/gzip',
        'application/x-tar',
    ],
    'providers' => [
        'none' => [
            'label' => 'بدون تفعيل',
            'capabilities' => [],
        ],
        'autocad' => [
            'label' => 'AutoCAD / Maktabat',
            'capabilities' => ['device_pairing', 'admin_approval', 'admin_activation', 'license_expiration', 'device_revocation', 'activation_history'],
        ],
        'sketchup' => [
            'label' => 'SketchUp',
            'capabilities' => ['device_pairing', 'admin_approval', 'admin_activation', 'license_expiration', 'device_revocation', 'activation_history'],
        ],
        'maxtree' => [
            'label' => 'Maxtree',
            'capabilities' => ['credential_login', 'admin_activation', 'license_expiration', 'token_revocation', 'activation_history'],
        ],
    ],
];
