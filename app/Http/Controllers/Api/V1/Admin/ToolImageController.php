<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Models\AuditLog;
use App\Models\Tool;
use App\Services\Tools\ToolFileService;
use Illuminate\Foundation\Auth\Access\AuthorizesRequests;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Routing\Controller;

class ToolImageController extends Controller
{
    use AuthorizesRequests;

    public function __construct(private ToolFileService $files) {}

    public function store(Request $request, Tool $tool, string $kind): JsonResponse
    {
        abort_unless(in_array($kind, ['logo', 'cover'], true), 404);
        $this->authorize('manageFiles', $tool);
        $request->validate([
            $kind => ['required', 'image', 'mimes:jpg,jpeg,png,webp', 'max:'.config('tools.max_image_kb')],
        ]);

        $path = $this->files->storeImage($request->file($kind), $tool, $kind);
        $field = $kind === 'logo' ? 'logo_path' : 'cover_path';
        $old = $tool->{$field};
        $tool->update([$field => $path, 'updated_by_id' => $request->user()->id]);

        AuditLog::record($request->user(), "tool_{$kind}_uploaded", $tool, [$field => $old], [$field => $path]);

        return response()->json([
            'message' => $kind === 'logo' ? 'تم رفع الشعار.' : 'تم رفع صورة الغلاف.',
            'path' => $path,
            'url' => $this->files->publicUrl($path),
        ]);
    }
}
