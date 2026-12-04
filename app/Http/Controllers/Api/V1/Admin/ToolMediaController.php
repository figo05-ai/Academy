<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Models\AuditLog;
use App\Models\Tool;
use App\Models\ToolMedia;
use App\Services\Tools\ToolFileService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Routing\Controller;
use Illuminate\Foundation\Auth\Access\AuthorizesRequests;
use Illuminate\Validation\Rule;

class ToolMediaController extends Controller
{
    use AuthorizesRequests;

    public function __construct(private ToolFileService $files) {}

    public function store(Request $request, Tool $tool): JsonResponse
    {
        $this->authorize('manageFiles', $tool);
        $validated = $request->validate([
            'type' => ['required', Rule::in(['image', 'video', 'link'])],
            'title' => ['nullable', 'string', 'max:255'],
            'file' => ['required_unless:type,link', 'nullable', 'file', 'max:'.config('tools.max_installer_kb')],
            'url' => ['required_if:type,link', 'nullable', 'url', 'max:2048'],
            'is_visible' => ['sometimes', 'boolean'],
            'display_order' => ['nullable', 'integer', 'min:0'],
        ]);

        $path = null;
        $mime = null;
        $size = null;
        if ($request->hasFile('file')) {
            if ($validated['type'] === 'image') {
                $path = $this->files->storeImage($request->file('file'), $tool, 'media');
            } else {
                $stored = $this->files->storeInstaller($request->file('file'), $tool, 'media_' . uniqid());
                $path = $stored['path'];
            }
            $mime = $request->file('file')->getMimeType();
            $size = $request->file('file')->getSize();
        }

        $media = $tool->media()->create([
            'type' => $validated['type'],
            'title' => $validated['title'] ?? null,
            'path' => $path,
            'url' => $validated['url'] ?? null,
            'disk' => $validated['type'] === 'image' ? config('tools.public_disk') : config('tools.installer_disk'),
            'mime_type' => $mime,
            'size' => $size,
            'display_order' => $validated['display_order'] ?? $tool->media()->count(),
            'is_visible' => (bool) ($validated['is_visible'] ?? true),
            'uploaded_by_id' => $request->user()->id,
        ]);

        AuditLog::record($request->user(), 'tool_media_uploaded', $tool, null, ['media_uuid' => $media->uuid, 'type' => $media->type]);

        return response()->json([
            'message' => 'تم رفع الوسائط.',
            'media' => [
                'uuid' => $media->uuid,
                'type' => $media->type,
                'title' => $media->title,
                'url' => $media->url ?: $this->files->publicUrl($media->path),
            ],
        ], 201);
    }

    public function destroy(Request $request, Tool $tool, ToolMedia $media): JsonResponse
    {
        abort_unless($media->tool_id === $tool->id, 404);
        $this->authorize('manageFiles', $tool);
        AuditLog::record($request->user(), 'tool_media_deleted', $tool, ['media_uuid' => $media->uuid, 'type' => $media->type], null);
        $media->delete();

        return response()->json(['message' => 'تم حذف الوسائط.']);
    }
}
