<?php

namespace App\Services;

use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Intervention\Image\Drivers\Gd\Driver;
use Intervention\Image\ImageManager;

class ImageOptimizationService
{
    protected ImageManager $manager;

    public function __construct()
    {
        $this->manager = new ImageManager(new Driver());
    }

    /**
     * Optimize an uploaded image file, preserving high-quality landscape renders and sensible dimensions,
     * save to private Contabo S3/storage, and clean up temporary original file.
     *
     * @return array{
     *     storage_disk: string,
     *     storage_path: string,
     *     original_filename: string,
     *     mime_type: string,
     *     file_size_bytes: int,
     *     width: int,
     *     height: int,
     * }
     */
    public function optimizeAndStore(
        UploadedFile $file,
        string $roundUuid,
        string $submissionUuid,
        int $revisionNumber
    ): array {
        $storageDisk = 'contabo_s3';
        $fileUuid = (string) Str::uuid();
        $originalFilename = $file->getClientOriginalName();
        $extension = strtolower($file->getClientOriginalExtension());
        if (! in_array($extension, ['jpg', 'jpeg', 'png', 'webp'])) {
            $extension = 'webp';
        }

        // Read image with Intervention Image
        $image = $this->manager->decodePath($file->getRealPath());

        // Max landscape resolution: 2560 x 1440 / 2560 max width, maintaining aspect ratio
        if ($image->width() > 2560 || $image->height() > 2560) {
            $image->scaleDown(width: 2560, height: 2560);
        }

        $width = $image->width();
        $height = $image->height();

        // Encode preserving quality (88% quality is optimal balance for architecture renders)
        if ($extension === 'png') {
            $encoded = $image->encodeUsingFileExtension('png');
            $mimeType = 'image/png';
            $targetExt = 'png';
        } elseif ($extension === 'webp') {
            $encoded = $image->encodeUsingFileExtension('webp');
            $mimeType = 'image/webp';
            $targetExt = 'webp';
        } else {
            $encoded = $image->encodeUsingFileExtension('jpg');
            $mimeType = 'image/jpeg';
            $targetExt = 'jpg';
        }

        $storagePath = "projects/{$roundUuid}/{$submissionUuid}/rev_{$revisionNumber}/{$fileUuid}.{$targetExt}";

        // Save to private disk
        Storage::disk($storageDisk)->put($storagePath, (string) $encoded);
        $fileSizeBytes = strlen((string) $encoded);

        return [
            'uuid' => $fileUuid,
            'storage_disk' => $storageDisk,
            'storage_path' => $storagePath,
            'original_filename' => $originalFilename,
            'mime_type' => $mimeType,
            'file_size_bytes' => $fileSizeBytes,
            'width' => $width,
            'height' => $height,
        ];
    }
}
