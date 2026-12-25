<?php

namespace App\Services\Tools;

use App\Models\Tool;
use App\Models\ToolVersion;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use RuntimeException;

class ToolFileService
{
    public function storeImage(UploadedFile $file, Tool $tool, string $kind): string
    {
        $extension = strtolower($file->getClientOriginalExtension() ?: $file->guessExtension() ?: 'bin');
        abort_unless(in_array($extension, ['jpg', 'jpeg', 'png', 'webp'], true), 422, 'صيغة الصورة غير مدعومة.');
        abort_if($file->getSize() > config('tools.max_image_kb') * 1024, 422, 'حجم الصورة يتجاوز الحد المسموح.');

        $directory = "tools/" . ($tool->uuid ?: \Illuminate\Support\Str::uuid()) . "/{$kind}";
        $name = Str::uuid() . '.' . $extension;
        $path = $file->storeAs($directory, $name, config('tools.public_disk'));

        if (! $path) {
            throw new RuntimeException('Unable to store tool image.');
        }

        return $path;
    }

    public function storeMediaVideo(UploadedFile $file, Tool $tool): array
    {
        $extension = strtolower($file->getClientOriginalExtension() ?: $file->guessExtension() ?: 'bin');
        abort_unless(in_array($extension, config('tools.media_video_extensions', []), true), 422, 'صيغة الفيديو غير مدعومة.');
        abort_if($file->getSize() > config('tools.max_media_kb') * 1024, 422, 'حجم الفيديو يتجاوز الحد المسموح.');

        $directory = "tools/" . ($tool->uuid ?: \Illuminate\Support\Str::uuid()) . "/media";
        $name = Str::uuid() . '.' . $extension;
        $path = $file->storeAs($directory, $name, config('tools.public_disk'));

        if (! $path) {
            throw new RuntimeException('Unable to store tool media.');
        }

        return [
            'path' => $path,
            'disk' => config('tools.public_disk'),
            'mime_type' => $file->getMimeType(),
            'size' => $file->getSize(),
        ];
    }

    public function storeInstaller(UploadedFile $file, Tool $tool, string $safeBaseName): array
    {
        $extension = strtolower($file->getClientOriginalExtension() ?: 'bin');
        abort_unless(in_array($extension, config('tools.installer_extensions'), true), 422, 'صيغة ملف التثبيت غير مدعومة.');
        abort_if($file->getSize() > config('tools.max_installer_kb') * 1024, 422, 'حجم ملف التثبيت يتجاوز الحد المسموح.');

        $disk = config('tools.installer_disk');
        $directory = "tools/" . ($tool->uuid ?: \Illuminate\Support\Str::uuid()) . "/releases";
        $filename = Str::slug($safeBaseName, '_') . '_' . Str::lower(Str::random(12)) . '.' . $extension;
        $path = $file->storeAs($directory, $filename, $disk);

        if (! $path) {
            throw new RuntimeException('Unable to store installer.');
        }

        $absolutePath = Storage::disk($disk)->path($path);
        $checksum = hash_file('sha256', $absolutePath);
        $size = Storage::disk($disk)->size($path);

        return [
            'path' => $path,
            'disk' => $disk,
            'filename' => $filename,
            'original_filename' => $file->getClientOriginalName(),
            'size' => $size,
            'checksum' => $checksum,
            'mime_type' => $file->getMimeType(),
        ];
    }

    public function deleteIfUnreferenced(ToolVersion $version): bool
    {
        if (! $version->installer_path) {
            return false;
        }

        $referenced = ToolVersion::where('installer_path', $version->installer_path)
            ->where('installer_disk', $version->installer_disk)
            ->whereKeyNot($version->getKey())
            ->exists();

        if ($referenced) {
            return false;
        }

        return Storage::disk($version->installer_disk ?: config('tools.installer_disk'))->delete($version->installer_path);
    }

    public function replaceInstaller(UploadedFile $file, Tool $tool, ToolVersion $version, string $safeBaseName): array
    {
        $stored = $this->storeInstaller($file, $tool, $safeBaseName);
        $old = $version->only(['installer_path', 'installer_disk']);
        $version->forceFill([
            'installer_filename' => $stored['filename'],
            'installer_path' => $stored['path'],
            'installer_disk' => $stored['disk'],
            'file_size' => $stored['size'],
            'checksum_sha256' => $stored['checksum'],
        ])->save();

        $oldVersion = (new ToolVersion())->forceFill($old);
        if ($old['installer_path'] ?? null) {
            $this->deleteIfUnreferenced($oldVersion);
        }

        return $stored;
    }

    public function publicUrl(?string $path): ?string
    {
        if (! $path) {
            return null;
        }

        return Storage::disk(config('tools.public_disk'))->url($path);
    }
}
