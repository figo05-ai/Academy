<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Models\AuditLog;
use App\Models\Tool;
use App\Models\ToolVersion;
use App\Services\Tools\ToolFileService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Routing\Controller;
use Illuminate\Foundation\Auth\Access\AuthorizesRequests;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;

class ToolVersionsController extends Controller
{
    use AuthorizesRequests;

    public function __construct(private ToolFileService $files) {}

    public function store(Request $request, Tool $tool): JsonResponse
    {
        $this->authorize('manageFiles', $tool);
        $data = $this->validated($request, $tool);

        $version = DB::transaction(function () use ($data, $request, $tool) {
            $stored = $this->files->storeInstaller(
                $request->file('installer'),
                $tool,
                pathinfo($data['installer_filename'], PATHINFO_FILENAME) ?: $data['version_number']
            );

            if ($data['is_current'] ?? false) {
                $tool->versions()->update(['is_current' => false]);
            }

            $version = $tool->versions()->create([
                ...$data,
                'uuid' => (string) Str::uuid(),
                'installer_path' => $stored['path'],
                'installer_disk' => $stored['disk'],
                'installer_filename' => $stored['filename'],
                'file_size' => $stored['size'],
                'checksum_sha256' => $stored['checksum'],
                'is_current' => (bool) ($data['is_current'] ?? false),
                'created_by_id' => $request->user()->id,
            ]);

            AuditLog::record($request->user(), 'tool_version_created', $tool, null, [
                'version_id' => $version->id,
                'version_number' => $version->version_number,
                'sha256' => $version->checksum_sha256,
            ]);

            return $version;
        });

        return response()->json([
            'message' => 'تم رفع الإصدار الجديد بنجاح.',
            'version' => $this->format($version->load('tool')),
        ], 201);
    }

    public function update(Request $request, Tool $tool, ToolVersion $version): JsonResponse
    {
        abort_unless($version->tool_id === $tool->id, 404);
        $this->authorize('update', $version);
        $data = $this->validated($request, $tool, $version, false);

        DB::transaction(function () use ($request, $tool, $version, $data) {
            $old = $version->only(['version_number', 'status', 'is_current', 'is_download_available']);
            if (! empty($data['is_current'])) {
                $tool->versions()->whereKeyNot($version->id)->update(['is_current' => false]);
            }
            $version->fill($data);

            if ($request->hasFile('installer')) {
                $this->files->replaceInstaller($request->file('installer'), $tool, $version, pathinfo($data['installer_filename'] ?? $version->installer_filename, PATHINFO_FILENAME));
            }
            $version->save();

            AuditLog::record($request->user(), 'tool_version_updated', $tool, $old, $version->only(['version_number', 'status', 'is_current', 'is_download_available']));
        });

        return response()->json(['message' => 'تم تحديث الإصدار بنجاح.', 'version' => $this->format($version->fresh('tool'))]);
    }

    public function destroy(Request $request, Tool $tool, ToolVersion $version): JsonResponse
    {
        abort_unless($version->tool_id === $tool->id, 404);
        $this->authorize('delete', $version);
        abort_if($version->is_current, 422, 'لا يمكن حذف الإصدار النشط. اجعل إصداراً آخر نشطاً أولاً.');

        $hasDownloadHistory = $version->downloadEvents()->exists();
        $old = $version->only(['version_number', 'status', 'installer_path', 'installer_disk']);
        $fileDeleted = $this->files->deleteIfUnreferenced($version);

        DB::transaction(function () use ($request, $tool, $version, $old, $hasDownloadHistory, $fileDeleted) {
            if ($hasDownloadHistory) {
                // Keep download analytics intact without exposing or storing the old installer.
                $version->update([
                    'status' => 'archived',
                    'is_download_available' => false,
                    'is_current' => false,
                    'installer_path' => null,
                ]);

                AuditLog::record($request->user(), 'tool_version_archived', $tool, $old, [
                    'version_number' => $version->version_number,
                    'status' => 'archived',
                    'installer_file_removed' => $fileDeleted,
                ]);
            } else {
                $version->delete();

                AuditLog::record($request->user(), 'tool_version_deleted', $tool, $old, [
                    'version_number' => $old['version_number'] ?? null,
                    'deleted' => true,
                    'installer_file_removed' => $fileDeleted,
                ]);
            }
        });

        return response()->json([
            'message' => 'تم حذف الإصدار بنجاح.',
            'archived_for_history' => $hasDownloadHistory,
        ]);
    }

    private function validated(Request $request, Tool $tool, ?ToolVersion $version = null, bool $requiresFile = true): array
    {
        $rules = [
            'version_number' => ['required', 'string', 'max:50', Rule::unique('tool_versions')->where('tool_id', $tool->id)->ignore($version?->id)],
            'release_date' => ['nullable', 'date'],
            'release_notes' => ['nullable', 'string', 'max:50000'],
            'supported_os' => ['nullable', 'string', 'max:255'],
            'compatible_versions' => ['nullable', 'string', 'max:255'],
            'architecture' => ['nullable', 'string', 'max:30'],
            'installer_filename' => ['required', 'string', 'max:255', 'regex:/^[A-Za-z0-9._ ()-]+$/'],
            'installer' => [$requiresFile ? 'required' : 'nullable', 'file', 'max:'.config('tools.max_installer_kb'), 'mimes:'.implode(',', config('tools.installer_extensions'))],
            'is_download_available' => ['sometimes', 'boolean'],
            'status' => ['required', Rule::in(['draft', 'published', 'archived'])],
            'is_current' => ['sometimes', 'boolean'],
        ];

        $data = $request->validate($rules, [
            'version_number.unique' => 'رقم الإصدار مستخدم بالفعل لهذه الأداة.',
            'installer.required' => 'ملف التثبيت مطلوب.',
            'installer.mimes' => 'صيغة ملف التثبيت غير مدعومة.',
            'installer_filename.regex' => 'اسم ملف التثبيت يحتوي على أحرف غير صالحة.',
        ]);

        unset($data['installer']);
        $data['is_download_available'] = (bool) ($data['is_download_available'] ?? true);
        $data['is_current'] = (bool) ($data['is_current'] ?? false);
        $data['release_date'] = $data['release_date'] ?? null;

        return $data;
    }

    private function format(ToolVersion $version): array
    {
        return [
            'uuid' => $version->uuid,
            'version_number' => $version->version_number,
            'release_date' => $version->release_date?->format('Y-m-d'),
            'release_notes' => $version->release_notes,
            'supported_os' => $version->supported_os,
            'compatible_versions' => $version->compatible_versions,
            'architecture' => $version->architecture,
            'installer_filename' => $version->installer_filename,
            'file_size' => $version->file_size,
            'checksum_sha256' => $version->checksum_sha256,
            'is_download_available' => (bool) $version->is_download_available,
            'status' => $version->status,
            'is_current' => (bool) $version->is_current,
            'download_url' => $version->isPublicDownloadable() ? "/api/v1/tools/{$version->tool->slug}/versions/{$version->uuid}/download" : null,
        ];
    }
}
